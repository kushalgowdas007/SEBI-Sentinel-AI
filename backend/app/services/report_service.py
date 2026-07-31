import json

from app.models.scan import ScanRecord
from app.schemas.reports import IncidentReport, ReportSummary, ReportsResponse
from app.schemas.scans import BaseScanResponse, ScanType, ThreatLevel
from app.services.report_repository import ReportRepository


class ReportService:
    def __init__(self, repository: ReportRepository | None = None) -> None:
        self.repository = repository or ReportRepository()

    def save_scan(self, response: BaseScanResponse, input_summary: str) -> None:
        self.repository.save_scan(response, input_summary=input_summary)

    def list_reports(
        self,
        *,
        limit: int = 50,
        scan_type: ScanType | None = None,
        threat_level: ThreatLevel | None = None,
    ) -> ReportsResponse:
        records = self.repository.fetch_reports(
            limit=limit,
            scan_type=scan_type.value if scan_type else None,
            threat_level=threat_level.value if threat_level else None,
        )
        total = self.repository.count_reports(
            scan_type=scan_type.value if scan_type else None,
            threat_level=threat_level.value if threat_level else None,
        )
        return ReportsResponse(
            items=[self.to_incident_report(record) for record in records],
            total=total,
        )

    @staticmethod
    def to_summary(record: ScanRecord) -> ReportSummary:
        return ReportSummary(
            report_id=record.id,
            scan_type=ScanType(record.scan_type),
            input_summary=record.input_summary,
            threat_type=record.threat_type,
            risk_score=record.risk_score,
            threat_level=ThreatLevel(record.threat_level),
            confidence=record.confidence,
            recommendation=record.recommendation,
            created_at=record.created_at,
        )

    @staticmethod
    def to_incident_report(record: ScanRecord) -> IncidentReport:
        return IncidentReport(
            report_id=record.id,
            scan_time=record.created_at,
            input=record.input_summary,
            scan_type=ScanType(record.scan_type),
            threat_type=record.threat_type,
            confidence=record.confidence,
            risk_score=record.risk_score,
            threat_level=ThreatLevel(record.threat_level),
            recommendation=record.recommendation,
            reasons=json.loads(record.reasons_json),
            explanation=record.explanation_text,
            explainable_ai=ReportService._load_explainable_ai(record.explainable_ai_json),
        )

    @staticmethod
    def _load_explainable_ai(value: str):
        try:
            payload = json.loads(value or "{}")
        except json.JSONDecodeError:
            return None
        return payload or None
