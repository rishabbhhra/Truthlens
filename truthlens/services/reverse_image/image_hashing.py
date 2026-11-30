"""
Image validation, EXIF metadata extraction, and perceptual hashing (pHash / dHash).
"""
import hashlib
import io
import logging
from dataclasses import dataclass, field
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import ExifTags, Image, UnidentifiedImageError
from scipy.fft import dct

logger = logging.getLogger(__name__)

MAX_IMAGE_BYTES = 10 * 1024 * 1024  # 10 MB
MIN_DIMENSION = 16
MAX_DIMENSION = 10000
ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/bmp",
    "image/tiff",
}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP", "GIF", "BMP", "TIFF"}


class ImageValidationError(ValueError):
    """Raised when an uploaded file fails format, MIME, or size validation."""


@dataclass
class ImageMetadata:
    sha256: str
    file_size_bytes: int
    width: int
    height: int
    file_format: str
    mime_type: str
    mode: str
    phash: str
    dhash: str
    region_phashes: Dict[str, str] = field(default_factory=dict)
    exif: Dict[str, Any] = field(default_factory=dict)


def _format_to_mime(fmt: Optional[str]) -> str:
    mapping = {
        "JPEG": "image/jpeg",
        "PNG": "image/png",
        "WEBP": "image/webp",
        "GIF": "image/gif",
        "BMP": "image/bmp",
        "TIFF": "image/tiff",
    }
    return mapping.get((fmt or "").upper(), "application/octet-stream")


def _safe_exif_value(val: Any) -> Any:
    if isinstance(val, bytes):
        try:
            return val.decode("utf-8", errors="replace").strip("\x00 ")[:200]
        except Exception:
            return f"<{len(val)} bytes>"
    if hasattr(val, "numerator") and hasattr(val, "denominator"):
        try:
            return round(float(val), 6) if val.denominator else 0.0
        except Exception:
            return str(val)
    if isinstance(val, (tuple, list)):
        return [_safe_exif_value(v) for v in val[:16]]
    if isinstance(val, dict):
        return {str(k): _safe_exif_value(v) for k, v in list(val.items())[:20]}
    if isinstance(val, (int, float, bool, str)):
        return val
    return str(val)[:200]


def extract_exif_metadata(image: Image.Image) -> Dict[str, Any]:
    """Safely extracts JSON-serializable EXIF metadata from a PIL Image."""
    exif_out: Dict[str, Any] = {}
    try:
        raw_exif = image.getexif()
        if not raw_exif:
            return exif_out

        wanted_tags = {
            "Make",
            "Model",
            "Software",
            "DateTime",
            "DateTimeOriginal",
            "DateTimeDigitized",
            "Artist",
            "Copyright",
            "ImageDescription",
            "Orientation",
            "XResolution",
            "YResolution",
            "ExifImageWidth",
            "ExifImageHeight",
        }
        for tag_id, value in raw_exif.items():
            tag_name = ExifTags.TAGS.get(tag_id, str(tag_id))
            if tag_name in wanted_tags:
                exif_out[tag_name] = _safe_exif_value(value)

        # Also check EXIF sub-IFD (0x8769) for DateTimeOriginal if not at top level
        try:
            sub_ifd = raw_exif.get_ifd(0x8769)
            for tag_id, value in sub_ifd.items():
                tag_name = ExifTags.TAGS.get(tag_id, str(tag_id))
                if tag_name in wanted_tags and tag_name not in exif_out:
                    exif_out[tag_name] = _safe_exif_value(value)
        except Exception:
            pass
    except Exception as exc:
        logger.debug("EXIF extraction skipped: %s", exc)
    return exif_out


def compute_phash(image: Image.Image, hash_size: int = 8, highfreq_factor: int = 4) -> str:
    """
    Computes a 64-bit perceptual hash (pHash) using 2D DCT.
    Robust to resizing, aspect-ratio tweaks, and JPEG compression.
    """
    img_size = hash_size * highfreq_factor  # 32x32
    gray = image.convert("L").resize((img_size, img_size), Image.Resampling.LANCZOS)
    pixels = np.asarray(gray, dtype=np.float32)

    # 2D Type-II DCT
    dct_rows = dct(pixels, type=2, axis=0, norm="ortho")
    dct_2d = dct(dct_rows, type=2, axis=1, norm="ortho")

    # Top-left 8x8 low-frequency block
    low_freq = dct_2d[:hash_size, :hash_size]
    # Exclude DC coefficient [0, 0] when computing median
    flat = low_freq.flatten()
    median_val = float(np.median(flat[1:])) if len(flat) > 1 else float(np.median(flat))
    bits = (flat > median_val).astype(np.uint8)

    return _bits_to_hex(bits)


def compute_dhash(image: Image.Image, hash_size: int = 8) -> str:
    """Computes a 64-bit difference hash (dHash)."""
    resized = image.convert("L").resize((hash_size + 1, hash_size), Image.Resampling.BILINEAR)
    pixels = np.asarray(resized, dtype=np.int16)
    diff = (pixels[:, 1:] > pixels[:, :-1]).flatten().astype(np.uint8)
    return _bits_to_hex(diff)


def _bits_to_hex(bits: np.ndarray) -> str:
    hex_chars: List[str] = []
    for i in range(0, len(bits), 4):
        nibble = bits[i : i + 4]
        val = 0
        for j, b in enumerate(nibble):
            val += int(b) << (3 - j)
        hex_chars.append(f"{val:x}")
    return "".join(hex_chars)


