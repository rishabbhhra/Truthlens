"""
Modular reverse image source discovery adapters (Local Index, Google Cloud
Vision Web Detection, TinEye) with caching, rate-limit handling, and graceful
fallback when external API keys are not configured or fail.
"""
import base64
import hashlib
import logging
import os
import time
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Dict, List, Optional
from urllib.parse import urlparse

import httpx

from .similarity_search import ImageIndexStore, SimilarityMatch

logger = logging.getLogger(__name__)


@dataclass
class ProviderStatus:
    provider: str
    configured: bool
    status: str  # 'ok', 'unconfigured', 'rate_limited', 'error', 'cached'
    matches_found: int = 0
    message: Optional[str] = None


class SourceDiscoveryAdapter(ABC):
    provider_name: str = "base"

    @abstractmethod
    def is_configured(self) -> bool:
        raise NotImplementedError

    @abstractmethod
    def search(self, image_bytes: bytes, sha256: str, max_results: int = 5) -> List[SimilarityMatch]:
        raise NotImplementedError


class GoogleVisionWebAdapter(SourceDiscoveryAdapter):
    """
    Adapter for Google Cloud Vision API Web Detection.
    Requires GOOGLE_CLOUD_VISION_API_KEY in the environment.
    """

    provider_name = "google_vision_web"
    ENDPOINT = "https://vision.googleapis.com/v1/images:annotate"

    def __init__(self, timeout_seconds: float = 10.0):
        self.api_key = os.environ.get("GOOGLE_CLOUD_VISION_API_KEY", "").strip()
        self.timeout_seconds = timeout_seconds

    def is_configured(self) -> bool:
        return bool(self.api_key)

    def search(self, image_bytes: bytes, sha256: str, max_results: int = 5) -> List[SimilarityMatch]:
        if not self.is_configured():
            return []

        payload = {
            "requests": [
                {
                    "image": {"content": base64.b64encode(image_bytes).decode("ascii")},
                    "features": [{"type": "WEB_DETECTION", "maxResults": max(max_results, 10)}],
                }
            ]
        }

        with httpx.Client(timeout=self.timeout_seconds) as client:
            resp = client.post(self.ENDPOINT, params={"key": self.api_key}, json=payload)

        if resp.status_code == 429:
            raise RuntimeError("Google Vision API rate limit exceeded (HTTP 429).")
        resp.raise_for_status()

        data = resp.json()
        responses = data.get("responses") or []
        if not responses:
            return []
        web = responses[0].get("webDetection") or {}

        matches: List[SimilarityMatch] = []
        seen_urls = set()

        for page in web.get("pagesWithMatchingImages") or []:
            page_url = page.get("url")
            if not page_url or page_url in seen_urls:
                continue
            seen_urls.add(page_url)

            full_imgs = page.get("fullMatchingImages") or []
            partial_imgs = page.get("partialMatchingImages") or []
            img_url = (full_imgs[0].get("url") if full_imgs else None) or (
                partial_imgs[0].get("url") if partial_imgs else None
            )
            match_type = "exact_match" if full_imgs else "near_duplicate"
            sim = 0.96 if full_imgs else 0.88
            host = urlparse(page_url).netloc.lower() or "web"
            title = (page.get("pageTitle") or "").strip() or f"Matched page on {host}"

            matches.append(
                SimilarityMatch(
                    image_id=f"gv-{hashlib.sha1(page_url.encode()).hexdigest()[:12]}",
                    match_type=match_type,
                    similarity_score=sim,
                    cosine_similarity=sim,
                    phash_similarity=sim,
                    hamming_distance=0 if full_imgs else 6,
                    preview_base64=None,
                    source_website=host,
                    original_image_url=img_url,
                    article_url=page_url,
                    article_title=title,
                    publication_date=None,
                    discovery_date=None,
                    caption=title,
                    context_summary=f"Web page containing matching image discovered via Google Vision ({host}).",
                    source_provider=self.provider_name,
                )
            )
            if len(matches) >= max_results:
                break

        for img_entry in (web.get("visuallySimilarImages") or [])[:max_results]:
            if len(matches) >= max_results:
                break
            img_url = img_entry.get("url")
            if not img_url or img_url in seen_urls:
                continue
            seen_urls.add(img_url)
            host = urlparse(img_url).netloc.lower() or "web"
            matches.append(
                SimilarityMatch(
                    image_id=f"gv-sim-{hashlib.sha1(img_url.encode()).hexdigest()[:12]}",
                    match_type="visually_similar",
                    similarity_score=0.78,
                    cosine_similarity=0.78,
                    phash_similarity=0.70,
                    hamming_distance=16,
                    preview_base64=None,
                    source_website=host,
                    original_image_url=img_url,
                    article_url=None,
                    article_title=f"Visually similar image on {host}",
                    publication_date=None,
                    discovery_date=None,
                    caption="",
                    context_summary=f"Visually similar image reported by Google Vision on {host}.",
                    source_provider=self.provider_name,
                )
            )

        return matches[:max_results]


