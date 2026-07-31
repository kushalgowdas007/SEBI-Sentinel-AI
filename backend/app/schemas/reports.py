from datetime import datetime, timezone

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.scans import ExplainableAIOutput, ScanType, ThreatLevel


class ReportSummary(BaseModel):
    model_config = ConfigDict(use_enum_values=True)

    report_id: str
    scan_type: ScanType
    input_summary: str
    threat_type: str
    risk_score: int = Field(..., ge=0, le=100)
    threat_level: ThreatLevel
    confidence: float = Field(..., ge=0, le=1)
    recommendation: str
    created_at: datetime


class IncidentReport(BaseModel):
    model_config = ConfigDict(use_enum_values=True)

    report_id: str
    scan_time: datetime
    input: str
    scan_type: ScanType
    threat_type: str
    confidence: float = Field(..., ge=0, le=1)
    risk_score: int = Field(..., ge=0, le=100)
    threat_level: ThreatLevel
    recommendation: str
    reasons: list[str]
    explanation: str = ""
    explainable_ai: ExplainableAIOutput | None = None


class ReportsResponse(BaseModel):
    items: list[IncidentReport]
    total: int
    generated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
