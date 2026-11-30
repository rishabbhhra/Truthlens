"""
Caption & Context Verification engine.
Compares user-supplied captions/claims against discovered image provenance,
location, event type, and publication dates while avoiding false positives on
legitimate historical photo usage.
"""
import datetime as dt
import re
from dataclasses import dataclass, field
from typing import Dict, List, Optional

from truthlens.retrieval.claim_extractor import ClaimExtractor
from truthlens.verification.nli_cross_encoder import NLICrossEncoder

from .context_extraction import OriginalContextReport
from .similarity_search import SimilarityMatch

YEAR_RE = re.compile(r"\b(19\d{2}|20\d{2})\b")
RECENCY_TERMS = {
    "today",
    "yesterday",
    "just now",
    "breaking",
    "this morning",
    "tonight",
    "right now",
    "hours ago",
    "currently",
    "happening now",
    "live",
    "latest",
}

EVENT_KEYWORDS = {
    "flooding": {"flood", "flooding", "flooded", "floodwaters", "submerged", "inundated", "monsoon", "waterlogged"},
    "wildfire": {"wildfire", "fire", "flames", "smoke", "blaze", "bushfire", "forest fire"},
    "vaccination": {"vaccine", "vaccination", "immunization", "shot", "dose", "vial", "covid"},
    "space_launch": {"rocket", "launch", "orbital", "space", "liftoff", "nasa", "spacecraft"},
    "storm": {"storm", "hurricane", "cyclone", "typhoon", "surge", "coastal"},
}

KNOWN_LOCATIONS = [
    "delhi", "new delhi", "mumbai", "kerala", "kochi", "india",
    "california", "florida", "north carolina", "texas", "new york", "usa",
    "geneva", "switzerland", "london", "paris", "tokyo", "beijing", "ukraine", "gaza",
]


@dataclass
class ContextConsistencyResult:
    caption_image_consistency: str  # 'consistent', 'inconsistent', 'unknown'
    location_consistency: str       # 'consistent', 'inconsistent', 'unknown'
    event_consistency: str          # 'consistent', 'inconsistent', 'unknown'
    date_consistency: str           # 'consistent', 'inconsistent', 'unknown'
    historical_reuse_detected: bool
    final_assessment: str           # 'Contextually Consistent' | 'Potentially Misleading Context' | 'Historical Image Reuse Detected' | 'Inconclusive'
    confidence: float
    explanation: str
    evidence_points: List[str] = field(default_factory=list)


def _extract_locations(text: str) -> List[str]:
    lower = text.lower()
    found = [loc for loc in KNOWN_LOCATIONS if re.search(rf"\b{re.escape(loc)}\b", lower)]
    return found


def _extract_event_types(text: str) -> List[str]:
    lower = text.lower()
    found = []
    for event, kws in EVENT_KEYWORDS.items():
        if any(re.search(rf"\b{re.escape(kw)}\b", lower) for kw in kws):
            found.append(event)
    return found


def _has_recency_claim(text: str) -> bool:
    lower = text.lower()
    return any(term in lower for term in RECENCY_TERMS)


