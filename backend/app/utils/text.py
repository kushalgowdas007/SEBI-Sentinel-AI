import math
import re
from collections.abc import Iterable
from urllib.parse import urlparse


URL_PATTERN = re.compile(r"\b(?:https?://|hxxps?://|www\.)[^\s<>'\"]+", re.IGNORECASE)


def shannon_entropy(value: str) -> float:
    if not value:
        return 0.0
    frequencies = {character: value.count(character) for character in set(value)}
    length = len(value)
    return -sum((count / length) * math.log2(count / length) for count in frequencies.values())


def extract_urls(text: str) -> list[str]:
    urls = []
    for match in URL_PATTERN.findall(text):
        cleaned = match.rstrip(".,);]")
        normalized = cleaned.replace("hxxp://", "http://").replace("hxxps://", "https://")
        if normalized.startswith("www."):
            normalized = f"https://{normalized}"
        urls.append(normalized)
    return list(dict.fromkeys(urls))


def find_phrases(text: str, phrases: Iterable[str]) -> list[str]:
    lowered = text.lower()
    matches = []
    for phrase in phrases:
        if phrase.lower() in lowered:
            matches.append(phrase)
    return matches


def host_from_url(url: str) -> str:
    return (urlparse(url).hostname or "").lower().strip(".")
