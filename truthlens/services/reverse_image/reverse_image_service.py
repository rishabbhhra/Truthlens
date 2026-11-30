"""
Orchestrator service for Reverse Image Search & Context Verification.
Coordinates validation, hashing, embedding extraction, FAISS/adapter search,
context extraction, consistency verification, and SQLite investigation persistence.
"""
import base64
import datetime as dt
import io
import json
import logging
import sqlite3
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional

from PIL import Image

from truthlens.pipeline.orchestrator import TruthLensPipeline

from .context_extraction import extract_original_context
from .context_verification import ContextVerifier
from .image_embedding import ImageEmbeddingExtractor
from .image_hashing import validate_and_load_image
from .similarity_search import ImageIndexStore, _image_to_thumbnail_b64
from .source_discovery import SourceDiscoveryManager

logger = logging.getLogger(__name__)


class ReverseImageService:
    """End-to-end Reverse Image Search & Context Verification service."""

    def __init__(
        self,
        pipeline: Optional[TruthLensPipeline] = None,
        db_path: Optional[Path] = None,
        seed_defaults: bool = True,
    ):
        default_db = Path(__file__).resolve().parents[3] / "data" / "reverse_image_index.db"
        self.db_path = Path(db_path) if db_path else default_db
        self.db_path.parent.mkdir(parents=True, exist_ok=True)

        vision_encoder = pipeline.model.vision_encoder if pipeline is not None else None
        preprocessor = pipeline.preprocessor if pipeline is not None else None
        device = pipeline.device if pipeline is not None else "cpu"
        claim_extractor = pipeline.claim_extractor if pipeline is not None else None
        nli_encoder = pipeline.stance_scorer.cross_encoder if pipeline is not None else None

        self.extractor = ImageEmbeddingExtractor(
            vision_encoder=vision_encoder,
            preprocessor=preprocessor,
            device=device,
        )
        self.index_store = ImageIndexStore(
            extractor=self.extractor,
            db_path=self.db_path,
            seed_defaults=seed_defaults,
        )
        self.discovery_manager = SourceDiscoveryManager(index_store=self.index_store)
        self.context_verifier = ContextVerifier(
            claim_extractor=claim_extractor,
            nli_encoder=nli_encoder,
        )
        self._init_investigations_table()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path), timeout=10.0)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_investigations_table(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS reverse_image_investigations (
                    investigation_id TEXT PRIMARY KEY,
                    created_at TEXT NOT NULL,
                    final_assessment TEXT NOT NULL,
                    user_caption TEXT,
                    sha256 TEXT NOT NULL,
                    report_json TEXT NOT NULL
                )
                """
            )
            conn.commit()

    def investigate(
        self,
        image_bytes: bytes,
        declared_mime: Optional[str] = None,
        user_caption: Optional[str] = None,
        max_results: int = 5,
        save_report: bool = True,
    ) -> Dict[str, Any]:
        """
        Runs a complete reverse image & context verification investigation.
        Raises ImageValidationError if the uploaded file is invalid.
        """
        rgb_image, meta = validate_and_load_image(image_bytes, declared_mime=declared_mime)
        query_embedding = self.extractor.extract_embedding(rgb_image)

        matches, provider_statuses = self.discovery_manager.discover(
            image_bytes=image_bytes,
            sha256=meta.sha256,
            phash=meta.phash,
            region_phashes=meta.region_phashes,
            embedding=query_embedding,
            max_results=max_results,
        )

        original_context = extract_original_context(matches)
        consistency = self.context_verifier.verify(
            user_caption=user_caption,
            matches=matches,
            original_context=original_context,
        )

        investigation_id = f"rev-{uuid.uuid4().hex[:12]}"
        created_at = dt.datetime.now(dt.timezone.utc).isoformat()
        preview_b64 = _image_to_thumbnail_b64(rgb_image, max_size=(360, 270))

        report: Dict[str, Any] = {
            "investigation_id": investigation_id,
            "created_at": created_at,
            "user_caption": (user_caption or "").strip() or None,
            "image_overview": {
                "preview_base64": preview_b64,
                "width": meta.width,
                "height": meta.height,
                "file_format": meta.file_format,
                "mime_type": meta.mime_type,
                "file_size_bytes": meta.file_size_bytes,
                "sha256": meta.sha256,
                "phash": meta.phash,
                "dhash": meta.dhash,
                "exif_metadata": meta.exif,
            },
            "similar_matches": [
                {
                    "image_id": m.image_id,
                    "match_type": m.match_type,
                    "similarity_score": m.similarity_score,
                    "cosine_similarity": m.cosine_similarity,
                    "phash_similarity": m.phash_similarity,
                    "hamming_distance": m.hamming_distance,
                    "preview_base64": m.preview_base64,
                    "source_website": m.source_website,
                    "original_image_url": m.original_image_url,
                    "article_url": m.article_url,
                    "article_title": m.article_title,
                    "publication_date": m.publication_date,
                    "discovery_date": m.discovery_date,
                    "caption": m.caption,
                    "context_summary": m.context_summary,
                    "location": m.location,
                    "event_type": m.event_type,
                    "source_provider": m.source_provider,
                }
                for m in matches
            ],
            "original_context": {
                "earliest_appearance_found": original_context.earliest_appearance_found,
                "earliest_match_id": original_context.earliest_match_id,
                "earliest_source_website": original_context.earliest_source_website,
                "earliest_article_url": original_context.earliest_article_url,
                "earliest_article_title": original_context.earliest_article_title,
                "earliest_publication_date": original_context.earliest_publication_date,
                "earliest_discovery_date": original_context.earliest_discovery_date,
                "associated_caption": original_context.associated_caption,
                "original_article_context": original_context.original_article_context,
                "evidence_note": original_context.evidence_note,
                "other_appearances": original_context.other_appearances,
            },
            "context_consistency": {
                "caption_image_consistency": consistency.caption_image_consistency,
                "location_consistency": consistency.location_consistency,
                "event_consistency": consistency.event_consistency,
                "date_consistency": consistency.date_consistency,
                "historical_reuse_detected": consistency.historical_reuse_detected,
            },
            "final_assessment": {
                "outcome": consistency.final_assessment,
                "confidence": consistency.confidence,
                "explanation": consistency.explanation,
                "evidence_points": consistency.evidence_points,
            },
            "provider_statuses": [
                {
                    "provider": ps.provider,
                    "configured": ps.configured,
                    "status": ps.status,
                    "matches_found": ps.matches_found,
                    "message": ps.message,
                }
                for ps in provider_statuses
            ],
        }

        if save_report:
            self._save_investigation(report)

        return report

    def _save_investigation(self, report: Dict[str, Any]) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO reverse_image_investigations (
                    investigation_id, created_at, final_assessment, user_caption, sha256, report_json
                ) VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    report["investigation_id"],
                    report["created_at"],
                    report["final_assessment"]["outcome"],
                    report.get("user_caption"),
                    report["image_overview"]["sha256"],
                    json.dumps(report),
                ),
            )
            conn.commit()

    def get_investigation(self, investigation_id: str) -> Optional[Dict[str, Any]]:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT report_json FROM reverse_image_investigations WHERE investigation_id = ?",
                (investigation_id,),
            ).fetchone()
        if not row:
            return None
        return json.loads(row["report_json"])

    def list_investigations(self, limit: int = 20) -> List[Dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT investigation_id, created_at, final_assessment, user_caption, sha256
                FROM reverse_image_investigations
                ORDER BY created_at DESC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()
        return [dict(r) for r in rows]
