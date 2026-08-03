import ipaddress
import re
from collections import defaultdict
from difflib import SequenceMatcher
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

SUSPICIOUS_TLDS = {
    "buzz",
    "cfd",
    "cf",
    "click",
    "gq",
    "icu",
    "live",
    "loan",
    "ml",
    "mov",
    "tk",
    "top",
    "work",
    "xyz",
    "zip",
}

TRUSTED_BRANDS = {
    "angelone": {"angelone.in"},
    "axis": {"axisbank.com"},
    "bse": {"bseindia.com"},
    "cdsl": {"cdslindia.com"},
    "groww": {"groww.in"},
    "hdfc": {"hdfcbank.com"},
    "icici": {"icicibank.com", "icicisecurities.com"},
    "kotak": {"kotak.com", "kotaksecurities.com"},
    "nse": {"nseindia.com"},
    "nsdl": {"nsdl.co.in", "eservices.nsdl.com"},
    "sbi": {"sbi.co.in", "onlinesbi.sbi"},
    "sebi": {"sebi.gov.in", "investor.sebi.gov.in"},
    "upstox": {"upstox.com"},
    "zerodha": {"zerodha.com"},
}

CYBER_CATEGORY_RULES = {
    "Phishing": {
        "keywords": {
            "account",
            "bank",
            "blocked",
            "credential",
            "kyc",
            "login",
            "otp",
            "password",
            "secure",
            "signin",
            "unlock",
            "update",
            "verify",
            "wallet",
        },
        "severity": "high",
        "weight": 18,
        "recommendation": "Do not enter credentials, OTP, payment information, or investor details on this URL.",
    },
    "Malware": {
        "keywords": {
            "apk",
            "crack",
            "download",
            "dropper",
            "exe",
            "keygen",
            "patch",
            "payload",
            "rat",
            "setup",
            "trojan",
            "update.exe",
        },
        "severity": "high",
        "weight": 20,
        "recommendation": "Do not download files from this site. Isolate and scan the endpoint if visited.",
    },
    "Scam": {
        "keywords": {
            "airdrop",
            "bitcoin",
            "bonus",
            "claim",
            "crypto",
            "free",
            "giveaway",
            "lottery",
            "nft",
            "prize",
            "reward",
            "subsidy",
            "token",
            "winner",
        },
        "severity": "medium",
        "weight": 16,
        "recommendation": "Verify the offer through official channels before sharing details or making payment.",
    },
    "Piracy": {
        "keywords": {
            "123movies",
            "downloadmovie",
            "filmy",
            "fmovies",
            "free-movie",
            "hdmovie",
            "movie",
            "movierulz",
            "pirate",
            "torrent",
            "webseries",
        },
        "severity": "medium",
        "weight": 18,
        "recommendation": "Avoid piracy sites because they commonly host malicious ads, drive-by downloads, and credential traps.",
    },
    "Adult": {
        "keywords": {
            "adult",
            "cam",
            "escort",
            "explicit",
            "nude",
            "porn",
            "sex",
            "xxx",
        },
        "severity": "medium",
        "weight": 18,
        "recommendation": "Block or restrict this URL under acceptable-use and user-safety policy.",
    },
    "Gambling": {
        "keywords": {
            "bet",
            "casino",
            "cricketbet",
            "fantasy",
            "gambling",
            "jackpot",
            "lotto",
            "poker",
            "rummy",
            "slots",
            "teenpatti",
        },
        "severity": "medium",
        "weight": 18,
        "recommendation": "Treat this as a gambling or betting destination and block it where policy requires.",
    },
    "Fake Investment": {
        "keywords": {
            "assured",
            "demat",
            "doublemoney",
            "forex",
            "guaranteed",
            "investment",
            "ipo",
            "multibagger",
            "profit",
            "riskfree",
            "stocktip",
            "telegram",
            "trading",
            "whatsapp",
        },
        "severity": "high",
        "weight": 22,
        "recommendation": "Do not invest or transfer funds. Verify registration with SEBI and official exchange portals.",
    },
    "Suspicious": {
        "keywords": {
            "free",
            "limited",
            "offer",
            "promo",
            "redirect",
            "temporary",
            "urgent",
        },
        "severity": "medium",
        "weight": 12,
        "recommendation": "Open only in an isolated browser after confirming the destination and business purpose.",
    },
}

UNTRUSTED_DOWNLOAD_EXTENSIONS = {".apk", ".bat", ".cmd", ".dll", ".exe", ".jar", ".js", ".msi", ".scr", ".vbs", ".zip"}
SAFE_TLDS = {"co.in", "com", "edu", "gov", "gov.in", "in", "net", "org"}
CATEGORY_PRIORITY = {
    "Phishing": 8,
    "Malware": 7,
    "Fake Investment": 6,
    "Scam": 5,
    "Gambling": 4,
    "Adult": 4,
    "Piracy": 3,
    "Suspicious": 2,
    "Unknown": 1,
    "Safe": 0,
}

