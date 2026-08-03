from uuid import uuid4

from app.schemas.scans import EmailScanRequest, EmailScanResponse, EvidenceItem, HighlightedPhrase
from app.services.ai import EmailPhishingDetectionService, RiskScoringEngine, build_ai_output
from app.services.explanation_service import ExplanationService
from app.services.url_scanner import SHORTENER_DOMAINS
from app.utils.text import extract_urls, find_phrases, host_from_url


SIGNAL_GROUPS = {
    "Urgency": {
        "severity": "medium",
        "weight": 14,
        "phrases": [
            "urgent",
            "immediately",
            "within 24 hours",
            "account will be blocked",
            "last warning",
            "act now",
            "limited time",
        ],
    },
    "Fake investment promise": {
        "severity": "high",
        "weight": 22,
        "phrases": [
            "guaranteed return",
            "double your money",
            "risk-free profit",
            "assured profit",
            "multibagger",
            "insider tip",
            "ipo allotment guaranteed",
            "monthly return",
        ],
    },
    "Credential stealing": {
        "severity": "high",
        "weight": 22,
        "phrases": [
            "verify your account",
            "login password",
            "update kyc",
            "confirm your details",
            "card number",
            "cvv",
            "netbanking",
            "internet banking",
        ],
    },
    "OTP request": {
        "severity": "critical",
        "weight": 26,
        "phrases": ["share otp", "send otp", "one time password", "otp to verify", "otp for kyc"],
    },
    "Bank impersonation": {
        "severity": "high",
        "weight": 18,
        "phrases": ["sbi", "state bank of india", "sebi", "nsdl", "cdsl", "demat account"],
    },
}

TRUSTED_DOMAINS = {"sbi.co.in", "onlinesbi.sbi", "sebi.gov.in", "investor.sebi.gov.in"}


class EmailScannerService:
    def __init__(
        self,
        explanation_service: ExplanationService | None = None,
        phishing_service: EmailPhishingDetectionService | None = None,
        risk_engine: RiskScoringEngine | None = None,
    ) -> None:
        self.explanation_service = explanation_service or ExplanationService()
        self.phishing_service = phishing_service or EmailPhishingDetectionService()
        self.risk_engine = risk_engine or RiskScoringEngine()

    def scan(self, payload: EmailScanRequest) -> EmailScanResponse:
        full_text = " ".join(part for part in [payload.subject or "", payload.content] if part)
        indicators: list[EvidenceItem] = []
        highlighted: list[HighlightedPhrase] = []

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

        for category, definition in SIGNAL_GROUPS.items():
            matches = find_phrases(full_text, definition["phrases"])
            if not matches:
                continue
            weight = min(34, definition["weight"] + max(0, len(matches) - 1) * 3)
            add(
                category.lower().replace(" ", "_"),
                category,
                f"Detected {category.lower()} language: {', '.join(matches[:5])}.",
                definition["severity"],
                weight,
            )
            highlighted.extend(
                HighlightedPhrase(
                    phrase=match,
                    category=category,
                    severity=definition["severity"],
                )
                for match in matches
            )

        urls = extract_urls(full_text)
        if urls:
            add(
                "embedded_links",
                "Suspicious links",
                f"The email contains {len(urls)} link(s), which may redirect users outside official channels.",
                "medium",
                12,
            )
            for url in urls[:5]:
                host = host_from_url(url)
                if host in SHORTENER_DOMAINS:
                    add(
                        "shortened_email_link",
                        "Shortened link in email",
                        f"The link {host} hides the final destination.",
                        "high",
                        16,
                    )
                if url.startswith("http://"):
                    add(
                        "insecure_email_link",
                        "Insecure email link",
                        f"The link {host} uses HTTP instead of HTTPS.",
                        "medium",
                        10,
                    )
                if any(brand in host for brand in {"sbi", "sebi"}) and host not in TRUSTED_DOMAINS:
                    add(
                        "brand_domain_mismatch",
                        "Brand domain mismatch",
                        f"The link references a trusted brand but uses the untrusted host {host}.",
                        "high",
                        18,
                    )

        if payload.attachments:
            risky = [
                name
                for name in payload.attachments
                if name.lower().endswith((".exe", ".scr", ".bat", ".js", ".vbs", ".zip", ".rar"))
            ]
            add(
                "attachments_present",
                "Attachments present",
                "The email includes attachments that should be scanned before opening.",
                "medium" if risky else "low",
                14 if risky else 6,
            )

        if payload.sender:
            sender_domain = payload.sender.split("@")[-1].lower() if "@" in payload.sender else ""
            if any(brand in payload.sender.lower() for brand in {"sbi", "sebi"}) and sender_domain not in TRUSTED_DOMAINS:
                add(
                    "sender_impersonation",
                    "Sender impersonation",
                    f"The sender appears brand-related but does not use a trusted domain: {sender_domain or payload.sender}.",
                    "high",
                    18,
                )

        safe_reason = "The email does not contain common phishing language, risky links, or suspicious attachments."
        ai_prediction = self.phishing_service.predict(
            subject=payload.subject,
            sender=payload.sender,
            content=payload.content,
            attachments=payload.attachments,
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
        if not indicators and score >= 51:
            threat_type = ai_prediction.threat
        recommendation = self._recommend(threat_level)
        confidence = assessment.confidence

        explainable_ai = self.explanation_service.build_panel(
            scan_type="email",
            threat_type=threat_type,
            threat_level=threat_level,
            reasons=reasons,
            recommendation=recommendation,
        )
        explanation = explainable_ai["markdown"]

        return EmailScanResponse(
            scan_id=str(uuid4()),
            sender=payload.sender,
            subject=payload.subject,
            extracted_urls=urls,
            highlighted_phrases=highlighted,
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
                "character_count": len(payload.content),
                "attachment_count": len(payload.attachments),
                "url_count": len(urls),
                "ai_prediction": ai_prediction.to_output(),
                "risk_assessment": assessment.metadata,
            },
        )

    @staticmethod
    def _threat_type(indicators: list[EvidenceItem]) -> str:
        codes = {indicator.code for indicator in indicators}
        if {"otp_request", "bank_impersonation"} & codes and "credential_stealing" in codes:
            return "Bank credential phishing"
        if "fake_investment_promise" in codes:
            return "Investment scam email"
        if "embedded_links" in codes or "brand_domain_mismatch" in codes:
            return "Phishing email"
        if indicators:
            return "Suspicious email"
        return "No email threat detected"

    @staticmethod
    def _recommend(threat_level) -> str:
        if threat_level.value in {"Critical", "High"}:
            return "Do not click links, open attachments, or share OTP. Report this message to the security team."
        if threat_level.value == "Medium":
            return "Verify the sender and destination links through official SBI or SEBI websites before acting."
        return "No immediate threat detected. Continue monitoring for unusual requests."