class TinEyeAdapter(SourceDiscoveryAdapter):
    """
    Adapter for TinEye Reverse Image Search REST API.
    Requires TINEYE_API_KEY in the environment.
    """

    provider_name = "tineye"
    ENDPOINT = "https://api.tineye.com/rest/search/"

    def __init__(self, timeout_seconds: float = 10.0):
        self.api_key = os.environ.get("TINEYE_API_KEY", "").strip()
        self.timeout_seconds = timeout_seconds

    def is_configured(self) -> bool:
        return bool(self.api_key)

    def search(self, image_bytes: bytes, sha256: str, max_results: int = 5) -> List[SimilarityMatch]:
        if not self.is_configured():
            return []

        headers = {"x-api-key": self.api_key}
        files = {"image": ("query.jpg", image_bytes, "image/jpeg")}
        with httpx.Client(timeout=self.timeout_seconds) as client:
            resp = client.post(self.ENDPOINT, headers=headers, files=files, params={"limit": max_results})

        if resp.status_code == 429:
            raise RuntimeError("TinEye API rate limit exceeded (HTTP 429).")
        resp.raise_for_status()

        data = resp.json()
        raw_matches = (data.get("results") or {}).get("matches") or []
        matches: List[SimilarityMatch] = []

        for m in raw_matches[:max_results]:
            score = float(m.get("score") or 0.85)
            norm_score = round(min(1.0, max(0.0, score / 100.0 if score > 1.0 else score)), 4)
            backlinks = m.get("backlinks") or []
            first_bl = backlinks[0] if backlinks else {}
            article_url = first_bl.get("backlink")
            img_url = first_bl.get("url") or m.get("image_url")
            crawl_date = first_bl.get("crawl_date")
            host = m.get("domain") or (urlparse(article_url).netloc.lower() if article_url else "web")

            matches.append(
                SimilarityMatch(
                    image_id=f"te-{hashlib.sha1((article_url or img_url or host).encode()).hexdigest()[:12]}",
                    match_type="near_duplicate" if norm_score >= 0.85 else "visually_similar",
                    similarity_score=norm_score,
                    cosine_similarity=norm_score,
                    phash_similarity=norm_score,
                    hamming_distance=4,
                    preview_base64=None,
                    source_website=host,
                    original_image_url=img_url,
                    article_url=article_url,
                    article_title=f"Indexed appearance on {host}",
                    publication_date=None,
                    discovery_date=crawl_date,
                    caption="",
                    context_summary=f"Image match discovered by TinEye on {host}.",
                    source_provider=self.provider_name,
                )
            )

        return matches


