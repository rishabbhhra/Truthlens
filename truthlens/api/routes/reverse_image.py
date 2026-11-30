import io
import logging
from typing import List, Optional

from fastapi import APIRouter, File, Form, HTTPException, Response, UploadFile

from truthlens.services.reverse_image.image_hashing import ImageValidationError, MAX_IMAGE_BYTES
from truthlens.services.reverse_image.reverse_image_service import ReverseImageService
from truthlens.services.reverse_image.similarity_search import _render_reference_scene, DEFAULT_ARCHIVE_METADATA
from ..schemas_reverse_image import (
    ReverseImageInvestigationSummary,
    ReverseImageReportResponse,
)
from .analyze import get_pipeline

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/v1/reverse-image", tags=["Reverse Image Search"])

_reverse_image_service: Optional[ReverseImageService] = None


def get_reverse_image_service() -> ReverseImageService:
    global _reverse_image_service
    if _reverse_image_service is None:
        pipeline = get_pipeline()
        _reverse_image_service = ReverseImageService(pipeline=pipeline)
    return _reverse_image_service


@router.post("/analyze", response_model=ReverseImageReportResponse)
async def analyze_reverse_image(
    image: UploadFile = File(..., description="Image file to investigate"),
    caption: Optional[str] = Form(None, description="Optional caption or claim to verify against original context"),
    max_results: int = Form(5, ge=1, le=20),
):
    """
    Performs reverse image similarity search, source discovery, context extraction,
    and caption-context verification on an uploaded image.
    """
    raw_bytes = await image.read(MAX_IMAGE_BYTES + 1)
    if len(raw_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Image exceeds maximum allowed upload size of {MAX_IMAGE_BYTES // (1024 * 1024)} MB.",
        )

    service = get_reverse_image_service()
    try:
        report = service.investigate(
            image_bytes=raw_bytes,
            declared_mime=image.content_type,
            user_caption=caption,
            max_results=max_results,
            save_report=True,
        )
        return ReverseImageReportResponse(**report)
    except ImageValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Reverse image investigation failed: %s", exc)
        raise HTTPException(status_code=500, detail="Reverse image analysis failed.") from exc


@router.get("/investigation/{investigation_id}", response_model=ReverseImageReportResponse)
async def get_investigation(investigation_id: str):
    """Retrieves a previously saved reverse image investigation report by ID."""
    service = get_reverse_image_service()
    report = service.get_investigation(investigation_id)
    if not report:
        raise HTTPException(status_code=404, detail=f"Investigation '{investigation_id}' not found.")
    return ReverseImageReportResponse(**report)


@router.get("/investigations", response_model=List[ReverseImageInvestigationSummary])
async def list_investigations(limit: int = 20):
    """Lists recent reverse image investigations."""
    service = get_reverse_image_service()
    safe_limit = max(1, min(limit, 100))
    return [ReverseImageInvestigationSummary(**row) for row in service.list_investigations(limit=safe_limit)]


@router.get("/providers")
async def get_provider_status():
    """Reports configured reverse image discovery providers and local index size."""
    service = get_reverse_image_service()
    return {"providers": service.discovery_manager.get_provider_capabilities()}


@router.get("/samples")
async def list_sample_scenarios():
    """Lists built-in test scenarios for quick Reverse Image Search verification."""
    return {
        "samples": [
            {
                "id": item["image_id"],
                "scene_key": item["scene_key"],
                "title": item["article_title"],
                "suggested_misleading_caption": (
                    "Severe flooding occurred in Delhi today."
                    if item["scene_key"] == "flood_2018"
                    else (
                        "Breaking: Massive wildfire erupts in Mumbai this morning."
                        if item["scene_key"] == "wildfire_2020"
                        else f"Breaking news today: {item['caption']}"
                    )
                ),
                "suggested_consistent_caption": f"Archival photo ({item['publication_date'][:4]}): {item['caption']}",
                "image_endpoint": f"/api/v1/reverse-image/samples/{item['image_id']}/image",
            }
            for item in DEFAULT_ARCHIVE_METADATA[:3]
        ]
    }


@router.get("/samples/{sample_id}/image")
async def get_sample_image(sample_id: str):
    """Serves a built-in reference sample image as PNG bytes for frontend testing."""
    match = next((item for item in DEFAULT_ARCHIVE_METADATA if item["image_id"] == sample_id), None)
    if not match:
        raise HTTPException(status_code=404, detail="Sample image not found.")
    img = _render_reference_scene(match["scene_key"])
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return Response(content=buf.getvalue(), media_type="image/png")
