import hashlib
import pickle
from pathlib import Path

from app.schemas.scans import EvidenceItem
from app.services.ai.types import AIServiceResult
from app.utils.risk import clamp_score, confidence_from_score
from app.utils.text import extract_urls


class EmailPhishingDetectionService:
    def __init__(self, model_path: Path | None = None) -> None:
        self.model_path = model_path or self._default_model_path()
        self._model = None
        self._load_error: str | None = None

    def predict(
        self,
        *,
        subject: str | None,
        sender: str | None,
        content: str,
        attachments: list[str] | None = None,
        indicators: list[EvidenceItem] | None = None,
    ) -> AIServiceResult:
        text = self._compose_text(subject=subject, sender=sender, content=content, attachments=attachments or [])
        model = self._load_model()
        if model is not None:
            prediction = self._predict_with_model(model, text)
            if prediction is not None:
                return prediction

        return self._mock_prediction(
            text=text,
            sender=sender,
            attachments=attachments or [],
            indicators=indicators or [],
        )

    def _load_model(self):
        if self._model is not None:
            return self._model
        if self._load_error:
            return None

        try:
            if not self.model_path.exists() or self.model_path.stat().st_size == 0:
                self._load_error = "Email phishing model artifact is missing or empty"
                return None
            with self.model_path.open("rb") as model_file:
                self._model = pickle.load(model_file)
        except Exception as exc:
            self._load_error = f"Email phishing model failed to load: {exc}"
            return None

        return self._model

    def _predict_with_model(self, model, text: str) -> AIServiceResult | None:
        try:
            probability = self._model_probability(model, text)
            score = clamp_score(probability * 100)
            confidence = round(max(probability, 1 - probability), 2)
            is_threat = probability >= 0.5
            threat = "Phishing email" if is_threat else "No email phishing detected"
            reason = (
                "The trained email model classified this message as phishing."
                if is_threat
                else "The trained email model did not find strong phishing similarity."
            )
            return AIServiceResult(
                threat=threat,
                confidence=confidence,
                risk_score=score,
                reason=reason,
                recommendation=self._recommend(score),
                source="model",
                model_name=self.model_path.name,
                metadata={"model_path": str(self.model_path)},
            )
        except Exception as exc:
            self._load_error = f"Email phishing model prediction failed: {exc}"
            return None

    @staticmethod
    def _model_probability(model, text: str) -> float:
        try:
            probabilities = model.predict_proba([text])[0]
            classes = list(getattr(model, "classes_", range(len(probabilities))))
            malicious_labels = {"1", "true", "phishing", "malicious", "scam", "fraud", "spam"}
            for index, label in enumerate(classes):
                if str(label).lower() in malicious_labels:
                    return float(probabilities[index])
            return float(max(probabilities))
        except AttributeError:
            prediction = model.predict([text])[0]
            return 0.9 if str(prediction).lower() in {"1", "true", "phishing", "malicious", "spam"} else 0.16

    def _mock_prediction(
        self,
        *,
        text: str,
        sender: str | None,
        attachments: list[str],
        indicators: list[EvidenceItem],
    ) -> AIServiceResult:
        base_score = sum(indicator.weight for indicator in indicators)
        if not indicators:
            base_score = self._text_feature_score(text, sender=sender, attachments=attachments)

        score = clamp_score(base_score + self._stable_jitter(text, spread=6))
        confidence = confidence_from_score(score, len(indicators))
        threat = "Mock-detected phishing email" if score >= 35 else "No email phishing detected"
        reason = self._mock_reason(text, indicators, score)

        return AIServiceResult(
            threat=threat,
            confidence=confidence,
            risk_score=score,
            reason=reason,
            recommendation=self._recommend(score),
            source="mock",
            model_name="mock-email-phishing-v1",
            metadata={
                "fallback_reason": self._load_error,
                "indicator_count": len(indicators),
                "url_count": len(extract_urls(text)),
                "attachment_count": len(attachments),
            },
        )

    @staticmethod
    def _compose_text(
        *,
        subject: str | None,
        sender: str | None,
        content: str,
        attachments: list[str],
    ) -> str:
        return "\n".join(
            part
            for part in [
                f"From: {sender}" if sender else "",
                f"Subject: {subject}" if subject else "",
                content,
                "Attachments: " + ", ".join(attachments) if attachments else "",
            ]
            if part
        )

    @staticmethod
    def _text_feature_score(text: str, *, sender: str | None, attachments: list[str]) -> int:
        lowered = text.lower()
        score = 8
        if any(word in lowered for word in ["urgent", "blocked", "verify", "kyc", "otp"]):
            score += 18
        if any(word in lowered for word in ["guaranteed", "profit", "double your money", "risk-free"]):
            score += 20
        if extract_urls(text):
            score += 12
        if sender and any(brand in sender.lower() for brand in ["sbi", "sebi"]):
            score += 10
        if attachments:
            score += 8
        return score

    @staticmethod
    def _stable_jitter(value: str, *, spread: int) -> int:
        digest = hashlib.sha256(value.encode("utf-8")).hexdigest()
        return int(digest[:2], 16) % (spread * 2 + 1) - spread

    @staticmethod
    def _mock_reason(text: str, indicators: list[EvidenceItem], score: int) -> str:
        if indicators:
            labels = ", ".join(indicator.label.lower() for indicator in indicators[:3])
            return f"The fallback email model matched phishing indicators such as {labels}."
        if score >= 35:
            return "The fallback email model found suspicious urgency, credential, or investment-scam language."
        return "The fallback email model found no strong phishing language in the submitted message."

    @staticmethod
    def _recommend(score: int) -> str:
        if score >= 60:
            return "Do not click links, open attachments, or share OTP; report this email."
        if score >= 35:
            return "Verify the sender and links through official channels before responding."
        return "No immediate threat detected. Continue monitoring for unusual requests."

    @staticmethod
    def _default_model_path() -> Path:
        return Path(__file__).resolve().parents[4] / "ai_models" / "nlp_scam_detection" / "model.pkl"