class ContextVerifier:
    """
    Verifies whether a user caption/claim is consistent with an image's
    discovered original context, location, event, and timeline.
    Reuses TruthLens's ClaimExtractor and NLICrossEncoder.
    """

    def __init__(
        self,
        claim_extractor: Optional[ClaimExtractor] = None,
        nli_encoder: Optional[NLICrossEncoder] = None,
    ):
        self.claim_extractor = claim_extractor or ClaimExtractor()
        self.nli_encoder = nli_encoder or NLICrossEncoder()

    def verify(
        self,
        user_caption: Optional[str],
        matches: List[SimilarityMatch],
        original_context: OriginalContextReport,
    ) -> ContextConsistencyResult:
        caption = (user_caption or "").strip()
        evidence_points: List[str] = []

        if not matches:
            return ContextConsistencyResult(
                caption_image_consistency="unknown",
                location_consistency="unknown",
                event_consistency="unknown",
                date_consistency="unknown",
                historical_reuse_detected=False,
                final_assessment="Inconclusive",
                confidence=0.25,
                explanation=(
                    "No exact, near-duplicate, or visually similar matches were found in the indexed collection "
                    "or configured external providers, so original context cannot be established."
                ),
                evidence_points=["No prior appearances discovered to cross-check context."],
            )

        strong_matches = [m for m in matches if m.match_type in {"exact_match", "near_duplicate"}]
        primary = strong_matches[0] if strong_matches else matches[0]

        if not strong_matches:
            return ContextConsistencyResult(
                caption_image_consistency="unknown",
                location_consistency="unknown",
                event_consistency="unknown",
                date_consistency="unknown",
                historical_reuse_detected=False,
                final_assessment="Inconclusive",
                confidence=0.35,
                explanation=(
                    "Only visually similar images were found rather than an exact or near-duplicate match. "
                    "Visual similarity alone is insufficient to verify or refute the image's specific event, location, or date."
                ),
                evidence_points=[
                    f"Closest visually similar image: '{primary.article_title}' ({primary.source_website}, {round(primary.similarity_score * 100, 1)}% similarity)."
                ],
            )

        if not caption:
            date_note = (
                f"published on {primary.publication_date}"
                if primary.publication_date
                else (f"first discovered on {primary.discovery_date}" if primary.discovery_date else "with no verified publication date")
            )
            return ContextConsistencyResult(
                caption_image_consistency="unknown",
                location_consistency="unknown",
                event_consistency="unknown",
                date_consistency="unknown",
                historical_reuse_detected=False,
                final_assessment="Inconclusive",
                confidence=0.50,
                explanation=(
                    f"Matched an existing image ({primary.match_type.replace('_', ' ')}) from {primary.source_website} "
                    f"({date_note}), but no caption or claim was provided to verify contextual consistency."
                ),
                evidence_points=[
                    f"Matched source: {primary.article_title} ({primary.source_website}).",
                    f"Original caption: {primary.caption}" if primary.caption else "No original caption available.",
                ],
            )

        # Compare user caption against retrieved reference context
        ref_text = " ".join(
            part for part in [primary.article_title, primary.caption, primary.context_summary, primary.location or ""] if part
        )
        nli_res = self.nli_encoder.verify_pair(caption, ref_text)
        claims = self.claim_extractor.extract_claims(caption)
        if claims:
            evidence_points.append(f"Analyzed claim: \"{claims[0].text}\"")

        # 1. Location consistency
        user_locs = set(_extract_locations(caption))
        ref_locs = set(_extract_locations(ref_text))
        if user_locs and ref_locs:
            if user_locs.intersection(ref_locs):
                location_consistency = "consistent"
                evidence_points.append(f"Location matches retrieved context ({', '.join(sorted(user_locs & ref_locs))}).")
            else:
                location_consistency = "inconsistent"
                evidence_points.append(
                    f"Location mismatch: caption references {', '.join(sorted(user_locs))}, "
                    f"whereas matched source documents {', '.join(sorted(ref_locs))}."
                )
        else:
            location_consistency = "unknown"

        # 2. Event consistency
        user_events = set(_extract_event_types(caption))
        ref_events = set(_extract_event_types(ref_text))
        if primary.event_type:
            ref_events.add(primary.event_type)
        if user_events and ref_events:
            if user_events.intersection(ref_events):
                event_consistency = "consistent"
                evidence_points.append(f"Event type aligns ({', '.join(sorted(user_events & ref_events))}).")
            else:
                event_consistency = "inconsistent"
                evidence_points.append(
                    f"Event mismatch: caption describes {', '.join(sorted(user_events))}, "
                    f"while matched source depicts {', '.join(sorted(ref_events))}."
                )
        else:
            event_consistency = "unknown"

        # 3. Date & historical reuse consistency
        ref_date_str = primary.publication_date or primary.discovery_date
        ref_year: Optional[int] = None
        if ref_date_str:
            ym = YEAR_RE.search(ref_date_str)
            if ym:
                ref_year = int(ym.group(1))

        user_years = [int(y) for y in YEAR_RE.findall(caption)]
        has_recency = _has_recency_claim(caption)
        current_year = dt.datetime.now(dt.timezone.utc).year
        historical_reuse_detected = False

        if ref_year is None:
            date_consistency = "unknown"
            evidence_points.append("Matched source has no verified publication or discovery date; temporal consistency cannot be confirmed.")
        else:
            age_years = current_year - ref_year
            if user_years:
                if ref_year in user_years:
                    date_consistency = "consistent"
                    evidence_points.append(f"Caption year ({ref_year}) matches the image's documented date ({ref_date_str}).")
                else:
                    date_consistency = "inconsistent"
                    if max(user_years) > ref_year:
                        historical_reuse_detected = True
                    evidence_points.append(
                        f"Date mismatch: caption references {', '.join(map(str, user_years))}, "
                        f"but image appeared on {ref_date_str}."
                    )
            elif has_recency and age_years >= 1:
                date_consistency = "inconsistent"
                historical_reuse_detected = True
                evidence_points.append(
                    f"Temporal mismatch: caption uses recency phrasing (e.g. 'today'/'breaking'), "
                    f"but this exact/near-duplicate image was published on {ref_date_str}."
                )
            else:
                # Old image without recency claim or contradicting year -> do NOT mark inconsistent just for being old
                date_consistency = "consistent" if age_years == 0 else "unknown"
                if age_years >= 1:
                    evidence_points.append(
                        f"Image originates from {ref_date_str}, with no recency claim in the caption to contradict its age."
                    )

        # 4. Caption-image / NLI overall consistency
        if location_consistency == "inconsistent" or event_consistency == "inconsistent" or date_consistency == "inconsistent":
            caption_image_consistency = "inconsistent"
        elif nli_res.stance == "CONTRADICTION":
            caption_image_consistency = "inconsistent"
            evidence_points.append("NLI cross-encoder detected contradiction between caption and retrieved article context.")
        elif location_consistency == "consistent" or event_consistency == "consistent" or nli_res.stance == "ENTAILMENT":
            caption_image_consistency = "consistent"
        else:
            # Check lexical overlap with retrieved caption
            cap_words = set(re.findall(r"[a-z]{3,}", caption.lower()))
            ref_words = set(re.findall(r"[a-z]{3,}", ref_text.lower()))
            overlap = len(cap_words & ref_words) / max(len(cap_words), 1)
            caption_image_consistency = "consistent" if overlap >= 0.25 else "unknown"

        # 5. Final Assessment
        if historical_reuse_detected:
            final_assessment = "Historical Image Reuse Detected"
            confidence = 0.88 if location_consistency == "inconsistent" else 0.82
            explanation = (
                f"This image matches an earlier documented appearance on {primary.source_website} "
                f"({ref_date_str}), while the submitted caption frames it as a newer or different event."
            )
        elif location_consistency == "inconsistent" or event_consistency == "inconsistent" or caption_image_consistency == "inconsistent":
            final_assessment = "Potentially Misleading Context"
            confidence = 0.84
            explanation = (
                f"The submitted caption conflicts with the documented context of the matched image "
                f"on {primary.source_website} ('{primary.article_title}')."
            )
        elif caption_image_consistency == "consistent" and (
            location_consistency == "consistent" or date_consistency == "consistent" or event_consistency == "consistent"
        ):
            final_assessment = "Contextually Consistent"
            confidence = 0.85
            explanation = (
                f"The submitted caption aligns with the retrieved provenance on {primary.source_website} "
                f"('{primary.article_title}')."
            )
        else:
            final_assessment = "Inconclusive"
            confidence = 0.45
            explanation = (
                "An image match was found, but available metadata (such as missing dates or location details) "
                "is insufficient to conclusively confirm or refute the submitted caption."
            )

        return ContextConsistencyResult(
            caption_image_consistency=caption_image_consistency,
            location_consistency=location_consistency,
            event_consistency=event_consistency,
            date_consistency=date_consistency,
            historical_reuse_detected=historical_reuse_detected,
            final_assessment=final_assessment,
            confidence=round(confidence, 4),
            explanation=explanation,
            evidence_points=evidence_points,
        )
