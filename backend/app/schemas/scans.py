from datetime import datetime, timezone
from enum import Enum
from typing import Any, Literal
from urllib.parse import urlparse

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ScanType(str, Enum):
    url = "url"
    email = "email"
    image = "image"


class ThreatLevel(str, Enum):
    low = "Low"
    medium = "Medium"
    high = "High"
    critical = "Critical"


class EvidenceItem(BaseModel):
    code: str = Field(..., min_length=2, max_length=64)
    label: str = Field(..., min_length=3, max_length=120)
    detail: str = Field(..., min_length=3, max_length=500)
    severity: Literal["info", "low", "medium", "high", "critical"]
    weight: int = Field(..., ge=0, le=100)


class URLScanRequest(BaseModel):
    url: str = Field(..., min_length=8, max_length=2048)

    @field_validator("url")
    @classmethod
    def validate_url(cls, value: str) -> str:
        parsed = urlparse(value.strip())
        if parsed.scheme not in {"http", "https"}:
            raise ValueError("URL must include http:// or https://")
        if not parsed.netloc:
            raise ValueError("URL must include a valid host")
        return value.strip()


class EmailScanRequest(BaseModel):
    subject: str | None = Field(default=None, max_length=240)
    sender: str | None = Field(default=None, max_length=254)
    content: str = Field(..., min_length=20, max_length=50000)
    attachments: list[str] = Field(default_factory=list, max_length=20)

    @field_validator("attachments")
    @classmethod
    def validate_attachments(cls, value: list[str]) -> list[str]:
        cleaned = []
        for attachment in value:
            name = attachment.strip()
            if not name or len(name) > 180:
                raise ValueError("Attachment names must be between 1 and 180 characters")
            cleaned.append(name)
        return cleaned


class HighlightedPhrase(BaseModel):
    phrase: str
    category: str
    severity: Literal["low", "medium", "high", "critical"]


class ExplainableAIOutput(BaseModel):
    summary: str
    reason: str
    threat_explanation: str
    recommendation: str
    markdown: str
    provider: str = "fallback"


class BaseScanResponse(BaseModel):
    model_config = ConfigDict(use_enum_values=True)

    scan_id: str
    scan_type: ScanType
    risk_score: int = Field(..., ge=0, le=100)
    threat_level: ThreatLevel
    threat_type: str
    confidence: float = Field(..., ge=0, le=1)
    reasons: list[str]
    indicators: list[EvidenceItem]
    recommendation: str
    explanation: str
    explainable_ai: ExplainableAIOutput | None = None
    ai_output: dict[str, Any] = Field(default_factory=dict)
    metadata: dict[str, Any] = Field(default_factory=dict)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class URLScanResponse(BaseScanResponse):
    scan_type: ScanType = ScanType.url
    scanned_url: str
    normalized_host: str
    category: Literal[
        "Safe",
        "Phishing",
        "Malware",
        "Scam",
        "Piracy",
        "Adult",
        "Gambling",
        "Fake Investment",
        "Suspicious",
        "Unknown",
    ] = "Unknown"
    risk_level: ThreatLevel
    safe_to_visit: bool


class EmailScanResponse(BaseScanResponse):
    scan_type: ScanType = ScanType.email
    sender: str | None = None
    subject: str | None = None
    extracted_urls: list[str] = Field(default_factory=list)
    highlighted_phrases: list[HighlightedPhrase] = Field(default_factory=list)


class ImageScanResponse(BaseScanResponse):
    scan_type: ScanType = ScanType.image
    file_name: str
    content_type: str
    image_width: int | None = None
    image_height: int | None = None
    extracted_text: str = ""
    ocr_status: Literal["completed", "fallback", "unavailable"]
    fraud_probability: float = Field(..., ge=0, le=1)
