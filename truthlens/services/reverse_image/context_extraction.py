"""
Safe article context extraction with SSRF protection, untrusted-HTML
sanitization, and strict separation of publication vs. discovery dates.
"""
import ipaddress
import logging
import os
import re
import socket
from dataclasses import dataclass
from html.parser import HTMLParser
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

import httpx

from .similarity_search import SimilarityMatch

logger = logging.getLogger(__name__)

MAX_HTML_BYTES = 512 * 1024  # 512 KB cap
ISO_DATE_RE = re.compile(r"\b(19\d{2}|20\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(?=\b|T|\s|$)")


def is_safe_external_url(url: str) -> bool:
    """
    Validates that a URL is safe to fetch (prevents SSRF against localhost,
    private networks, link-local / cloud metadata IPs, and non-HTTP schemes).
    """
    if not url or not isinstance(url, str):
        return False
    try:
        parsed = urlparse(url.strip())
    except Exception:
        return False

    if parsed.scheme.lower() not in {"http", "https"}:
        return False
    if not parsed.hostname or parsed.username or parsed.password:
        return False

    host = parsed.hostname.lower().strip(".")
    if host in {"localhost", "metadata.google.internal"} or host.endswith((".local", ".internal", ".localhost")):
        return False

    # Check if host is a literal IP
    try:
        ip_obj = ipaddress.ip_address(host)
        if (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_multicast
            or ip_obj.is_reserved
            or ip_obj.is_unspecified
        ):
            return False
        return True
    except ValueError:
        pass

    # Resolve hostname and verify all returned IPs are public
    try:
        infos = socket.getaddrinfo(host, parsed.port or (443 if parsed.scheme == "https" else 80), proto=socket.IPPROTO_TCP)
        for info in infos:
            addr = info[4][0]
            ip_obj = ipaddress.ip_address(addr)
            if (
                ip_obj.is_private
                or ip_obj.is_loopback
                or ip_obj.is_link_local
                or ip_obj.is_multicast
                or ip_obj.is_reserved
                or ip_obj.is_unspecified
            ):
                return False
    except socket.gaierror:
        # Unresolvable in offline environment; still reject fetching
        return False
    except Exception:
        return False

    return True


