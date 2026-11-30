import io
from pathlib import Path
from typing import List

import pytest
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from truthlens.api.main import app
from truthlens.services.reverse_image.context_extraction import (
    is_safe_external_url,
    parse_untrusted_html,
)
from truthlens.services.reverse_image.image_hashing import (
    ImageValidationError,
    validate_and_load_image,
)
from truthlens.services.reverse_image.reverse_image_service import ReverseImageService
from truthlens.services.reverse_image.similarity_search import (
    SimilarityMatch,
    _render_reference_scene,
)
from truthlens.services.reverse_image.source_discovery import SourceDiscoveryAdapter


def _pil_to_bytes(img: Image.Image, fmt: str = "PNG", **kwargs) -> bytes:
    buf = io.BytesIO()
    img.save(buf, format=fmt, **kwargs)
    return buf.getvalue()


def _make_distinct_unrelated_image() -> Image.Image:
    img = Image.new("RGB", (320, 240), (245, 245, 240))
    d = ImageDraw.Draw(img)
    for i in range(0, 320, 24):
        d.line([(i, 0), (320 - i, 240)], fill=(15, 15, 15), width=3)
    d.rectangle([10, 10, 80, 80], fill=(180, 255, 180))
    return img


class _FailingExternalAdapter(SourceDiscoveryAdapter):
    provider_name = "mock_failing_provider"

    def is_configured(self) -> bool:
        return True

    def search(self, image_bytes: bytes, sha256: str, max_results: int = 5) -> List[SimilarityMatch]:
        raise RuntimeError("External API rate limit exceeded (HTTP 429).")


def test_exact_resized_and_cropped_matching(tmp_path: Path):
    service = ReverseImageService(db_path=tmp_path / "test_rev.db", seed_defaults=True)
    flood_img = _render_reference_scene("flood_2018")

    # 1. Exact match
    exact_report = service.investigate(
        image_bytes=_pil_to_bytes(flood_img, "PNG"),
        declared_mime="image/png",
        user_caption="Archival photo of the August 2018 Kerala monsoon floods.",
    )
    assert exact_report["similar_matches"], "Expected exact match"
    assert exact_report["similar_matches"][0]["match_type"] == "exact_match"
    assert exact_report["similar_matches"][0]["source_website"] == "reuters.com"
    assert exact_report["final_assessment"]["outcome"] == "Contextually Consistent"

    # 2. Resized + JPEG compressed match
    resized_bytes = _pil_to_bytes(flood_img.resize((160, 120)), "JPEG", quality=60)
    resized_report = service.investigate(image_bytes=resized_bytes, declared_mime="image/jpeg")
    assert resized_report["similar_matches"]
    assert resized_report["similar_matches"][0]["image_id"] == "ref-kerala-flood-2018"
    assert resized_report["similar_matches"][0]["match_type"] in {"exact_match", "near_duplicate"}

    # 3. Cropped match (center 60%)
    w, h = flood_img.size
    cropped = flood_img.crop((int(w * 0.2), int(h * 0.2), int(w * 0.8), int(h * 0.8)))
    cropped_report = service.investigate(image_bytes=_pil_to_bytes(cropped, "PNG"), declared_mime="image/png")
    assert cropped_report["similar_matches"]
    assert cropped_report["similar_matches"][0]["image_id"] == "ref-kerala-flood-2018"
    assert cropped_report["similar_matches"][0]["match_type"] in {"exact_match", "near_duplicate"}


def test_unrelated_and_no_match_inconclusive(tmp_path: Path):
    service = ReverseImageService(db_path=tmp_path / "test_nomatch.db", seed_defaults=False)
    unrelated_bytes = _pil_to_bytes(_make_distinct_unrelated_image(), "PNG")

    report = service.investigate(
        image_bytes=unrelated_bytes,
        declared_mime="image/png",
        user_caption="Breaking event happening today.",
    )
    assert report["similar_matches"] == []
    assert report["original_context"]["earliest_appearance_found"] is False
    assert report["final_assessment"]["outcome"] == "Inconclusive"
    assert report["image_overview"]["exif_metadata"] == {}


def test_historical_reuse_vs_incorrect_caption(tmp_path: Path):
    service = ReverseImageService(db_path=tmp_path / "test_hist.db", seed_defaults=True)
    flood_bytes = _pil_to_bytes(_render_reference_scene("flood_2018"), "PNG")

    # Historical reuse: 2018 Kerala flood photo framed as happening in Delhi today
    hist_report = service.investigate(
        image_bytes=flood_bytes,
        declared_mime="image/png",
        user_caption="Severe flooding occurred in Delhi today.",
    )
    assert hist_report["context_consistency"]["historical_reuse_detected"] is True
    assert hist_report["context_consistency"]["location_consistency"] == "inconsistent"
    assert hist_report["context_consistency"]["date_consistency"] == "inconsistent"
    assert hist_report["final_assessment"]["outcome"] == "Historical Image Reuse Detected"

    # Incorrect caption without recency phrasing (event + location conflict)
    wildfire_bytes = _pil_to_bytes(_render_reference_scene("wildfire_2020"), "PNG")
    mislead_report = service.investigate(
        image_bytes=wildfire_bytes,
        declared_mime="image/png",
        user_caption="Flooding submerges streets in Delhi.",
    )
    assert mislead_report["context_consistency"]["event_consistency"] == "inconsistent"
    assert mislead_report["final_assessment"]["outcome"] == "Potentially Misleading Context"


