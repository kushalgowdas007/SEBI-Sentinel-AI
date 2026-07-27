import hashlib
from io import BytesIO
from pathlib import Path

from PIL import Image, UnidentifiedImageError

from app.services.ai.types import OCRExtractionResult


class OCRExtractionService:
    def __init__(self, *, languages: list[str] | None = None, gpu: bool = False) -> None:
        self.languages = languages or ["en"]
        self.gpu = gpu
        self._reader = None
        self._load_error: str | None = None

    def extract(self, *, file_name: str, content: bytes) -> OCRExtractionResult:
        reader = self._get_reader()
        if reader is not None:
            result = self._extract_with_easyocr(reader, content)
            if result is not None:
                return result

        return self._mock_extract(file_name=file_name, content=content)

    def from_provided_text(self, text: str) -> OCRExtractionResult:
        cleaned = text.strip()
        return OCRExtractionResult(
            text=cleaned,
            confidence=1.0 if cleaned else 0.0,
            status="completed" if cleaned else "unavailable",
            source="provided",
            engine="provided-text",
            reason="OCR text was supplied with the upload.",
            metadata={"character_count": len(cleaned)},
        )

    def _get_reader(self):
        if self._reader is not None:
            return self._reader
        if self._load_error:
            return None

        try:
            import easyocr

            self._reader = easyocr.Reader(self.languages, gpu=self.gpu, verbose=False)
        except Exception as exc:
            self._load_error = f"EasyOCR unavailable: {exc}"
            return None

        return self._reader

    def _extract_with_easyocr(self, reader, content: bytes) -> OCRExtractionResult | None:
        try:
            import numpy as np

            with Image.open(BytesIO(content)) as image:
                image_array = np.array(image.convert("RGB"))
            detections = reader.readtext(image_array, detail=1, paragraph=False)
        except (UnidentifiedImageError, OSError):
            return OCRExtractionResult(
                text="",
                confidence=0.0,
                status="unavailable",
                source="fallback",
                engine="easyocr",
                reason="Uploaded image could not be decoded for OCR.",
                metadata={"fallback_reason": "unreadable_image"},
            )
        except Exception as exc:
            self._load_error = f"EasyOCR extraction failed: {exc}"
            return None

        parts: list[str] = []
        confidences: list[float] = []
        for detection in detections:
            if len(detection) < 3:
                continue
            text = str(detection[1]).strip()
            if text:
                parts.append(text)
                try:
                    confidences.append(float(detection[2]))
                except (TypeError, ValueError):
                    pass

        extracted = " ".join(parts).strip()
        confidence = round(sum(confidences) / len(confidences), 2) if confidences else 0.0
        return OCRExtractionResult(
            text=extracted,
            confidence=confidence,
            status="completed" if extracted else "unavailable",
            source="model",
            engine="easyocr",
            reason="EasyOCR extracted text from the uploaded image." if extracted else "EasyOCR found no readable text.",
            metadata={
                "detection_count": len(parts),
                "languages": self.languages,
            },
        )

    def _mock_extract(self, *, file_name: str, content: bytes) -> OCRExtractionResult:
        stem = Path(file_name).stem.replace("_", " ").replace("-", " ").strip()
        lower_stem = stem.lower()
        suspicious_terms = ["profit", "kyc", "otp", "sbi", "sebi", "demat", "telegram", "whatsapp", "investment"]

        if any(term in lower_stem for term in suspicious_terms):
            text = f"{stem} guaranteed return verify KYC join WhatsApp group"
            status = "fallback"
            reason = "EasyOCR is unavailable, so fallback OCR text was inferred from the suspicious file name."
            confidence = 0.58
        else:
            text = ""
            status = "fallback"
            reason = "EasyOCR is unavailable and no readable text could be inferred safely."
            confidence = 0.35

        return OCRExtractionResult(
            text=text,
            confidence=confidence,
            status=status,
            source="mock",
            engine="mock-ocr-v1",
            reason=reason,
            metadata={
                "fallback_reason": self._load_error,
                "content_hash_prefix": hashlib.sha256(content).hexdigest()[:12] if content else "",
            },
        )