class _SafeArticleHTMLParser(HTMLParser):
    """Extracts plain text metadata from untrusted HTML while discarding scripts/styles."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self._skip_depth = 0
        self._in_title = False
        self._in_figcaption = False
        self.title_parts: List[str] = []
        self.figcaptions: List[str] = []
        self.body_parts: List[str] = []
        self.meta: Dict[str, str] = {}
        self.time_dates: List[str] = []

    def handle_starttag(self, tag: str, attrs: List[tuple]) -> None:
        t = tag.lower()
        if t in {"script", "style", "noscript", "iframe", "svg"}:
            self._skip_depth += 1
            return
        if self._skip_depth > 0:
            return
        if t == "title":
            self._in_title = True
        elif t == "figcaption":
            self._in_figcaption = True
        elif t == "meta":
            attr_map = {k.lower(): (v or "") for k, v in attrs if k}
            key = (attr_map.get("property") or attr_map.get("name") or "").lower().strip()
            val = attr_map.get("content", "").strip()
            if key and val and key not in self.meta:
                self.meta[key] = val[:400]
        elif t == "time":
            attr_map = {k.lower(): (v or "") for k, v in attrs if k}
            dt = attr_map.get("datetime", "").strip()
            if dt:
                self.time_dates.append(dt[:32])

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in {"script", "style", "noscript", "iframe", "svg"} and self._skip_depth > 0:
            self._skip_depth -= 1
            return
        if t == "title":
            self._in_title = False
        elif t == "figcaption":
            self._in_figcaption = False

    def handle_data(self, data: str) -> None:
        if self._skip_depth > 0:
            return
        cleaned = " ".join(data.split())
        if not cleaned:
            return
        if self._in_title:
            self.title_parts.append(cleaned)
        elif self._in_figcaption:
            self.figcaptions.append(cleaned)
        elif len(" ".join(self.body_parts)) < 1500:
            self.body_parts.append(cleaned)


def parse_untrusted_html(html_text: str) -> Dict[str, Any]:
    """Parses untrusted HTML into safe, sanitized plain-text fields."""
    parser = _SafeArticleHTMLParser()
    parser.feed(html_text[:MAX_HTML_BYTES])

    title = (
        parser.meta.get("og:title")
        or parser.meta.get("twitter:title")
        or " ".join(parser.title_parts).strip()
    )
    description = (
        parser.meta.get("og:description")
        or parser.meta.get("description")
        or ""
    )
    pub_raw = (
        parser.meta.get("article:published_time")
        or parser.meta.get("pubdate")
        or parser.meta.get("publish-date")
        or (parser.time_dates[0] if parser.time_dates else "")
    )
    pub_date = None
    if pub_raw:
        m = ISO_DATE_RE.search(pub_raw)
        if m:
            pub_date = m.group(0)

    caption = parser.figcaptions[0][:300] if parser.figcaptions else description[:300]
    excerpt = " ".join(parser.body_parts)[:500]
    return {
        "title": title[:250],
        "description": description[:400],
        "publication_date": pub_date,
        "caption": caption,
        "excerpt": excerpt,
    }


def fetch_article_context(url: str, timeout_seconds: float = 5.0) -> Optional[Dict[str, Any]]:
    """
    Safely fetches and parses an external article URL if SSRF checks pass
    and remote fetching is enabled (TRUTHLENS_FETCH_EXTERNAL_CONTEXT=1).
    """
    if os.environ.get("TRUTHLENS_FETCH_EXTERNAL_CONTEXT", "0") != "1":
        return None
    if not is_safe_external_url(url):
        logger.warning("Blocked unsafe URL for context extraction: %s", url)
        return None

    try:
        with httpx.Client(
            timeout=timeout_seconds,
            follow_redirects=False,
            headers={"User-Agent": "TruthLens-ForensicBot/1.0"},
        ) as client:
            resp = client.get(url)
        if resp.status_code != 200:
            return None
        ctype = resp.headers.get("content-type", "").lower()
        if "text/html" not in ctype:
            return None
        return parse_untrusted_html(resp.text)
    except Exception as exc:
        logger.debug("Context fetch failed for %s: %s", url, exc)
        return None


@dataclass
class OriginalContextReport:
    earliest_appearance_found: bool
    earliest_match_id: Optional[str]
    earliest_source_website: Optional[str]
    earliest_article_url: Optional[str]
    earliest_article_title: Optional[str]
    earliest_publication_date: Optional[str]
    earliest_discovery_date: Optional[str]
    associated_caption: Optional[str]
    original_article_context: Optional[str]
    evidence_note: str
    other_appearances: List[Dict[str, Any]]


def extract_original_context(matches: List[SimilarityMatch]) -> OriginalContextReport:
    """
    Determines the earliest identified appearance ONLY when supported by
    sufficient evidence (an exact or near-duplicate match with a known
    publication or discovery date). Never fabricates earliest appearance.
    """
    if not matches:
        return OriginalContextReport(
            earliest_appearance_found=False,
            earliest_match_id=None,
            earliest_source_website=None,
            earliest_article_url=None,
            earliest_article_title=None,
            earliest_publication_date=None,
            earliest_discovery_date=None,
            associated_caption=None,
            original_article_context=None,
            evidence_note="No visually matching or duplicate appearances were found in the indexed or external sources.",
            other_appearances=[],
        )

    # Optionally enrich external matches if enabled
    for m in matches:
        if m.source_provider != "local_index" and m.article_url:
            fetched = fetch_article_context(m.article_url)
            if fetched:
                if fetched.get("title") and m.article_title.startswith("Matched page"):
                    m.article_title = fetched["title"]
                if fetched.get("publication_date") and not m.publication_date:
                    m.publication_date = fetched["publication_date"]
                if fetched.get("caption") and not m.caption:
                    m.caption = fetched["caption"]
                if fetched.get("excerpt"):
                    m.context_summary = fetched["excerpt"]

    # Eligible candidates for "earliest identified appearance": must be exact or near_duplicate
    strong_matches = [m for m in matches if m.match_type in {"exact_match", "near_duplicate"}]
    dated_strong = [m for m in strong_matches if (m.publication_date or m.discovery_date)]

    if not strong_matches:
        return OriginalContextReport(
            earliest_appearance_found=False,
            earliest_match_id=None,
            earliest_source_website=None,
            earliest_article_url=None,
            earliest_article_title=None,
            earliest_publication_date=None,
            earliest_discovery_date=None,
            associated_caption=None,
            original_article_context=None,
            evidence_note=(
                "Only visually similar images were found (no exact or near-duplicate match). "
                "Insufficient evidence to establish an original or earliest appearance."
            ),
            other_appearances=[
                {
                    "image_id": m.image_id,
                    "source_website": m.source_website,
                    "article_url": m.article_url,
                    "article_title": m.article_title,
                    "publication_date": m.publication_date,
                    "discovery_date": m.discovery_date,
                    "match_type": m.match_type,
                    "similarity_score": m.similarity_score,
                }
                for m in matches
            ],
        )

    if dated_strong:
        dated_strong.sort(key=lambda m: (m.publication_date or m.discovery_date or "9999-99-99"))
        earliest = dated_strong[0]
        date_kind = "publication date" if earliest.publication_date else "discovery/crawl date"
        evidence_note = (
            f"Earliest dated exact/near-duplicate match found on {earliest.source_website} "
            f"with {date_kind} {earliest.publication_date or earliest.discovery_date}."
        )
    else:
        earliest = strong_matches[0]
        evidence_note = (
            f"Exact/near-duplicate match found on {earliest.source_website}, "
            "but no verified publication or discovery date is available in the metadata."
        )

    others = [
        {
            "image_id": m.image_id,
            "source_website": m.source_website,
            "article_url": m.article_url,
            "article_title": m.article_title,
            "publication_date": m.publication_date,
            "discovery_date": m.discovery_date,
            "match_type": m.match_type,
            "similarity_score": m.similarity_score,
        }
        for m in matches
        if m.image_id != earliest.image_id
    ]

    return OriginalContextReport(
        earliest_appearance_found=bool(dated_strong),
        earliest_match_id=earliest.image_id,
        earliest_source_website=earliest.source_website,
        earliest_article_url=earliest.article_url,
        earliest_article_title=earliest.article_title,
        earliest_publication_date=earliest.publication_date,
        earliest_discovery_date=earliest.discovery_date,
        associated_caption=earliest.caption or None,
        original_article_context=earliest.context_summary or None,
        evidence_note=evidence_note,
        other_appearances=others,
    )
