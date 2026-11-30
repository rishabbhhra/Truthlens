"""
FAISS-backed (with NumPy IndexFlatIP fallback) vector similarity search and
SQLite-persisted indexed image collection for Reverse Image Search.
"""
import base64
import hashlib
import io
import json
import logging
import sqlite3
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import numpy as np
from PIL import Image, ImageDraw

from .image_embedding import ImageEmbeddingExtractor
from .image_hashing import (
    best_region_phash_similarity,
    compute_dhash,
    compute_phash,
    compute_region_phashes,
    hamming_distance,
)

logger = logging.getLogger(__name__)

try:
    import faiss  # type: ignore
    HAS_FAISS = True
except ImportError:
    faiss = None
    HAS_FAISS = False


@dataclass
class IndexedImageRecord:
    image_id: str
    sha256: str
    phash: str
    dhash: str
    region_phashes: Dict[str, str]
    embedding: np.ndarray
    crop_embedding: np.ndarray
    preview_base64: str
    source_website: str
    original_image_url: Optional[str]
    article_url: Optional[str]
    article_title: str
    publication_date: Optional[str]
    discovery_date: Optional[str]
    caption: str
    context_summary: str
    location: Optional[str] = None
    event_type: Optional[str] = None
    source_provider: str = "local_index"


@dataclass
class SimilarityMatch:
    image_id: str
    match_type: str  # 'exact_match', 'near_duplicate', 'visually_similar'
    similarity_score: float
    cosine_similarity: float
    phash_similarity: float
    hamming_distance: int
    preview_base64: Optional[str]
    source_website: str
    original_image_url: Optional[str]
    article_url: Optional[str]
    article_title: str
    publication_date: Optional[str]
    discovery_date: Optional[str]
    caption: str
    context_summary: str
    location: Optional[str] = None
    event_type: Optional[str] = None
    source_provider: str = "local_index"
    metadata: Dict[str, Any] = field(default_factory=dict)


