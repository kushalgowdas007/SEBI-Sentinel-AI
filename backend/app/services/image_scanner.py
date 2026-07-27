from pathlib import Path
from uuid import uuid4

from app.schemas.scans import EvidenceItem, HighlightedPhrase, ImageScanResponse
from app.services.ai import (
    EmailPhishingDetectionService,
    OCRExtractionService,
    RiskScoringEngine,
    build_ai_output,
)
from app.services.email_scanner import SIGNAL_GROUPS
from app.services.explanation_service import ExplanationService
from app.utils.images import image_dimensions
from app.utils.text import extract_urls, find_phrases


IMAGE_AD_PHRASES = [
    "guaranteed return",
    "double money",
    "assured profit",
    "zero risk",
    "telegram",
    "whatsapp",
    "join group",
    "free tips",
    "otp",
    "kyc",
    "demat",
    "sbi",
    "sebi",
]


class ImageScannerService:
    def __init__(
        self,
        explanation_service: ExplanationService | None = None,
        ocr_service: OCRExtractionService | None = None,
        text_phishing_service: EmailPhishingDetectionService | None = None,
        risk_engine: RiskScoringEngine | None = None,
    ) -> None:
        self.explanation_service = explanation_service or ExplanationService()
        self.ocr_service = ocr_service or OCRExtractionService()
        self.text_phishing_service = text_phishing_service or EmailPhishingDetectionService()
        self.risk_engine = risk_engine or RiskScoringEngine()

    def scan(
        self,
        *,
        file_name: str,
        content_type: str,
        content: bytes,
        ocr_text: str | None = None,
    ) -> ImageScanResponse:
        width, height = image_dimensions(content)
        ocr_result = (
            self.ocr_service.from_provided_text(ocr_text)
            if ocr_text is not None
            else self.ocr_service.extract(file_name=file_name, content=content)
        )
        extracted_text = ocr_result.text.strip()
        searchable_text = " ".join([Path(file_name).stem.replace("_", " "), extracted_text]).strip()
        indicators: list[EvidenceItem] = []

        def add(code: str, label: str, detail: str, severity: str, weight: int) -> None:
            indicators.append(
                EvidenceItem(
                    code=code,
                    label=label,
                    detail=detail,
                    severity=severity,
                    weight=weight,
                )
            )

        phrase_hits = find_phrases(searchable_text, IMAGE_AD_PHRASES)
        if phrase_hits:
            add(
                "image_fraud_language",
                "Fraud language in screenshot",
                f"Image text or file name contains investment-fraud language: {', '.join(phrase_hits[:6])}.",
                "high",
                min(32, 14 + len(phrase_hits) * 4),
            )

        urls = extract_urls(extracted_text)
        if urls:
            add(
                "phishing_url_in_image",
                "Phishing URL in image",
                f"OCR text contains {len(urls)} URL(s), which can route users to phishing pages.",
                "high",
                24,
            )

        for category, definition in SIGNAL_GROUPS.items():
            matches = find_phrases(extracted_text, definition["phrases"])
            if matches:
                add(
                    f"ocr_{category.lower().replace(' ', '_')}",
                    f"OCR {category}",
                    f"OCR detected {category.lower()} phrase(s): {', '.join(matches[:4])}.",
                    definition["severity"],
                    min(24, definition["weight"]),
                )

        if not extracted_text:
            add(
                "ocr_fallback",
                "OCR text unavailable",
                ocr_result.reason,
                "info",
                4,
            )

        safe_reason = "The image did not reveal common fake-investment or phishing indicators."
        ai_prediction = self.text_phishing_service.predict(
            subject=file_name,
            sender=None,
            content=searchable_text or file_name,
            attachments=[],
            indicators=indicators,
        )
        assessment = self.risk_engine.assess(
            base_score=sum(item.weight for item in indicators) or 8,
            indicators=indicators,
            ai_prediction=ai_prediction,
            safe_reason=safe_reason,
        )

        score = assessment.risk_score
        threat_level = assessment.threat_level
        reasons = assessment.reasons
        threat_type = self._threat_type(indicators)
        if not indicators and score >= 35:
            threat_type = ai_prediction.threat
        recommendation = self._recommend(threat_level)
        confidence = assessment.confidence
        fraud_probability = round(score / 100, 2)

        explainable_ai = self.explanation_service.build_panel(
            scan_type="image",
            threat_type=threat_type,
            threat_level=threat_level,
            reasons=reasons,
            recommendation=recommendation,
        )
        explanation = explainable_ai["markdown"]

        return ImageScanResponse(
            scan_id=str(uuid4()),
            file_name=file_name,
            content_type=content_type,
            image_width=width,
            image_height=height,
            extracted_text=extracted_text,
            ocr_status=ocr_result.status,
            fraud_probability=fraud_probability,
            risk_score=score,
            threat_level=threat_level,
            threat_type=threat_type,
            confidence=confidence,
            reasons=reasons,
            indicators=indicators,
            recommendation=recommendation,
            explanation=explanation,
            explainable_ai=explainable_ai,
            ai_output=build_ai_output(
                threat=threat_type,
                confidence=confidence,
                risk_score=score,
                reason=assessment.reason,
                recommendation=recommendation,
            ),
            metadata={
                "file_size_bytes": len(content),
                "url_count": len(urls),
                "ocr": {
                    "engine": ocr_result.engine,
                    "source": ocr_result.source,
                    "confidence": ocr_result.confidence,
                    "reason": ocr_result.reason,
                    "details": ocr_result.metadata,
                },
                "ai_prediction": ai_prediction.to_output(),
                "risk_assessment": assessment.metadata,
                "highlighted_phrases": [
                    HighlightedPhrase(phrase=phrase, category="Image fraud", severity="high").model_dump()
                    for phrase in phrase_hits
                ],
            },
        )

    @staticmethod
    def _threat_type(indicators: list[EvidenceItem]) -> str:
        codes = {indicator.code for indicator in indicators}
        if "phishing_url_in_image" in codes:
            return "Screenshot phishing link"
        if "image_fraud_language" in codes:
            return "Fake investment advertisement"
        if any(code.startswith("ocr_") for code in codes):
            return "OCR-detected fraud signal"
        return "No image threat detected"

    @staticmethod
    def _recommend(threat_level) -> str:
        if threat_level.value in {"Critical", "High"}:
            return "Do not follow contact details or links shown in the image. Verify offers on official portals."
        if threat_level.value == "Medium":
            return "Review the source of the screenshot and validate any investment claims independently."
        return "No immediate image-based fraud action required."
