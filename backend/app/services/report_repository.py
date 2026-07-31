import json
import sqlite3
from datetime import datetime
from pathlib import Path

from app.config import get_settings
from app.models.scan import ScanRecord
from app.schemas.scans import BaseScanResponse
from app.utils.database import sqlite_path_from_url


class ReportRepository:
    def __init__(self) -> None:
        settings = get_settings()
        self.db_path = sqlite_path_from_url(settings.database_url)
        self._initialize()

    def _connect(self) -> sqlite3.Connection:
        if self.db_path != Path(":memory:"):
            self.db_path.parent.mkdir(parents=True, exist_ok=True)
        connection = sqlite3.connect(self.db_path)
        connection.row_factory = sqlite3.Row
        return connection

    def _initialize(self) -> None:
        with self._connect() as connection:
            connection.execute(
                """
                CREATE TABLE IF NOT EXISTS scans (
                    id TEXT PRIMARY KEY,
                    scan_type TEXT NOT NULL,
                    input_summary TEXT NOT NULL,
                    threat_type TEXT NOT NULL,
                    risk_score INTEGER NOT NULL,
                    threat_level TEXT NOT NULL,
                    confidence REAL NOT NULL,
                    recommendation TEXT NOT NULL,
                    reasons_json TEXT NOT NULL,
                    indicators_json TEXT NOT NULL,
                    explanation_text TEXT NOT NULL DEFAULT '',
                    explainable_ai_json TEXT NOT NULL DEFAULT '{}',
                    created_at TEXT NOT NULL
                )
                """
            )
            self._ensure_column(connection, "explanation_text", "TEXT NOT NULL DEFAULT ''")
            self._ensure_column(connection, "explainable_ai_json", "TEXT NOT NULL DEFAULT '{}'")
            connection.execute(
                "CREATE INDEX IF NOT EXISTS idx_scans_created_at ON scans(created_at DESC)"
            )
            connection.execute(
                "CREATE INDEX IF NOT EXISTS idx_scans_scan_type ON scans(scan_type)"
            )

    def save_scan(self, response: BaseScanResponse, input_summary: str) -> None:
        payload = response.model_dump(mode="json")
        with self._connect() as connection:
            connection.execute(
                """
                INSERT OR REPLACE INTO scans (
                    id,
                    scan_type,
                    input_summary,
                    threat_type,
                    risk_score,
                    threat_level,
                    confidence,
                    recommendation,
                    reasons_json,
                    indicators_json,
                    explanation_text,
                    explainable_ai_json,
                    created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    payload["scan_id"],
                    payload["scan_type"],
                    input_summary,
                    payload["threat_type"],
                    payload["risk_score"],
                    payload["threat_level"],
                    payload["confidence"],
                    payload["recommendation"],
                    json.dumps(payload["reasons"]),
                    json.dumps(payload["indicators"]),
                    payload.get("explanation", ""),
                    json.dumps(payload.get("explainable_ai") or {}),
                    payload["created_at"],
                ),
            )

    def fetch_reports(
        self,
        *,
        limit: int = 50,
        scan_type: str | None = None,
        threat_level: str | None = None,
    ) -> list[ScanRecord]:
        query = "SELECT * FROM scans"
        filters: list[str] = []
        params: list[str | int] = []

        if scan_type:
            filters.append("scan_type = ?")
            params.append(scan_type)
        if threat_level:
            filters.append("threat_level = ?")
            params.append(threat_level)
        if filters:
            query += " WHERE " + " AND ".join(filters)
        query += " ORDER BY created_at DESC LIMIT ?"
        params.append(limit)

        with self._connect() as connection:
            rows = connection.execute(query, params).fetchall()
        return [self._row_to_record(row) for row in rows]

    def count_reports(self, *, scan_type: str | None = None, threat_level: str | None = None) -> int:
        query = "SELECT COUNT(*) AS total FROM scans"
        filters: list[str] = []
        params: list[str] = []

        if scan_type:
            filters.append("scan_type = ?")
            params.append(scan_type)
        if threat_level:
            filters.append("threat_level = ?")
            params.append(threat_level)
        if filters:
            query += " WHERE " + " AND ".join(filters)

        with self._connect() as connection:
            row = connection.execute(query, params).fetchone()
        return int(row["total"])

    @staticmethod
    def _row_to_record(row: sqlite3.Row) -> ScanRecord:
        return ScanRecord(
            id=row["id"],
            scan_type=row["scan_type"],
            input_summary=row["input_summary"],
            threat_type=row["threat_type"],
            risk_score=row["risk_score"],
            threat_level=row["threat_level"],
            confidence=row["confidence"],
            recommendation=row["recommendation"],
            reasons_json=row["reasons_json"],
            indicators_json=row["indicators_json"],
            explanation_text=row["explanation_text"],
            explainable_ai_json=row["explainable_ai_json"],
            created_at=datetime.fromisoformat(row["created_at"].replace("Z", "+00:00")),
        )

    @staticmethod
    def _ensure_column(connection: sqlite3.Connection, name: str, definition: str) -> None:
        columns = {row["name"] for row in connection.execute("PRAGMA table_info(scans)").fetchall()}
        if name not in columns:
            connection.execute(f"ALTER TABLE scans ADD COLUMN {name} {definition}")
