from fastapi import APIRouter, Depends

from app.schemas.dashboard import DashboardResponse
from app.services.dashboard_service import DashboardService


router = APIRouter(tags=["Dashboard"])


def get_dashboard_service() -> DashboardService:
    return DashboardService()


@router.get(
    "/dashboard",
    response_model=DashboardResponse,
    summary="Get dashboard metrics and recent fraud scan activity",
)
async def get_dashboard(
    dashboard_service: DashboardService = Depends(get_dashboard_service),
) -> DashboardResponse:
    return dashboard_service.get_dashboard()