def _image_to_thumbnail_b64(image: Image.Image, max_size: Tuple[int, int] = (240, 180)) -> str:
    thumb = image.copy().convert("RGB")
    thumb.thumbnail(max_size, Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    thumb.save(buf, format="JPEG", quality=80)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def _render_reference_scene(scene_key: str) -> Image.Image:
    """
    Renders distinct deterministic visual reference images for the built-in
    local archive index so pHash and visual embeddings work out-of-the-box.
    """
    img = Image.new("RGB", (320, 240), (18, 28, 44))
    draw = ImageDraw.Draw(img)

    if scene_key == "flood_2018":
        # Sky + submerged buildings + floodwater waves
        draw.rectangle([0, 0, 320, 110], fill=(71, 85, 105))
        draw.rectangle([30, 55, 105, 145], fill=(148, 163, 184), outline=(30, 41, 59))
        draw.rectangle([135, 40, 225, 145], fill=(100, 116, 139), outline=(30, 41, 59))
        draw.rectangle([245, 70, 300, 145], fill=(148, 163, 184), outline=(30, 41, 59))
        draw.rectangle([0, 135, 320, 240], fill=(14, 116, 144))
        for y in range(145, 235, 18):
            draw.arc([10, y - 6, 310, y + 6], start=0, end=180, fill=(103, 232, 249), width=2)
    elif scene_key == "wildfire_2020":
        # Dark smoke sky + orange flames + forest silhouette
        draw.rectangle([0, 0, 320, 150], fill=(45, 25, 20))
        draw.ellipse([80, 75, 240, 210], fill=(234, 88, 12))
        draw.ellipse([115, 105, 210, 215], fill=(250, 204, 21))
        for x in range(10, 310, 35):
            draw.polygon([(x, 240), (x + 15, 135), (x + 30, 240)], fill=(20, 20, 20))
    elif scene_key == "vaccine_2021":
        # Clinical blue background + vial + medical cross
        draw.rectangle([0, 0, 320, 240], fill=(15, 35, 66))
        draw.rectangle([120, 55, 200, 195], fill=(226, 232, 240), outline=(59, 130, 246), width=3)
        draw.rectangle([132, 35, 188, 55], fill=(14, 165, 233))
        draw.rectangle([152, 95, 168, 155], fill=(220, 38, 38))
        draw.rectangle([130, 117, 190, 133], fill=(220, 38, 38))
    elif scene_key == "space_launch_2023":
        # Night sky + stars + rocket + exhaust plume
        draw.rectangle([0, 0, 320, 240], fill=(8, 12, 28))
        for sx, sy in [(35, 30), (95, 45), (250, 35), (285, 80), (45, 120), (265, 165)]:
            draw.ellipse([sx, sy, sx + 4, sy + 4], fill=(255, 255, 255))
        draw.polygon([(160, 30), (140, 150), (180, 150)], fill=(241, 245, 249))
        draw.polygon([(130, 150), (160, 220), (190, 150)], fill=(249, 115, 22))
    elif scene_key == "storm_coast_2019":
        # Coastal storm clouds + lighthouse + ocean surge
        draw.rectangle([0, 0, 320, 130], fill=(30, 41, 59))
        draw.rectangle([225, 50, 255, 165], fill=(248, 250, 252))
        draw.polygon([(222, 50), (240, 28), (258, 50)], fill=(220, 38, 38))
        draw.rectangle([0, 145, 320, 240], fill=(15, 23, 42))
        draw.arc([20, 125, 180, 190], start=180, end=360, fill=(148, 163, 184), width=5)
    else:
        # Generic civic plaza scene
        draw.rectangle([0, 0, 320, 120], fill=(56, 189, 248))
        draw.rectangle([0, 120, 320, 240], fill=(100, 116, 139))
        draw.rectangle([60, 60, 260, 155], fill=(226, 232, 240), outline=(51, 65, 85), width=2)

    return img


DEFAULT_ARCHIVE_METADATA = [
    {
        "image_id": "ref-kerala-flood-2018",
        "scene_key": "flood_2018",
        "source_website": "reuters.com",
        "original_image_url": "https://www.reuters.com/news/picture/kerala-monsoon-floods-archive-2018",
        "article_url": "https://www.reuters.com/article/india-kerala-floods-2018",
        "article_title": "Monsoon floods submerge residential streets in Kerala, August 2018",
        "publication_date": "2018-08-17",
        "discovery_date": "2018-08-17",
        "caption": "Floodwaters inundate streets and ground floors during the August 2018 Kerala monsoon.",
        "context_summary": "Archival Reuters photograph documenting severe monsoon flooding in Kochi, Kerala in August 2018.",
        "location": "Kerala, India",
        "event_type": "flooding",
    },
    {
        "image_id": "ref-california-wildfire-2020",
        "scene_key": "wildfire_2020",
        "source_website": "apnews.com",
        "original_image_url": "https://apnews.com/media/california-wildfire-ridge-2020",
        "article_url": "https://apnews.com/article/california-wildfires-2020-archive",
        "article_title": "Wildfire engulfs northern California hillside amid record heatwave",
        "publication_date": "2020-09-09",
        "discovery_date": "2020-09-09",
        "caption": "Flames and dense smoke rise above pine ridges in Northern California in September 2020.",
        "context_summary": "Associated Press photo from the September 2020 California wildfire season.",
        "location": "California, USA",
        "event_type": "wildfire",
    },
    {
        "image_id": "ref-who-vaccine-2021",
        "scene_key": "vaccine_2021",
        "source_website": "who.int",
        "original_image_url": "https://www.who.int/images/default-source/health-topics/vaccine-vial-2021.jpg",
        "article_url": "https://www.who.int/news-room/feature-stories/detail/vaccine-rollout-2021",
        "article_title": "Global COVID-19 vaccination campaign reaches clinic distribution milestones",
        "publication_date": "2021-03-14",
        "discovery_date": "2021-03-15",
        "caption": "Standardized vaccine vial prepared for clinical immunization drive in March 2021.",
        "context_summary": "WHO public health documentation of vaccine cold-chain distribution in early 2021.",
        "location": "Geneva, Switzerland",
        "event_type": "vaccination",
    },
    {
        "image_id": "ref-nasa-launch-2023",
        "scene_key": "space_launch_2023",
        "source_website": "science.nasa.gov",
        "original_image_url": "https://science.nasa.gov/wp-content/uploads/2023/10/night-launch-2023.jpg",
        "article_url": "https://science.nasa.gov/missions/night-orbital-launch-2023",
        "article_title": "Orbital science payload lifts off during night launch window",
        "publication_date": "2023-10-13",
        "discovery_date": "2023-10-13",
        "caption": "Launch vehicle ascends during nighttime orbital mission in October 2023.",
        "context_summary": "NASA official mission photography of a verified nighttime orbital launch.",
        "location": "Kennedy Space Center, Florida",
        "event_type": "space_launch",
    },
    {
        "image_id": "ref-coastal-storm-2019",
        "scene_key": "storm_coast_2019",
        "source_website": "noaa.gov",
        "original_image_url": "https://www.noaa.gov/media/atlantic-storm-surge-2019.jpg",
        "article_url": "https://www.noaa.gov/stories/atlantic-hurricane-surge-2019",
        "article_title": "Storm surge batters coastal lighthouse during 2019 hurricane season",
        "publication_date": "2019-09-05",
        "discovery_date": "2019-09-06",
        "caption": "High waves crash near a coastal beacon during the September 2019 Atlantic storm.",
        "context_summary": "NOAA archival coastal observation image from the September 2019 Atlantic storm.",
        "location": "North Carolina, USA",
        "event_type": "storm",
    },
]


class ImageIndexStore:
    """
    Stores indexed images in SQLite and maintains an in-memory FAISS IndexFlatIP
    (or exact NumPy inner-product fallback when faiss is unavailable) for fast
    nearest-neighbor visual similarity search.
    """

    def __init__(
        self,
        extractor: ImageEmbeddingExtractor,
        db_path: Optional[Path] = None,
        seed_defaults: bool = True,
    ):
        self.extractor = extractor
        default_db = Path(__file__).resolve().parents[3] / "data" / "reverse_image_index.db"
        self.db_path = Path(db_path) if db_path else default_db
        self.db_path.parent.mkdir(parents=True, exist_ok=True)

        self.records: List[IndexedImageRecord] = []
        self._faiss_index = None
        self._emb_matrix: Optional[np.ndarray] = None

        self._init_db()
        if seed_defaults:
            self._seed_default_archive()
        self._reload_index()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path), timeout=10.0)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS indexed_images (
                    image_id TEXT PRIMARY KEY,
                    sha256 TEXT NOT NULL,
                    phash TEXT NOT NULL,
                    dhash TEXT NOT NULL,
                    region_phashes_json TEXT NOT NULL,
                    embedding_json TEXT NOT NULL,
                    crop_embedding_json TEXT NOT NULL,
                    preview_base64 TEXT NOT NULL,
                    source_website TEXT NOT NULL,
                    original_image_url TEXT,
                    article_url TEXT,
                    article_title TEXT NOT NULL,
                    publication_date TEXT,
                    discovery_date TEXT,
                    caption TEXT NOT NULL,
                    context_summary TEXT NOT NULL,
                    location TEXT,
                    event_type TEXT,
                    source_provider TEXT NOT NULL DEFAULT 'local_index',
                    created_at TEXT DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            conn.commit()

    def _seed_default_archive(self) -> None:
        with self._connect() as conn:
            count = conn.execute("SELECT COUNT(*) FROM indexed_images").fetchone()[0]
            if count > 0:
                return

        for item in DEFAULT_ARCHIVE_METADATA:
            img = _render_reference_scene(item["scene_key"])
            buf = io.BytesIO()
            img.save(buf, format="PNG")
            raw = buf.getvalue()
            sha = hashlib.sha256(raw).hexdigest()
            self.add_image(
                image=img,
                image_id=item["image_id"],
                sha256=sha,
                source_website=item["source_website"],
                original_image_url=item["original_image_url"],
                article_url=item["article_url"],
                article_title=item["article_title"],
                publication_date=item["publication_date"],
                discovery_date=item["discovery_date"],
                caption=item["caption"],
                context_summary=item["context_summary"],
                location=item.get("location"),
                event_type=item.get("event_type"),
                source_provider="local_index",
                reload_after=False,
            )

    def add_image(
        self,
        image: Image.Image,
        image_id: str,
        article_title: str,
        caption: str,
        context_summary: str,
        source_website: str = "local-archive",
        original_image_url: Optional[str] = None,
        article_url: Optional[str] = None,
        publication_date: Optional[str] = None,
        discovery_date: Optional[str] = None,
        location: Optional[str] = None,
        event_type: Optional[str] = None,
        source_provider: str = "local_index",
        sha256: Optional[str] = None,
        reload_after: bool = True,
    ) -> IndexedImageRecord:
        rgb = image.convert("RGB")
        if sha256 is None:
            buf = io.BytesIO()
            rgb.save(buf, format="PNG")
            sha256 = hashlib.sha256(buf.getvalue()).hexdigest()

        phash = compute_phash(rgb)
        dhash = compute_dhash(rgb)
        region_phashes = compute_region_phashes(rgb)
        emb = self.extractor.extract_embedding(rgb)
        crop_emb = self.extractor.extract_crop_embedding(rgb)
        preview = _image_to_thumbnail_b64(rgb)

        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO indexed_images (
                    image_id, sha256, phash, dhash, region_phashes_json,
                    embedding_json, crop_embedding_json, preview_base64,
                    source_website, original_image_url, article_url, article_title,
                    publication_date, discovery_date, caption, context_summary,
                    location, event_type, source_provider
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    image_id,
                    sha256,
                    phash,
                    dhash,
                    json.dumps(region_phashes),
                    json.dumps(emb.tolist()),
                    json.dumps(crop_emb.tolist()),
                    preview,
                    source_website,
                    original_image_url,
                    article_url,
                    article_title,
                    publication_date,
                    discovery_date,
                    caption,
                    context_summary,
                    location,
                    event_type,
                    source_provider,
                ),
            )
            conn.commit()

        rec = IndexedImageRecord(
            image_id=image_id,
            sha256=sha256,
            phash=phash,
            dhash=dhash,
            region_phashes=region_phashes,
            embedding=emb,
            crop_embedding=crop_emb,
            preview_base64=preview,
            source_website=source_website,
            original_image_url=original_image_url,
            article_url=article_url,
            article_title=article_title,
            publication_date=publication_date,
            discovery_date=discovery_date,
            caption=caption,
            context_summary=context_summary,
            location=location,
            event_type=event_type,
            source_provider=source_provider,
        )
        if reload_after:
            self._reload_index()
        return rec

    def _reload_index(self) -> None:
        records: List[IndexedImageRecord] = []
        with self._connect() as conn:
            rows = conn.execute("SELECT * FROM indexed_images").fetchall()
            for row in rows:
                records.append(
                    IndexedImageRecord(
                        image_id=row["image_id"],
                        sha256=row["sha256"],
                        phash=row["phash"],
                        dhash=row["dhash"],
                        region_phashes=json.loads(row["region_phashes_json"]),
                        embedding=np.array(json.loads(row["embedding_json"]), dtype=np.float32),
                        crop_embedding=np.array(json.loads(row["crop_embedding_json"]), dtype=np.float32),
                        preview_base64=row["preview_base64"],
                        source_website=row["source_website"],
                        original_image_url=row["original_image_url"],
                        article_url=row["article_url"],
                        article_title=row["article_title"],
                        publication_date=row["publication_date"],
                        discovery_date=row["discovery_date"],
                        caption=row["caption"],
                        context_summary=row["context_summary"],
                        location=row["location"],
                        event_type=row["event_type"],
                        source_provider=row["source_provider"],
                    )
                )

        self.records = records
        if not records:
            self._emb_matrix = None
            self._faiss_index = None
            return

        matrix = np.vstack([r.embedding for r in records]).astype(np.float32)
        self._emb_matrix = matrix

        if HAS_FAISS:
            index = faiss.IndexFlatIP(matrix.shape[1])
            index.add(matrix)
            self._faiss_index = index
        else:
            self._faiss_index = None

    def search(
        self,
        query_sha256: str,
        query_phash: str,
        query_region_phashes: Dict[str, str],
        query_embedding: np.ndarray,
        top_k: int = 5,
        min_similarity: float = 0.68,
    ) -> List[SimilarityMatch]:
        """
        Searches the indexed image collection using FAISS / cosine similarity
        plus perceptual hash (full and sub-region) matching.
        """
        if not self.records or self._emb_matrix is None:
            return []

        q = query_embedding.astype(np.float32).reshape(1, -1)
        if self._faiss_index is not None:
            scores, _ = self._faiss_index.search(q, len(self.records))
            # IndexFlatIP returns scores ordered by search; compute full dot for alignment by idx
            cos_sims = np.dot(self._emb_matrix, q.squeeze(0))
        else:
            cos_sims = np.dot(self._emb_matrix, q.squeeze(0))

        matches: List[SimilarityMatch] = []
        for idx, rec in enumerate(self.records):
            cos_full = float(np.clip(cos_sims[idx], 0.0, 1.0))
            cos_crop = float(np.clip(np.dot(rec.crop_embedding, q.squeeze(0)), 0.0, 1.0))
            best_cos = max(cos_full, cos_crop)

            p_sim, h_dist = best_region_phash_similarity(
                query_phash, query_region_phashes, rec.phash, rec.region_phashes
            )
            full_h_dist = hamming_distance(query_phash, rec.phash)

            # Determine match classification
            if query_sha256 == rec.sha256 or (cos_full >= 0.995 and full_h_dist <= 2):
                match_type = "exact_match"
                combined = max(best_cos, p_sim, 0.99)
            elif full_h_dist <= 12 or h_dist <= 8 or cos_full >= 0.94:
                match_type = "near_duplicate"
                combined = round(0.55 * best_cos + 0.45 * p_sim, 4)
            elif best_cos >= min_similarity or p_sim >= 0.80:
                match_type = "visually_similar"
                combined = round(0.70 * best_cos + 0.30 * p_sim, 4)
            else:
                continue

            matches.append(
                SimilarityMatch(
                    image_id=rec.image_id,
                    match_type=match_type,
                    similarity_score=round(min(1.0, max(0.0, combined)), 4),
                    cosine_similarity=round(best_cos, 4),
                    phash_similarity=round(p_sim, 4),
                    hamming_distance=h_dist,
                    preview_base64=rec.preview_base64,
                    source_website=rec.source_website,
                    original_image_url=rec.original_image_url,
                    article_url=rec.article_url,
                    article_title=rec.article_title,
                    publication_date=rec.publication_date,
                    discovery_date=rec.discovery_date,
                    caption=rec.caption,
                    context_summary=rec.context_summary,
                    location=rec.location,
                    event_type=rec.event_type,
                    source_provider=rec.source_provider,
                )
            )

        # Rank by match tier first (exact > near_duplicate > visually_similar), then similarity_score
        tier_rank = {"exact_match": 3, "near_duplicate": 2, "visually_similar": 1}
        matches.sort(key=lambda m: (tier_rank.get(m.match_type, 0), m.similarity_score), reverse=True)
        return matches[:top_k]