class SourceDiscoveryManager:
    """
    Coordinates local FAISS/pHash index search and optional external adapters
    with in-memory TTL caching and per-provider rate-limit tracking.
    """

    def __init__(
        self,
        index_store: ImageIndexStore,
        adapters: Optional[List[SourceDiscoveryAdapter]] = None,
        cache_ttl_seconds: int = 3600,
    ):
        self.index_store = index_store
        self.adapters: List[SourceDiscoveryAdapter] = (
            adapters if adapters is not None else [GoogleVisionWebAdapter(), TinEyeAdapter()]
        )
        self.cache_ttl_seconds = cache_ttl_seconds
        self._external_cache: Dict[str, tuple[float, List[SimilarityMatch]]] = {}

    def get_provider_capabilities(self) -> List[Dict[str, object]]:
        caps = [
            {
                "provider": "local_index",
                "configured": True,
                "indexed_images": len(self.index_store.records),
            }
        ]
        for adapter in self.adapters:
            caps.append(
                {
                    "provider": adapter.provider_name,
                    "configured": adapter.is_configured(),
                }
            )
        return caps

    def discover(
        self,
        image_bytes: bytes,
        sha256: str,
        phash: str,
        region_phashes: Dict[str, str],
        embedding,
        max_results: int = 5,
    ) -> tuple[List[SimilarityMatch], List[ProviderStatus]]:
        statuses: List[ProviderStatus] = []

        # 1. Local FAISS + pHash index (always available)
        local_matches = self.index_store.search(
            query_sha256=sha256,
            query_phash=phash,
            query_region_phashes=region_phashes,
            query_embedding=embedding,
            top_k=max_results,
        )
        statuses.append(
            ProviderStatus(
                provider="local_index",
                configured=True,
                status="ok",
                matches_found=len(local_matches),
                message=f"Searched {len(self.index_store.records)} indexed reference images.",
            )
        )

        # 2. External adapters (cached by sha256)
        external_matches: List[SimilarityMatch] = []
        now = time.time()
        cached = self._external_cache.get(sha256)
        if cached and (now - cached[0]) < self.cache_ttl_seconds:
            external_matches = list(cached[1])
            for adapter in self.adapters:
                statuses.append(
                    ProviderStatus(
                        provider=adapter.provider_name,
                        configured=adapter.is_configured(),
                        status="cached" if adapter.is_configured() else "unconfigured",
                        matches_found=sum(1 for m in external_matches if m.source_provider == adapter.provider_name),
                    )
                )
        else:
            for adapter in self.adapters:
                if not adapter.is_configured():
                    statuses.append(
                        ProviderStatus(
                            provider=adapter.provider_name,
                            configured=False,
                            status="unconfigured",
                            matches_found=0,
                            message="API key not configured in environment.",
                        )
                    )
                    continue
                try:
                    found = adapter.search(image_bytes, sha256, max_results=max_results)
                    external_matches.extend(found)
                    statuses.append(
                        ProviderStatus(
                            provider=adapter.provider_name,
                            configured=True,
                            status="ok",
                            matches_found=len(found),
                        )
                    )
                except Exception as exc:
                    is_rl = "429" in str(exc) or "rate limit" in str(exc).lower()
                    logger.warning("External provider %s failed: %s", adapter.provider_name, exc)
                    statuses.append(
                        ProviderStatus(
                            provider=adapter.provider_name,
                            configured=True,
                            status="rate_limited" if is_rl else "error",
                            matches_found=0,
                            message=str(exc)[:200],
                        )
                    )
            if external_matches:
                self._external_cache[sha256] = (now, list(external_matches))

        # 3. Combine & deduplicate by article_url or image_id
        combined = list(local_matches)
        seen_urls = {m.article_url for m in combined if m.article_url}
        for ext in external_matches:
            if ext.article_url and ext.article_url in seen_urls:
                continue
            if ext.article_url:
                seen_urls.add(ext.article_url)
            combined.append(ext)

        tier_rank = {"exact_match": 3, "near_duplicate": 2, "visually_similar": 1}
        combined.sort(key=lambda m: (tier_rank.get(m.match_type, 0), m.similarity_score), reverse=True)
        return combined[:max_results], statuses
