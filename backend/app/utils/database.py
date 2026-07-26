from pathlib import Path

from app.utils.exceptions import SentinelError


def sqlite_path_from_url(database_url: str) -> Path:
    if database_url == "sqlite:///:memory:":
        return Path(":memory:")
    if not database_url.startswith("sqlite:///"):
        raise SentinelError(
            "Only SQLite database URLs are supported in this prototype",
            status_code=500,
            details={"database_url": database_url},
        )
    raw_path = database_url.removeprefix("sqlite:///")
    path = Path(raw_path)
    return path if path.is_absolute() else path.resolve()