def compute_region_phashes(image: Image.Image) -> Dict[str, str]:
    """
    Computes pHashes for key sub-regions (center crop and quadrants)
    to improve recall on cropped image uploads.
    """
    w, h = image.size
    if w < 32 or h < 32:
        return {}
    regions = {
        "center_60": (int(w * 0.2), int(h * 0.2), int(w * 0.8), int(h * 0.8)),
        "top_left": (0, 0, int(w * 0.65), int(h * 0.65)),
        "bottom_right": (int(w * 0.35), int(h * 0.35), w, h),
    }
    out: Dict[str, str] = {}
    for name, box in regions.items():
        if box[2] - box[0] >= 16 and box[3] - box[1] >= 16:
            out[name] = compute_phash(image.crop(box))
    return out


def hamming_distance(hex1: str, hex2: str) -> int:
    """Computes Hamming distance between two equal-length hex hashes."""
    if not hex1 or not hex2 or len(hex1) != len(hex2):
        return 64
    return bin(int(hex1, 16) ^ int(hex2, 16)).count("1")


def phash_similarity(hex1: str, hex2: str) -> float:
    """Normalized perceptual similarity in [0.0, 1.0]."""
    total_bits = max(len(hex1) * 4, 1)
    dist = hamming_distance(hex1, hex2)
    return round(max(0.0, 1.0 - (dist / total_bits)), 4)


def best_region_phash_similarity(
    query_phash: str,
    query_regions: Dict[str, str],
    target_phash: str,
    target_regions: Dict[str, str],
) -> Tuple[float, int]:
    """
    Compares full and sub-region pHashes to catch cropped/re-framed duplicates.
    Returns (best_similarity, min_hamming_distance).
    """
    candidates_q = [query_phash] + list(query_regions.values())
    candidates_t = [target_phash] + list(target_regions.values())

    best_dist = hamming_distance(query_phash, target_phash)
    # Cross-check full query against target crops (when query is cropped from target)
    for t_h in candidates_t:
        d = hamming_distance(query_phash, t_h)
        if d < best_dist:
            best_dist = d
    # Cross-check query crops against full target (when target is cropped from query)
    for q_h in candidates_q:
        d = hamming_distance(q_h, target_phash)
        if d < best_dist:
            best_dist = d

    total_bits = max(len(query_phash) * 4, 1)
    sim = round(max(0.0, 1.0 - (best_dist / total_bits)), 4)
    return sim, best_dist


def validate_and_load_image(
    raw_bytes: bytes,
    declared_mime: Optional[str] = None,
    max_bytes: int = MAX_IMAGE_BYTES,
) -> Tuple[Image.Image, ImageMetadata]:
    """
    Validates raw uploaded image bytes (size, MIME, magic header, dimensions),
    loads the RGB PIL Image, and computes EXIF + perceptual hashes.
    """
    if not raw_bytes:
        raise ImageValidationError("Uploaded image file is empty.")

    if len(raw_bytes) > max_bytes:
        raise ImageValidationError(
            f"Image exceeds maximum allowed size of {max_bytes // (1024 * 1024)} MB."
        )

    if declared_mime:
        clean_mime = declared_mime.split(";")[0].strip().lower()
        if clean_mime and clean_mime != "application/octet-stream" and clean_mime not in ALLOWED_MIME_TYPES:
            raise ImageValidationError(
                f"Unsupported MIME type '{clean_mime}'. Allowed: JPEG, PNG, WebP, GIF, BMP, TIFF."
            )

    # Reject obvious text/SVG payloads early
    head = raw_bytes[:256].lstrip().lower()
    if head.startswith(b"<svg") or head.startswith(b"<?xml") or head.startswith(b"<!doctype html"):
        raise ImageValidationError("SVG and HTML files are not supported raster image formats.")

    try:
        with Image.open(io.BytesIO(raw_bytes)) as probe:
            probe.verify()
    except (UnidentifiedImageError, Exception) as exc:
        raise ImageValidationError(f"Invalid or corrupted image file: {exc}") from exc

    try:
        img = Image.open(io.BytesIO(raw_bytes))
        fmt = (img.format or "").upper()
        if fmt not in ALLOWED_PIL_FORMATS:
            raise ImageValidationError(f"Unsupported image format '{fmt}'.")

        w, h = img.size
        if w < MIN_DIMENSION or h < MIN_DIMENSION:
            raise ImageValidationError(
                f"Image dimensions ({w}x{h}) are too small; minimum is {MIN_DIMENSION}x{MIN_DIMENSION}px."
            )
        if w > MAX_DIMENSION or h > MAX_DIMENSION:
            raise ImageValidationError(
                f"Image dimensions ({w}x{h}) exceed maximum allowed ({MAX_DIMENSION}x{MAX_DIMENSION}px)."
            )

        exif = extract_exif_metadata(img)
        rgb = img.convert("RGB")
    except ImageValidationError:
        raise
    except Exception as exc:
        raise ImageValidationError(f"Failed to decode image: {exc}") from exc

    sha256 = hashlib.sha256(raw_bytes).hexdigest()
    phash = compute_phash(rgb)
    dhash = compute_dhash(rgb)
    region_phashes = compute_region_phashes(rgb)

    meta = ImageMetadata(
        sha256=sha256,
        file_size_bytes=len(raw_bytes),
        width=w,
        height=h,
        file_format=fmt,
        mime_type=_format_to_mime(fmt),
        mode=img.mode,
        phash=phash,
        dhash=dhash,
        region_phashes=region_phashes,
        exif=exif,
    )
    return rgb, meta
