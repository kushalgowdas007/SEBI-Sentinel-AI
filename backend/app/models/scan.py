from dataclasses import dataclass
from datetime import datetime


@dataclass(slots=True)
class ScanRecord:
    id: str
    scan_type: str
    input_summary: str
    threat_type: str
    risk_score: int
    threat_level: str
    confidence: float
    recommendation: str
    reasons_json: str
    indicators_json: str
    explanation_text: str
    explainable_ai_json: str
    created_at: datetime
