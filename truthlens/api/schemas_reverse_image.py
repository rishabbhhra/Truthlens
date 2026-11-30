from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class ImageOverviewResponse(BaseModel):
    preview_base64: str
    width: int
    height: int
    file_format: str
    mime_type: str
    file_size_bytes: int
    sha256: str
    phash: str
    dhash: str
    exif_metadata: Dict[str, Any] = Field(default_factory=dict)


class SimilarImageMatchResponse(BaseModel):
    image_id: str
    match_type: str
    similarity_score: float
    cosine_similarity: float
    phash_similarity: float
    hamming_distance: int
    preview_base64: Optional[str] = None
    source_website: str
    original_image_url: Optional[str] = None
    article_url: Optional[str] = None
    article_title: str
    publication_date: Optional[str] = None
    discovery_date: Optional[str] = None
    caption: str
    context_summary: str
    location: Optional[str] = None
    event_type: Optional[str] = None
    source_provider: str


class OtherAppearanceResponse(BaseModel):
    image_id: str
    source_website: str
    article_url: Optional[str] = None
    article_title: str
    publication_date: Optional[str] = None
    discovery_date: Optional[str] = None
    match_type: str
    similarity_score: float


class OriginalContextResponse(BaseModel):
    earliest_appearance_found: bool
    earliest_match_id: Optional[str] = None
    earliest_source_website: Optional[str] = None
    earliest_article_url: Optional[str] = None
    earliest_article_title: Optional[str] = None
    earliest_publication_date: Optional[str] = None
    earliest_discovery_date: Optional[str] = None
    associated_caption: Optional[str] = None
    original_article_context: Optional[str] = None
    evidence_note: str
    other_appearances: List[OtherAppearanceResponse] = Field(default_factory=list)


class ContextConsistencyResponse(BaseModel):
    caption_image_consistency: str
    location_consistency: str
    event_consistency: str
    date_consistency: str
    historical_reuse_detected: bool


class FinalAssessmentResponse(BaseModel):
    outcome: str
    confidence: float
    explanation: str
    evidence_points: List[str] = Field(default_factory=list)


class ProviderStatusResponse(BaseModel):
    provider: str
    configured: bool
    status: str
    matches_found: int = 0
    message: Optional[str] = None


class ReverseImageReportResponse(BaseModel):
    investigation_id: str
    created_at: str
    user_caption: Optional[str] = None
    image_overview: ImageOverviewResponse
    similar_matches: List[SimilarImageMatchResponse] = Field(default_factory=list)
    original_context: OriginalContextResponse
    context_consistency: ContextConsistencyResponse
    final_assessment: FinalAssessmentResponse
    provider_statuses: List[ProviderStatusResponse] = Field(default_factory=list)


class ReverseImageInvestigationSummary(BaseModel):
    investigation_id: str
    created_at: str
    final_assessment: str
    user_caption: Optional[str] = None
    sha256: str