def test_missing_publication_dates_handled_safely(tmp_path: Path):
    service = ReverseImageService(db_path=tmp_path / "test_nodate.db", seed_defaults=False)
    custom_img = _make_distinct_unrelated_image()
    service.index_store.add_image(
        image=custom_img,
        image_id="undated-1",
        article_title="Undated street scene",
        caption="A street scene with unknown date.",
        context_summary="Archived without publication date.",
        source_website="example.org",
        publication_date=None,
        discovery_date=None,
    )

    report = service.investigate(
        image_bytes=_pil_to_bytes(custom_img, "PNG"),
        declared_mime="image/png",
        user_caption="Street scene.",
    )
    assert report["original_context"]["earliest_appearance_found"] is False
    assert report["context_consistency"]["date_consistency"] == "unknown"
    assert report["final_assessment"]["outcome"] == "Inconclusive"


def test_external_api_failure_graceful(tmp_path: Path):
    service = ReverseImageService(db_path=tmp_path / "test_ext_fail.db", seed_defaults=True)
    service.discovery_manager.adapters = [_FailingExternalAdapter()]

    flood_bytes = _pil_to_bytes(_render_reference_scene("flood_2018"), "PNG")
    report = service.investigate(image_bytes=flood_bytes, declared_mime="image/png")

    statuses = {s["provider"]: s for s in report["provider_statuses"]}
    assert statuses["mock_failing_provider"]["status"] == "rate_limited"
    assert statuses["local_index"]["status"] == "ok"
    assert len(report["similar_matches"]) >= 1


def test_invalid_image_uploads_rejected():
    with pytest.raises(ImageValidationError):
        validate_and_load_image(b"", "image/png")

    with pytest.raises(ImageValidationError):
        validate_and_load_image(b"<svg xmlns='http://www.w3.org/2000/svg'></svg>", "image/svg+xml")

    with pytest.raises(ImageValidationError):
        validate_and_load_image(b"not-an-image-at-all", "image/jpeg")

    tiny = Image.new("RGB", (4, 4), (0, 0, 0))
    with pytest.raises(ImageValidationError):
        validate_and_load_image(_pil_to_bytes(tiny, "PNG"), "image/png")


def test_ssrf_and_untrusted_html_sanitization():
    assert is_safe_external_url("http://127.0.0.1/admin") is False
    assert is_safe_external_url("http://localhost:8000/api") is False
    assert is_safe_external_url("http://169.254.169.254/latest/meta-data/") is False
    assert is_safe_external_url("file:///etc/passwd") is False

    html = (
        "<html><head><title>Safe Title</title>"
        "<meta property='article:published_time' content='2020-09-09T10:00:00Z'/>"
        "<script>alert('xss')</script></head>"
        "<body><figcaption>Original photo caption</figcaption><p>Article text.</p></body></html>"
    )
    parsed = parse_untrusted_html(html)
    assert parsed["title"] == "Safe Title"
    assert parsed["publication_date"] == "2020-09-09"
    assert parsed["caption"] == "Original photo caption"
    assert "alert" not in parsed["excerpt"]


def test_reverse_image_api_endpoints():
    client = TestClient(app)

    prov = client.get("/api/v1/reverse-image/providers")
    assert prov.status_code == 200
    assert any(p["provider"] == "local_index" for p in prov.json()["providers"])

    bad = client.post(
        "/api/v1/reverse-image/analyze",
        files={"image": ("bad.txt", b"not-an-image", "text/plain")},
    )
    assert bad.status_code == 400

    sample_img = client.get("/api/v1/reverse-image/samples/ref-kerala-flood-2018/image")
    assert sample_img.status_code == 200

    res = client.post(
        "/api/v1/reverse-image/analyze",
        files={"image": ("flood.png", sample_img.content, "image/png")},
        data={"caption": "Severe flooding occurred in Delhi today."},
    )
    assert res.status_code == 200
    body = res.json()
    inv_id = body["investigation_id"]
    assert body["final_assessment"]["outcome"] == "Historical Image Reuse Detected"

    fetched = client.get(f"/api/v1/reverse-image/investigation/{inv_id}")
    assert fetched.status_code == 200
    assert fetched.json()["investigation_id"] == inv_id
