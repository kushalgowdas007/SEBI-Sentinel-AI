import json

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
        return self.build_panel(
            scan_type=scan_type,
            threat_type=threat_type,
            threat_level=threat_level,
            reasons=reasons,
            recommendation=recommendation,
        )["markdown"]

    def build_panel(
        self,
        *,
        scan_type: str,
        threat_type: str,
        threat_level: ThreatLevel,
        reasons: list[str],
        recommendation: str,
    ) -> dict[str, str]:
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

        return self._parse_panel(text, fallback)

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
            "Return only valid JSON with keys summary, reason, threat_explanation, "
            "and recommendation. Each value must be concise, professional markdown-safe text. "
            "Avoid unsupported claims and do not mention internal model names.\n\n"
            f"Scan type: {scan_type}\n"
            f"Threat: {threat_type}\n"
            f"Risk level: {threat_level.value}\n"
            f"Evidence:\n{joined_reasons}\n"
            f"Recommendation: {recommendation}"
        )

    def _parse_panel(self, text: str, fallback: dict[str, str]) -> dict[str, str]:
        if not text:
            return fallback

        cleaned = text.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.strip("`").removeprefix("json").strip()

        try:
            payload = json.loads(cleaned)
        except json.JSONDecodeError:
            panel = dict(fallback)
            panel["threat_explanation"] = text
            panel["markdown"] = self._markdown(
                summary=panel["summary"],
                reason=panel["reason"],
                threat_explanation=panel["threat_explanation"],
                recommendation=panel["recommendation"],
            )
            panel["provider"] = "gemini"
            return panel

        panel = {
            "summary": str(payload.get("summary") or fallback["summary"]).strip(),
            "reason": str(payload.get("reason") or fallback["reason"]).strip(),
            "threat_explanation": str(
                payload.get("threat_explanation") or fallback["threat_explanation"]
            ).strip(),
            "recommendation": str(payload.get("recommendation") or fallback["recommendation"]).strip(),
            "provider": "gemini",
        }
        panel["markdown"] = self._markdown(
            summary=panel["summary"],
            reason=panel["reason"],
            threat_explanation=panel["threat_explanation"],
            recommendation=panel["recommendation"],
        )
        return panel

    @classmethod
    def _fallback_explanation(
        cls,
        *,
        scan_type: str,
        threat_type: str,
        threat_level: ThreatLevel,
        reasons: list[str],
        recommendation: str,
    ) -> dict[str, str]:
        primary_reason = (
            reasons[0].rstrip(".")
            if reasons
            else f"No major {scan_type} fraud signals were detected"
        )
        summary = f"{scan_type.title()} scan completed with {threat_level.value} risk."
        threat_explanation = (
            f"The scan was classified as **{threat_type}** because the analysis found "
            f"evidence consistent with a {threat_level.value.lower()} risk pattern."
        )
        panel = {
            "summary": summary,
            "reason": primary_reason,
            "threat_explanation": threat_explanation,
            "recommendation": recommendation,
            "provider": "fallback",
        }
        panel["markdown"] = cls._markdown(
            summary=summary,
            reason=primary_reason,
            threat_explanation=threat_explanation,
            recommendation=recommendation,
        )
        return panel

    @staticmethod
    def _markdown(
        *,
        summary: str,
        reason: str,
        threat_explanation: str,
        recommendation: str,
    ) -> str:
        return (
            f"### Summary\n{summary}\n\n"
            f"### Reason\n{reason}\n\n"
            f"### Threat Explanation\n{threat_explanation}\n\n"
            f"### Recommendation\n{recommendation}"
        )
