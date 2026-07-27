from app.schemas.scans import EvidenceItem
from app.services.ai.types import AIServiceResult, RiskAssessment
from app.utils.risk import clamp_score, classify_risk, confidence_from_score


class RiskScoringEngine:
    """Combine model or mock predictions with deterministic evidence."""

    def assess(
        self,
        *,
        base_score: int,
        indicators: list[EvidenceItem],
        ai_prediction: AIServiceResult,
        safe_reason: str,
    ) -> RiskAssessment:
        evidence_score = clamp_score(base_score)
        model_score = clamp_score(ai_prediction.risk_score)

        if ai_prediction.source == "model":
            combined_score = self._combine_model_score(evidence_score, model_score, indicators)
        else:
            combined_score = max(evidence_score, model_score)

        risk_score = clamp_score(combined_score)
        threat_level = classify_risk(risk_score)
        evidence_confidence = confidence_from_score(risk_score, len(indicators))
        confidence = round(
            max(evidence_confidence, ai_prediction.confidence if ai_prediction.source == "model" else 0.0),
            2,
        )

        indicator_reasons = [indicator.detail for indicator in indicators]
        reasons = self._merge_reasons(ai_prediction.reason, indicator_reasons, safe_reason)

        return RiskAssessment(
            risk_score=risk_score,
            threat_level=threat_level,
            confidence=confidence,
            reason=reasons[0],
            reasons=reasons,
            metadata={
                "risk_engine": "weighted_model_evidence_v1",
                "evidence_score": evidence_score,
                "model_score": model_score,
                "model_source": ai_prediction.source,
                "model_name": ai_prediction.model_name,
                "model_metadata": ai_prediction.metadata,
            },
        )

    @staticmethod
    def _combine_model_score(
        evidence_score: int,
        model_score: int,
        indicators: list[EvidenceItem],
    ) -> int:
        weighted = evidence_score * 0.45 + model_score * 0.55

        if evidence_score >= 70:
            weighted = max(weighted, evidence_score - 6)
        if model_score >= 70:
            weighted = max(weighted, model_score - 8)
        if indicators and model_score < 35:
            weighted = max(weighted, evidence_score)

        return clamp_score(weighted)

    @staticmethod
    def _merge_reasons(model_reason: str, indicator_reasons: list[str], safe_reason: str) -> list[str]:
        candidates = []
        if model_reason:
            candidates.append(model_reason)
        candidates.extend(indicator_reasons)
        if not candidates:
            candidates.append(safe_reason)

        unique = []
        seen = set()
        for reason in candidates:
            cleaned = reason.strip()
            key = cleaned.lower()
            if cleaned and key not in seen:
                unique.append(cleaned)
                seen.add(key)
        return unique or [safe_reason]
