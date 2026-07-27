from app.schemas.scans import ThreatLevel
from app.services.ai.gemini_explanation import GeminiExplanationService


class ExplanationService:
    def __init__(self, gemini_service: GeminiExplanationService | None = None) -> None:
        self.gemini_service = gemini_service or GeminiExplanationService()

    def build_explanation(
        self,
        *,
        scan_type: str,
        threat_type: str,
        threat_level: ThreatLevel,
        reasons: list[str],
        recommendation: str,
    ) -> str:
        return self.gemini_service.explain(
            scan_type=scan_type,
            threat_type=threat_type,
            threat_level=threat_level,
            reasons=reasons,
            recommendation=recommendation,
        )

    def build_panel(
        self,
        *,
        scan_type: str,
        threat_type: str,
        threat_level: ThreatLevel,
        reasons: list[str],
        recommendation: str,
    ) -> dict[str, str]:
        return self.gemini_service.build_panel(
            scan_type=scan_type,
            threat_type=threat_type,
            threat_level=threat_level,
            reasons=reasons,
            recommendation=recommendation,
        )
