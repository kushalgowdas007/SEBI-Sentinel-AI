from app.schemas.scans import ThreatLevel


def clamp_score(score: int | float) -> int:
    return max(0, min(100, int(round(score))))


def classify_risk(score: int | float) -> ThreatLevel:
    normalized = clamp_score(score)
    if normalized >= 85:
        return ThreatLevel.critical
    if normalized >= 60:
        return ThreatLevel.high
    if normalized >= 35:
        return ThreatLevel.medium
    return ThreatLevel.low


def confidence_from_score(score: int, indicator_count: int) -> float:
    confidence = 0.48 + (score / 180) + min(indicator_count, 8) * 0.035
    return round(max(0.35, min(0.98, confidence)), 2)