SPECIAL_CHARACTER_PATTERN = re.compile(r"[^a-zA-Z0-9.:/?#\[\]@!$&'()*+,;=%_-]")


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
        netloc = parsed.netloc.lower()
        path_query = f"{parsed.path} {parsed.query}".lower()
        full_text = f"{host} {path_query}".lower()
        compact_text = full_text.replace("-", "").replace("_", "").replace("%20", "")
        labels = host.split(".") if host else []
        primary_label = self._primary_label(labels)
        domain = self._registered_domain(labels)
        tld = labels[-1] if len(labels) > 1 else ""
        compound_tld = ".".join(labels[-2:]) if len(labels) >= 2 else tld
        digit_count = sum(character.isdigit() for character in url)
        hyphen_count = url.count("-")
        special_count = len(SPECIAL_CHARACTER_PATTERN.findall(url))
        entropy = shannon_entropy(primary_label)
        download_extension = self._download_extension(parsed.path)
        brand_hits, trusted_brand = self._brand_signals(host, primary_label, domain)
        similar_brand = self._similar_brand(primary_label)
        indicators: list[EvidenceItem] = []
        category_scores: dict[str, int] = defaultdict(int)
        category_hits: dict[str, list[str]] = defaultdict(list)

        def add(
            code: str,
            label: str,
            detail: str,
            severity: str,
            weight: int,
            category: str = "Suspicious",
        ) -> None:
            indicators.append(
                EvidenceItem(
                    code=code,
                    label=label,
                    detail=detail,
                    severity=severity,
                    weight=weight,
                )
            )
            category_scores[category] += weight
            category_hits[category].append(label)

        if parsed.scheme == "http":
            add(
                "ssl_missing",
                "SSL missing",
                "The URL uses HTTP instead of HTTPS, allowing traffic interception.",
                "high",
                20,
                "Phishing",
            )

        if domain in SHORTENER_DOMAINS or host in SHORTENER_DOMAINS:
            add(
                "short_url",
                "Shortened URL",
                "The URL uses a public shortener that can hide the real destination.",
                "high",
                26,
                "Phishing",
            )

        try:
            ipaddress.ip_address(host)
            add(
                "ip_host",
                "IP-based URL",
                "The host is an IP address rather than a recognizable domain.",
                "high",
                24,
                "Suspicious",
            )
        except ValueError:
            pass

        if "xn--" in host or any(ord(character) > 127 for character in host):
            add(
                "homograph_domain",
                "Homograph domain",
                "The domain contains punycode or non-ASCII characters that may impersonate a trusted brand.",
                "critical",
                34,
                "Phishing",
            )

        if len(primary_label) >= 12 and entropy >= 3.35:
            add(
                "high_entropy_domain",
                "High entropy domain",
                "The domain label looks randomly generated, which is common in phishing infrastructure.",
                "medium",
                16,
                "Suspicious",
            )

        if tld in SUSPICIOUS_TLDS:
            add(
                "risky_tld",
                "Risky top-level domain",
                f"The URL uses .{tld}, a TLD frequently abused in disposable campaigns.",
                "medium",
                16,
                "Suspicious",
            )

        if "@" in netloc or "%40" in path_query:
            add(
                "url_obfuscation",
                "URL obfuscation",
                "The URL contains '@' style obfuscation that can disguise the real host.",
                "high",
                18,
                "Phishing",
            )

        if len(url) >= 100:
            add(
                "long_url",
                "Long URL",
                f"The URL is {len(url)} characters long, which can hide deceptive paths or parameters.",
                "medium",
                10 if len(url) < 140 else 16,
                "Suspicious",
            )

        if len(primary_label) >= 22:
            add(
                "long_domain",
                "Long domain label",
                f"The main domain label is unusually long ({len(primary_label)} characters).",
                "medium",
                12,
                "Suspicious",
            )

        if digit_count >= 4:
            add(
                "many_digits",
                "Digit-heavy URL",
                f"The URL contains {digit_count} digits, often used in disposable phishing hosts.",
                "medium",
                min(14, 6 + digit_count // 2),
                "Suspicious",
            )

        if hyphen_count >= 2:
            add(
                "many_hyphens",
                "Hyphenated domain or path",
                f"The URL contains {hyphen_count} hyphens, a common pattern in impersonation domains.",
                "medium",
                min(14, 6 + hyphen_count * 2),
                "Suspicious",
            )

        if special_count:
            add(
                "special_characters",
                "Unusual special characters",
                f"The URL contains {special_count} unusual special character(s).",
                "medium",
                min(10, 4 + special_count * 2),
                "Suspicious",
            )

        if brand_hits and not trusted_brand:
            add(
                "brand_impersonation",
                "Brand impersonation",
                f"The host appears to reference trusted market brand(s) outside official domains: {', '.join(brand_hits[:4])}.",
                "critical" if any(hit in {"sbi", "sebi"} for hit in brand_hits) else "high",
                34 if any(hit in {"sbi", "sebi"} for hit in brand_hits) else 28,
                "Phishing",
            )

        if similar_brand and not trusted_brand:
            add(
                "domain_similarity",
                "Lookalike domain",
                f"The domain label resembles the trusted brand '{similar_brand}' but is not an official domain.",
                "high",
                24,
                "Phishing",
            )

        if len(labels) >= 4 and not trusted_brand:
            add(
                "deep_subdomain",
                "Deep subdomain chain",
                "The host uses multiple subdomains, which can bury the real registered domain.",
                "medium",
                10,
                "Suspicious",
            )

        if download_extension:
            add(
                "suspicious_download",
                "Suspicious download",
                f"The URL path ends with {download_extension}, which can deliver executable or compressed payloads.",
                "high",
                26,
                "Malware",
            )

        for category, definition in CYBER_CATEGORY_RULES.items():
            hits = sorted(
                keyword
                for keyword in definition["keywords"]
                if keyword in full_text or keyword in compact_text
            )
            if hits:
                add(
                    f"{category.lower().replace(' ', '_')}_signals",
                    f"{category} signals",
                    f"The URL contains {category.lower()} indicator(s): {', '.join(hits[:6])}.",
                    definition["severity"],
                    min(36, definition["weight"] + max(0, len(hits) - 1) * 4),
                    category,
                )

        if trusted_brand and not any(
            indicator.code in {"ssl_missing", "homograph_domain", "url_obfuscation", "suspicious_download"}
            for indicator in indicators
        ):
            indicators = [
                indicator
                for indicator in indicators
                if indicator.code
                not in {
                    "long_url",
                    "many_hyphens",
                    "phishing_signals",
                    "suspicious_keywords",
                    "suspicious_signals",
                }
            ]
            category_scores = defaultdict(int)
            category_hits = defaultdict(list)
            for indicator in indicators:
                category = self._category_for_indicator(indicator.code)
                category_scores[category] += indicator.weight
                category_hits[category].append(indicator.label)

        safe_reason = "The URL structure and domain do not contain strong cyber threat indicators."
        ai_prediction = self.phishing_service.predict(url, indicators)
        assessment = self.risk_engine.assess(
            base_score=sum(item.weight for item in indicators) or 6,
            indicators=indicators,
            ai_prediction=ai_prediction,
            safe_reason=safe_reason,
        )

        score = assessment.risk_score
        threat_level = assessment.threat_level
        category = self._classify_category(
            score=score,
            category_scores=category_scores,
            indicators=indicators,
            trusted_brand=trusted_brand,
            tld=tld,
            compound_tld=compound_tld,
        )
        threat_type = self._threat_type(indicators, category)
        if not indicators and score >= 51:
            threat_type = ai_prediction.threat
        reasons = assessment.reasons
        confidence = assessment.confidence
        safe_to_visit = category == "Safe" and score <= 25
        recommendation = self._recommend(threat_level, category, safe_to_visit)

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
            risk_level=threat_level,
            category=category,
            safe_to_visit=safe_to_visit,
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
                "category": category,
                "risk_level": threat_level,
                "safe_to_visit": safe_to_visit,
                "scheme": parsed.scheme,
                "domain": domain,
                "tld": tld,
                "compound_tld": compound_tld,
                "domain_length": len(primary_label),
                "url_length": len(url),
                "digit_count": digit_count,
                "hyphen_count": hyphen_count,
                "special_character_count": special_count,
                "domain_entropy": round(entropy, 2),
                "brand_hits": brand_hits,
                "category_scores": dict(category_scores),
                "category_hits": dict(category_hits),
                "download_extension": download_extension,
                "path_length": len(parsed.path),
                "query_parameters_present": bool(parsed.query),
                "ai_prediction": ai_prediction.to_output(),
                "risk_assessment": assessment.metadata,
            },
        )

    @staticmethod
    def _threat_type(indicators: list[EvidenceItem], category: str) -> str:
        codes = {indicator.code for indicator in indicators}
        if category == "Safe":
            return "No URL threat detected"
        if category not in {"Phishing", "Suspicious", "Unknown"}:
            return f"{category} URL"
        if "homograph_domain" in codes:
            return "Homograph phishing URL"
        if "ip_host" in codes:
            return "IP-hosted suspicious URL"
        if "short_url" in codes:
            return "Obfuscated phishing URL"
        if "brand_impersonation" in codes or "domain_similarity" in codes:
            return "Brand impersonation phishing URL"
        if category == "Phishing":
            return "Phishing URL"
        if indicators:
            return "Suspicious URL"
        return "Unknown URL"

    @staticmethod
    def _recommend(threat_level, category: str, safe_to_visit: bool) -> str:
        if safe_to_visit:
            return "Safe to visit using normal browsing safeguards."
        category_recommendation = CYBER_CATEGORY_RULES.get(category, {}).get("recommendation")
        if category_recommendation:
            return category_recommendation
        if threat_level.value in {"Critical", "High"}:
            return "Block this URL and do not enter investor credentials, OTP, payment, or personal details."
        if threat_level.value == "Medium":
            return "Open only after verifying the destination through official SBI, SEBI, or exchange channels."
        return "No immediate action required, but verify the destination if the business context is unclear."

    @staticmethod
    def _registered_domain(labels: list[str]) -> str:
        if len(labels) < 2:
            return ".".join(labels)
        if len(labels) >= 3 and ".".join(labels[-2:]) in {"co.in", "gov.in", "com.au", "co.uk"}:
            return ".".join(labels[-3:])
        return ".".join(labels[-2:])

    @staticmethod
    def _primary_label(labels: list[str]) -> str:
        if not labels:
            return ""
        if len(labels) >= 3 and ".".join(labels[-2:]) in {"co.in", "gov.in", "com.au", "co.uk"}:
            return labels[-3].replace("-", "")
        if len(labels) >= 2:
            return labels[-2].replace("-", "")
        return labels[0].replace("-", "")

    @staticmethod
    def _brand_signals(host: str, primary_label: str, domain: str) -> tuple[list[str], bool]:
        hits = []
        trusted = False
        compact_host = host.replace("-", "").replace(".", "")
        normalized_host = URLScannerService._normalize_lookalikes(compact_host)
        normalized_label = URLScannerService._normalize_lookalikes(primary_label)
        for brand, official_domains in TRUSTED_BRANDS.items():
            if domain in official_domains or host in official_domains:
                trusted = True
            if (
                brand in compact_host
                or brand in primary_label
                or brand in normalized_host
                or brand in normalized_label
            ):
                hits.append(brand)
        return sorted(set(hits)), trusted

    @staticmethod
    def _similar_brand(primary_label: str) -> str | None:
        if not primary_label:
            return None
        normalized_label = URLScannerService._normalize_lookalikes(primary_label)
        for brand in TRUSTED_BRANDS:
            if brand in primary_label or primary_label in brand or brand in normalized_label:
                continue
            if max(
                SequenceMatcher(None, primary_label, brand).ratio(),
                SequenceMatcher(None, normalized_label, brand).ratio(),
            ) >= 0.78:
                return brand
        return None

    @staticmethod
    def _normalize_lookalikes(value: str) -> str:
        return value.translate(str.maketrans({"0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t"}))

    @staticmethod
    def _download_extension(path: str) -> str | None:
        lowered = path.lower()
        for extension in UNTRUSTED_DOWNLOAD_EXTENSIONS:
            if lowered.endswith(extension):
                return extension
        return None

    @staticmethod
    def _classify_category(
        *,
        score: int,
        category_scores: dict[str, int],
        indicators: list[EvidenceItem],
        trusted_brand: bool,
        tld: str,
        compound_tld: str,
    ) -> str:
        if trusted_brand and score <= 25:
            return "Safe"
        if not indicators and score <= 25 and (tld in SAFE_TLDS or compound_tld in SAFE_TLDS):
            return "Safe"
        if not indicators and score <= 35:
            return "Unknown"
        if not category_scores:
            return "Suspicious"

        material_categories = {
            category: value
            for category, value in category_scores.items()
            if category not in {"Suspicious", "Phishing"} and value >= 18
        }
        if material_categories:
            return max(
                material_categories,
                key=lambda category: (material_categories[category], CATEGORY_PRIORITY.get(category, 0)),
            )

        if category_scores.get("Phishing", 0) >= 34:
            return "Phishing"

        return max(
            category_scores,
            key=lambda category: (category_scores[category], CATEGORY_PRIORITY.get(category, 0)),
        )

    @staticmethod
    def _category_for_indicator(code: str) -> str:
        if code in {
            "brand_impersonation",
            "domain_similarity",
            "homograph_domain",
            "phishing_signals",
            "short_url",
            "ssl_missing",
            "url_obfuscation",
        }:
            return "Phishing"
        if code in {"malware_signals", "suspicious_download"}:
            return "Malware"
        if code.endswith("_signals"):
            return code.removesuffix("_signals").replace("_", " ").title()
        return "Suspicious"
