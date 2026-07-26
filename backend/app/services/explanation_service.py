from app.schemas.scans import ThreatLevel


class ExplanationService:
    def build_explanation(
        self,
        *,
        scan_type: str,
        threat_type: str,
        threat_level: ThreatLevel,
        reasons: list[str],
        recommendation: str,
    ) -> str:
        if not reasons:
            return f"No major {scan_type} fraud signals were detected. {recommendation}"

        primary_reason = reasons[0].rstrip(".")
        return (
            f"This {scan_type} was classified as {threat_level.value} risk for {threat_type}. "
            f"{primary_reason}. {recommendation}"
        )
