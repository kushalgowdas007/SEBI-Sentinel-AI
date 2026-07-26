from fastapi import APIRouter, Depends, Query

from app.schemas.reports import ReportsResponse
from app.schemas.scans import ScanType, ThreatLevel
from app.services.report_service import ReportService


router = APIRouter(tags=["Reports"])


def get_report_service() -> ReportService:
    return ReportService()


@router.get(
    "/reports",
    response_model=ReportsResponse,
    summary="List incident reports generated from completed scans",
)
async def get_reports(
    limit: int = Query(default=50, ge=1, le=100),
    scan_type: ScanType | None = Query(default=None),
    threat_level: ThreatLevel | None = Query(default=None),
    report_service: ReportService = Depends(get_report_service),
) -> ReportsResponse:
    return report_service.list_reports(
        limit=limit,
        scan_type=scan_type,
        threat_level=threat_level,
    )
