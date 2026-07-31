import logging

from fastapi import APIRouter, Depends, File, Form, UploadFile, status

from app.schemas.scans import EmailScanRequest, EmailScanResponse, ImageScanResponse, URLScanRequest, URLScanResponse
from app.services.email_scanner import EmailScannerService
from app.services.image_scanner import ImageScannerService
from app.services.report_service import ReportService
from app.services.url_scanner import URLScannerService
from app.utils.images import validate_image_upload


router = APIRouter(tags=["Scans"])
logger = logging.getLogger("sebi_sentinel.scans")

url_scanner = URLScannerService()
email_scanner = EmailScannerService()
image_scanner = ImageScannerService()


def get_report_service() -> ReportService:
    return ReportService()


@router.post(
    "/scan/url",
    response_model=URLScanResponse,
    status_code=status.HTTP_200_OK,
    summary="Scan a suspicious URL",
)
async def scan_url(
    payload: URLScanRequest,
    report_service: ReportService = Depends(get_report_service),
) -> URLScanResponse:
    result = url_scanner.scan(payload.url)
    report_service.save_scan(result, input_summary=result.scanned_url)
    logger.info("URL scan completed scan_id=%s risk_score=%s threat=%s", result.scan_id, result.risk_score, result.threat_type)
    return result


@router.post(
    "/scan/email",
    response_model=EmailScanResponse,
    status_code=status.HTTP_200_OK,
    summary="Scan email text for phishing and investor fraud indicators",
)
async def scan_email(
    payload: EmailScanRequest,
    report_service: ReportService = Depends(get_report_service),
) -> EmailScanResponse:
    result = email_scanner.scan(payload)
    input_summary = payload.subject or payload.sender or payload.content[:120]
    report_service.save_scan(result, input_summary=input_summary)
    logger.info(
        "Email scan completed scan_id=%s risk_score=%s threat=%s",
        result.scan_id,
        result.risk_score,
        result.threat_type,
    )
    return result


@router.post(
    "/scan/image",
    response_model=ImageScanResponse,
    status_code=status.HTTP_200_OK,
    summary="Scan an uploaded screenshot for phishing and fake investment signals",
)
async def scan_image(
    file: UploadFile = File(...),
    ocr_text: str | None = Form(default=None),
    report_service: ReportService = Depends(get_report_service),
) -> ImageScanResponse:
    content = await file.read()
    validate_image_upload(file.filename or "", file.content_type, content)
    result = image_scanner.scan(
        file_name=file.filename or "uploaded-image",
        content_type=file.content_type or "application/octet-stream",
        content=content,
        ocr_text=ocr_text,
    )
    report_service.save_scan(result, input_summary=result.file_name)
    logger.info(
        "Image scan completed scan_id=%s risk_score=%s threat=%s",
        result.scan_id,
        result.risk_score,
        result.threat_type,
    )
    return result
