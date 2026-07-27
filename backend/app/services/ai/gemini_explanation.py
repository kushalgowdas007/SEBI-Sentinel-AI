from app.config import get_settings
from app.schemas.scans import ThreatLevel


class GeminiExplanationService:
    def __init__(self, *, model_name: str | None = None) -> None:
        settings = get_settings()
        self.api_key = settings.gemini_api_key
        self.model_name = model_name or settings.gemini_model
        self._model = None
        self._unavailable_reason: str | None = None

    def explain(
        self,
        *,
        scan_type: str,
        threat_type: str,
        threat_level: ThreatLevel,
        reasons: list[str],
        recommendation: str,
    ) -> str:
        fallback = self._fallback_explanation(
            scan_type=scan_type,
            threat_type=threat_type,
            threat_level=threat_level,
            reasons=reasons,
            recommendation=recommendation,
        )

        if not self.api_key:
            self._unavailable_reason = "GEMINI_API_KEY is not configured"
            return fallback

        model = self._get_model()
        if model is None:
            return fallback

        prompt = self._build_prompt(
            scan_type=scan_type,
            threat_type=threat_type,
            threat_level=threat_level,
            reasons=reasons,
            recommendation=recommendation,
        )

        try:
            response = model.generate_content(prompt)
            text = getattr(response, "text", "").strip()
        except Exception as exc:
            self._unavailable_reason = f"Gemini generation failed: {exc}"
            return fallback

        return text or fallback

    def _get_model(self):
        if self._model is not None:
            return self._model
        if self._unavailable_reason:
            return None

        try:
            import google.generativeai as genai

            genai.configure(api_key=self.api_key)
            self._model = genai.GenerativeModel(self.model_name)
        except Exception as exc:
            self._unavailable_reason = f"Gemini client unavailable: {exc}"
            return None

        return self._model

    @staticmethod
    def _build_prompt(
        *,
        scan_type: str,
        threat_type: str,
        threat_level: ThreatLevel,
        reasons: list[str],
        recommendation: str,
    ) -> str:
        joined_reasons = "\n".join(f"- {reason}" for reason in reasons[:6])
        return (
            "You are an investor protection analyst for SEBI Sentinel AI. "
            "Write a concise, plain-English explanation in two short sentences. "
            "Avoid unsupported claims and do not mention internal model names.\n\n"
            f"Scan type: {scan_type}\n"
            f"Threat: {threat_type}\n"
            f"Risk level: {threat_level.value}\n"
            f"Evidence:\n{joined_reasons}\n"
            f"Recommendation: {recommendation}"
        )

    @staticmethod
    def _fallback_explanation(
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
