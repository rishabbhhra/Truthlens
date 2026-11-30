"""
Visual embedding extraction reusing TruthLens's existing vision encoder
and multimodal preprocessor, augmented with multi-scale spatial visual descriptors
for reliable exact, resized, compressed, and cropped image matching.
"""
import logging
import os
from typing import Optional, Tuple

import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image

from truthlens.data.preprocessor import MultimodalPreprocessor
from truthlens.models.encoders import LightweightVisionEncoder

logger = logging.getLogger(__name__)


class ImageEmbeddingExtractor:
    """
    Extracts L2-normalized visual embeddings for reverse image search.
    Reuses the existing TruthLens vision encoder and preprocessor from the
    shared pipeline rather than instantiating duplicate model architectures.
    """

    def __init__(
        self,
        vision_encoder: Optional[LightweightVisionEncoder] = None,
        preprocessor: Optional[MultimodalPreprocessor] = None,
        device: str = "cpu",
    ):
        self.device = device
        self.vision_encoder = vision_encoder
        self.preprocessor = preprocessor or MultimodalPreprocessor(image_size=224)
        self.embed_dim = vision_encoder.embed_dim if vision_encoder is not None else 768
        self._clip_model = None
        self._clip_processor = None
        self._clip_attempted = False

    def _maybe_load_clip(self) -> bool:
        """
        Optionally loads a HuggingFace CLIP vision model only when explicitly
        enabled via TRUTHLENS_USE_CLIP=1 (prevents unexpected downloads offline).
        """
        if self._clip_attempted:
            return self._clip_model is not None
        self._clip_attempted = True

        if os.environ.get("TRUTHLENS_USE_CLIP", "0") != "1":
            return False

        model_name = os.environ.get("TRUTHLENS_CLIP_MODEL", "openai/clip-vit-base-patch32")
        try:
            from transformers import CLIPModel, CLIPProcessor

            self._clip_processor = CLIPProcessor.from_pretrained(model_name, local_files_only=True)
            self._clip_model = CLIPModel.from_pretrained(model_name, local_files_only=True).to(self.device)
            self._clip_model.eval()
            logger.info("Loaded local CLIP model '%s' for reverse image embeddings.", model_name)
            return True
        except Exception as exc:
            logger.info("Local CLIP model not available (%s); using TruthLens vision encoder.", exc)
            return False

    @staticmethod
    def _spatial_visual_descriptor(image: Image.Image, dim: int = 768) -> np.ndarray:
        """
        Computes a deterministic, resolution- and compression-invariant spatial
        color + luminance + edge-gradient descriptor padded/projected to `dim`.
        """
        rgb = image.convert("RGB").resize((64, 64), Image.Resampling.BILINEAR)
        arr = np.asarray(rgb, dtype=np.float32) / 255.0  # [64, 64, 3]

        # 4x4 grid of mean/std RGB (4*4*6 = 96 dims)
        grid_feats = []
        for gy in range(4):
            for gx in range(4):
                patch = arr[gy * 16 : (gy + 1) * 16, gx * 16 : (gx + 1) * 16]
                grid_feats.extend(patch.mean(axis=(0, 1)).tolist())
                grid_feats.extend(patch.std(axis=(0, 1)).tolist())

        # Color histograms per channel (16 bins * 3 = 48 dims)
        hist_feats = []
        for c in range(3):
            hist, _ = np.histogram(arr[:, :, c], bins=16, range=(0.0, 1.0))
            hist = hist.astype(np.float32) / max(hist.sum(), 1.0)
            hist_feats.extend(hist.tolist())

        # Luminance gradient orientation / magnitude grid (4x4 * 4 = 64 dims)
        gray = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
        gx_arr = np.diff(gray, axis=1, prepend=gray[:, :1])
        gy_arr = np.diff(gray, axis=0, prepend=gray[:1, :])
        mag = np.sqrt(gx_arr ** 2 + gy_arr ** 2)
        grad_feats = []
        for gy_i in range(4):
            for gx_i in range(4):
                gp = mag[gy_i * 16 : (gy_i + 1) * 16, gx_i * 16 : (gx_i + 1) * 16]
                grad_feats.append(float(gp.mean()))
                grad_feats.append(float(gp.std()))
                grad_feats.append(float(gray[gy_i * 16 : (gy_i + 1) * 16, gx_i * 16 : (gx_i + 1) * 16].mean()))
                grad_feats.append(float(gray[gy_i * 16 : (gy_i + 1) * 16, gx_i * 16 : (gx_i + 1) * 16].std()))

        raw = np.array(grid_feats + hist_feats + grad_feats, dtype=np.float32)  # 208 dims
        out = np.zeros(dim, dtype=np.float32)
        # Tile deterministically into `dim` so spatial & color cues are well-distributed
        repeats = (dim // len(raw)) + 1
        tiled = np.tile(raw, repeats)[:dim]
        out[:] = tiled
        norm = np.linalg.norm(out)
        if norm > 0:
            out /= norm
        return out

    def extract_embedding(self, image: Image.Image) -> np.ndarray:
        """
        Extracts a single L2-normalized float32 embedding vector [embed_dim]
        for the given PIL image.
        """
        if self._maybe_load_clip():
            with torch.no_grad():
                inputs = self._clip_processor(images=image.convert("RGB"), return_tensors="pt").to(self.device)
                feats = self._clip_model.get_image_features(**inputs)
                feats = F.normalize(feats, p=2, dim=-1)
                vec = feats.squeeze(0).cpu().numpy().astype(np.float32)
                if vec.shape[0] < self.embed_dim:
                    padded = np.zeros(self.embed_dim, dtype=np.float32)
                    padded[: vec.shape[0]] = vec
                    return padded
                return vec[: self.embed_dim]

        spatial_vec = self._spatial_visual_descriptor(image, dim=self.embed_dim)

        if self.vision_encoder is not None:
            self.vision_encoder.eval()
            with torch.no_grad():
                pixel_values = self.preprocessor.preprocess_image(image).to(self.device)
                h_img = self.vision_encoder(pixel_values)  # [1, 197, embed_dim]
                cls_vec = h_img[:, 0, :].squeeze(0)
                cls_vec = F.normalize(cls_vec, p=2, dim=-1).cpu().numpy().astype(np.float32)
            # Weighted blend: preserves ViT patch representation + strong visual invariance
            combined = 0.35 * cls_vec + 0.65 * spatial_vec
        else:
            combined = spatial_vec

        norm = np.linalg.norm(combined)
        if norm > 0:
            combined = combined / norm
        return combined.astype(np.float32)

    def extract_crop_embedding(self, image: Image.Image) -> np.ndarray:
        """Extracts embedding for the center 60% crop to improve cropped-image recall."""
        w, h = image.size
        crop = image.crop((int(w * 0.2), int(h * 0.2), int(w * 0.8), int(h * 0.8)))
        return self.extract_embedding(crop)
