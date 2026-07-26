from datetime import date, datetime, timezone

from pydantic import BaseModel, Field

from app.schemas.reports import ReportSummary
from app.schemas.scans import ThreatLevel


class TimelinePoint(BaseModel):
    date: date
    scans: int = Field(..., ge=0)
    threats: int = Field(..., ge=0)


class CategoryCount(BaseModel):
    category: str
    count: int = Field(..., ge=0)


class DashboardResponse(BaseModel):
    total_scans: int = Field(..., ge=0)
    threats_detected: int = Field(..., ge=0)
    safe_files: int = Field(..., ge=0)
    ai_confidence: float = Field(..., ge=0, le=1)
    risk_distribution: dict[ThreatLevel, int]
    threat_categories: list[CategoryCount]
    threat_timeline: list[TimelinePoint]
    recent_scans: list[ReportSummary]
    generated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
