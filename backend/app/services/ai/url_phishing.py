import hashlib
import pickle
from pathlib import Path
from urllib.parse import urlparse

from app.schemas.scans import EvidenceItem
from app.services.ai.types import AIServiceResult
from app.utils.risk import clamp_score, confidence_from_score
from app.utils.text import host_from_url, shannon_entropy


class URLPhishingDetectionService:
    def __init__(self, model_path: Path | None = None) -> None:
        self.model_path = model_path or self._default_model_path()
        self._model = None
        self._load_error: str | None = None

    def predict(self, url: str, indicators: list[EvidenceItem] | None = None) -> AIServiceResult:
        model = self._load_model()
        if model is not None:
            prediction = self._predict_with_model(model, url)
            if prediction is not None:
                return prediction

        return self._mock_prediction(url, indicators or [])

    def _load_model(self):
        if self._model is not None:
            return self._model
        if self._load_error:
            return None

        try:
            if not self.model_path.exists() or self.model_path.stat().st_size == 0:
                self._load_error = "URL phishing model artifact is missing or empty"
                return None
            with self.model_path.open("rb") as model_file:
                self._model = pickle.load(model_file)
        except Exception as exc:
            self._load_error = f"URL phishing model failed to load: {exc}"
            return None

        return self._model

    def _predict_with_model(self, model, url: str) -> AIServiceResult | None:
        try:
            probability = self._model_probability(model, url)
            score = clamp_score(probability * 100)
            confidence = round(max(probability, 1 - probability), 2)
            is_threat = probability >= 0.5
            threat = "Phishing URL" if is_threat else "No URL phishing detected"
            reason = (
                "The trained URL model classified this destination as phishing."
                if is_threat
                else "The trained URL model did not find strong phishing similarity."
            )
            recommendation = self._recommend(score)
            return AIServiceResult(
                threat=threat,
                confidence=confidence,
                risk_score=score,
                reason=reason,
                recommendation=recommendation,
                source="model",
                model_name=self.model_path.name,
                metadata={"model_path": str(self.model_path)},
            )
        except Exception as exc:
            self._load_error = f"URL phishing model prediction failed: {exc}"
            return None

    @staticmethod
    def _model_probability(model, url: str) -> float:
        try:
            probabilities = model.predict_proba([url])[0]
            classes = list(getattr(model, "classes_", range(len(probabilities))))
            malicious_labels = {"1", "true", "phishing", "malicious", "scam", "fraud", "bad"}
            for index, label in enumerate(classes):
                if str(label).lower() in malicious_labels:
                    return float(probabilities[index])
            return float(max(probabilities))
        except AttributeError:
            prediction = model.predict([url])[0]
            return 0.88 if str(prediction).lower() in {"1", "true", "phishing", "malicious"} else 0.18

    def _mock_prediction(self, url: str, indicators: list[EvidenceItem]) -> AIServiceResult:
        parsed = urlparse(url)
        host = host_from_url(url)
        base_score = sum(indicator.weight for indicator in indicators)
        if not indicators:
            base_score = self._feature_score(url)

        score = clamp_score(base_score + self._stable_jitter(url, spread=7))
        confidence = confidence_from_score(score, len(indicators))
        threat = "Mock-detected phishing URL" if score >= 35 else "No URL phishing detected"
        reason = self._mock_reason(host, parsed.path, indicators, score)

        return AIServiceResult(
            threat=threat,
            confidence=confidence,
            risk_score=score,
            reason=reason,
            recommendation=self._recommend(score),
            source="mock",
            model_name="mock-url-phishing-v1",
            metadata={
                "fallback_reason": self._load_error,
                "host": host,
                "url_length": len(url),
                "indicator_count": len(indicators),
            },
        )

    @staticmethod
    def _feature_score(url: str) -> int:
        parsed = urlparse(url)
        host = host_from_url(url)
        score = 8
        if parsed.scheme == "http":
            score += 18
        if len(url) > 120:
            score += 12
        if host.count(".") >= 3:
            score += 10
        if any(character.isdigit() for character in host):
            score += 8
        if "-" in host:
            score += 6
        if host and shannon_entropy(host.split(".")[0]) >= 3.35:
            score += 14
        return score

    @staticmethod
    def _stable_jitter(value: str, *, spread: int) -> int:
        digest = hashlib.sha256(value.encode("utf-8")).hexdigest()
        return int(digest[:2], 16) % (spread * 2 + 1) - spread

    @staticmethod
    def _mock_reason(host: str, path: str, indicators: list[EvidenceItem], score: int) -> str:
        if indicators:
            labels = ", ".join(indicator.label.lower() for indicator in indicators[:3])
            return f"The fallback URL model matched phishing indicators such as {labels}."
        if score >= 35:
            return f"The fallback URL model found suspicious structural signals in {host or path}."
        return "The fallback URL model found no strong phishing structure in the submitted URL."

    @staticmethod
    def _recommend(score: int) -> str:
        if score >= 60:
            return "Block this URL and verify the destination through an official channel."
        if score >= 35:
            return "Open only after independently confirming the domain and destination."
        return "No immediate action required, but keep normal browsing safeguards enabled."

    @staticmethod
    def _default_model_path() -> Path:
        return Path(__file__).resolve().parents[4] / "ai_models" / "phishing_detection" / "model.pkl"
