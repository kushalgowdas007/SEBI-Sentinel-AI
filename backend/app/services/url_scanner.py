import ipaddress
from urllib.parse import urlparse
from uuid import uuid4

from app.schemas.scans import EvidenceItem, URLScanResponse
from app.services.ai import RiskScoringEngine, URLPhishingDetectionService, build_ai_output
from app.services.explanation_service import ExplanationService
from app.utils.text import host_from_url, shannon_entropy


SHORTENER_DOMAINS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "is.gd",
    "cutt.ly",
    "ow.ly",
    "rebrand.ly",
    "shorturl.at",
}

SUSPICIOUS_TLDS = {"click", "top", "xyz", "loan", "work", "live", "icu", "buzz"}
SUSPICIOUS_KEYWORDS = {
    "verify",
    "kyc",
    "otp",
    "login",
    "bonus",
    "profit",
    "claim",
    "secure",
    "update",
    "demat",
    "wallet",
    "investment",
    "blocked",
    "unlock",
}


class URLScannerService:
    def __init__(
        self,
        explanation_service: ExplanationService | None = None,
        phishing_service: URLPhishingDetectionService | None = None,
        risk_engine: RiskScoringEngine | None = None,
    ) -> None:
        self.explanation_service = explanation_service or ExplanationService()
        self.phishing_service = phishing_service or URLPhishingDetectionService()
        self.risk_engine = risk_engine or RiskScoringEngine()

    def scan(self, url: str) -> URLScanResponse:
        parsed = urlparse(url)
        host = host_from_url(url)
        path_query = f"{parsed.path} {parsed.query}".lower()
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

        if parsed.scheme == "http":
            add(
                "ssl_missing",
                "SSL missing",
                "The URL uses HTTP instead of HTTPS, allowing traffic interception.",
                "high",
                20,
            )

        if host in SHORTENER_DOMAINS:
            add(
                "short_url",
                "Shortened URL",
                "The URL uses a public shortener that can hide the real destination.",
                "high",
                22,
            )

        try:
            ipaddress.ip_address(host)
            add(
                "ip_host",
                "IP-based URL",
                "The host is an IP address rather than a recognizable domain.",
                "high",
                24,
            )
        except ValueError:
            pass

        if "xn--" in host or any(ord(character) > 127 for character in host):
            add(
                "homograph_domain",
                "Homograph domain",
                "The domain contains punycode or non-ASCII characters that may impersonate a trusted brand.",
                "critical",
                30,
            )

        primary_label = host.split(".")[0].replace("-", "")
        if len(primary_label) >= 12 and shannon_entropy(primary_label) >= 3.35:
            add(
                "high_entropy_domain",
                "High entropy domain",
                "The domain label looks randomly generated, which is common in phishing infrastructure.",
                "medium",
                16,
            )

        keyword_hits = sorted(
            keyword for keyword in SUSPICIOUS_KEYWORDS if keyword in host or keyword in path_query
        )
        if keyword_hits:
            add(
                "suspicious_keywords",
                "Suspicious keywords",
                f"The URL contains phishing-themed keywords: {', '.join(keyword_hits[:6])}.",
                "medium",
                min(28, 8 + len(keyword_hits) * 5),
            )

        tld = host.rsplit(".", 1)[-1] if "." in host else ""
        if tld in SUSPICIOUS_TLDS:
            add(
                "risky_tld",
                "Risky top-level domain",
                f"The URL uses .{tld}, a TLD frequently abused in disposable campaigns.",
                "medium",
                12,
            )

        if "@" in parsed.netloc or "%40" in path_query:
            add(
                "url_obfuscation",
                "URL obfuscation",
                "The URL contains '@' style obfuscation that can disguise the real host.",
                "high",
                18,
            )

        safe_reason = "The URL structure does not contain common phishing indicators."
        ai_prediction = self.phishing_service.predict(url, indicators)
        assessment = self.risk_engine.assess(
            base_score=sum(item.weight for item in indicators) or 6,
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
        confidence = assessment.confidence
        recommendation = self._recommend(threat_level)

        explainable_ai = self.explanation_service.build_panel(
            scan_type="URL",
            threat_type=threat_type,
            threat_level=threat_level,
            reasons=reasons,
            recommendation=recommendation,
        )
        explanation = explainable_ai["markdown"]

        return URLScanResponse(
            scan_id=str(uuid4()),
            scanned_url=url,
            normalized_host=host,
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
                "scheme": parsed.scheme,
                "path_length": len(parsed.path),
                "query_parameters_present": bool(parsed.query),
                "ai_prediction": ai_prediction.to_output(),
                "risk_assessment": assessment.metadata,
            },
        )

    @staticmethod
    def _threat_type(indicators: list[EvidenceItem]) -> str:
        codes = {indicator.code for indicator in indicators}
        if "homograph_domain" in codes:
            return "Homograph phishing URL"
        if "ip_host" in codes:
            return "IP-hosted phishing URL"
        if "short_url" in codes:
            return "Obfuscated phishing URL"
        if indicators:
            return "Suspicious investment phishing URL"
        return "No URL threat detected"

    @staticmethod
    def _recommend(threat_level) -> str:
        if threat_level.value in {"Critical", "High"}:
            return "Block this URL and do not enter investor credentials, OTP, or payment details."
        if threat_level.value == "Medium":
            return "Open only after verifying the domain through official SBI or SEBI channels."
        return "No immediate action required, but keep normal browsing safeguards enabled."
