from dataclasses import dataclass, field
from typing import Any, Literal

from app.schemas.scans import ThreatLevel


PredictionSource = Literal["model", "mock", "heuristic", "provided", "fallback"]


@dataclass(slots=True)
class AIServiceResult:
    threat: str
    confidence: float
    risk_score: int
    reason: str
    recommendation: str
    source: PredictionSource
    model_name: str
    metadata: dict[str, Any] = field(default_factory=dict)

    def to_output(self) -> dict[str, Any]:
        return build_ai_output(
            threat=self.threat,
            confidence=self.confidence,
            risk_score=self.risk_score,
            reason=self.reason,
            recommendation=self.recommendation,
        )


@dataclass(slots=True)
class RiskAssessment:
    risk_score: int
    threat_level: ThreatLevel
    confidence: float
    reason: str
    reasons: list[str]
    metadata: dict[str, Any] = field(default_factory=dict)


@dataclass(slots=True)
class OCRExtractionResult:
    text: str
    confidence: float
    status: Literal["completed", "fallback", "unavailable"]
    source: PredictionSource
    engine: str
    reason: str
    metadata: dict[str, Any] = field(default_factory=dict)


def build_ai_output(
    *,
    threat: str,
    confidence: float,
    risk_score: int,
    reason: str,
    recommendation: str,
) -> dict[str, Any]:
    return {
        "Threat": threat,
        "Confidence": round(max(0.0, min(1.0, confidence)), 2),
        "Risk Score": max(0, min(100, int(round(risk_score)))),
        "Reason": reason,
        "Recommendation": recommendation,
    }
