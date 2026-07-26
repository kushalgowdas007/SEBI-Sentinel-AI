from collections import Counter
from datetime import datetime, timedelta, timezone

from app.schemas.dashboard import CategoryCount, DashboardResponse, TimelinePoint
from app.schemas.scans import ThreatLevel
from app.services.report_repository import ReportRepository
from app.services.report_service import ReportService


class DashboardService:
    def __init__(
        self,
        repository: ReportRepository | None = None,
        report_service: ReportService | None = None,
    ) -> None:
        self.repository = repository or ReportRepository()
        self.report_service = report_service or ReportService(self.repository)

    def get_dashboard(self) -> DashboardResponse:
        records = self.repository.fetch_reports(limit=500)
        total_scans = len(records)
        threat_levels = Counter(record.threat_level for record in records)
        threats_detected = sum(
            threat_levels[level] for level in [ThreatLevel.high.value, ThreatLevel.critical.value]
        )
        safe_files = threat_levels[ThreatLevel.low.value]
        ai_confidence = round(
            sum(record.confidence for record in records) / total_scans,
            2,
        ) if records else 0.0

        distribution = {
            ThreatLevel.low: threat_levels[ThreatLevel.low.value],
            ThreatLevel.medium: threat_levels[ThreatLevel.medium.value],
            ThreatLevel.high: threat_levels[ThreatLevel.high.value],
            ThreatLevel.critical: threat_levels[ThreatLevel.critical.value],
        }

        categories = Counter(
            record.threat_type
            for record in records
            if record.threat_level in {ThreatLevel.medium.value, ThreatLevel.high.value, ThreatLevel.critical.value}
        )

        return DashboardResponse(
            total_scans=total_scans,
            threats_detected=threats_detected,
            safe_files=safe_files,
            ai_confidence=ai_confidence,
            risk_distribution=distribution,
            threat_categories=[
                CategoryCount(category=category, count=count)
                for category, count in categories.most_common(8)
            ],
            threat_timeline=self._timeline(records),
            recent_scans=[self.report_service.to_summary(record) for record in records[:8]],
        )

    @staticmethod
    def _timeline(records) -> list[TimelinePoint]:
        today = datetime.now(timezone.utc).date()
        days = [today - timedelta(days=offset) for offset in range(6, -1, -1)]
        scans_by_day = {day: 0 for day in days}
        threats_by_day = {day: 0 for day in days}

        for record in records:
            scan_day = record.created_at.date()
            if scan_day not in scans_by_day:
                continue
            scans_by_day[scan_day] += 1
            if record.threat_level in {ThreatLevel.high.value, ThreatLevel.critical.value}:
                threats_by_day[scan_day] += 1

        return [
            TimelinePoint(date=day, scans=scans_by_day[day], threats=threats_by_day[day])
            for day in days
        ]
