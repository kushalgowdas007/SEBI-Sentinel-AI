from io import BytesIO
from pathlib import Path

from PIL import Image, UnidentifiedImageError

from app.utils.exceptions import SentinelError


ALLOWED_IMAGE_TYPES = {"image/png", "image/jpeg", "image/jpg"}
MAX_IMAGE_BYTES = 8 * 1024 * 1024


def validate_image_upload(file_name: str, content_type: str | None, content: bytes) -> None:
    if not file_name:
        raise SentinelError("Image file name is required", status_code=422)
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise SentinelError(
            "Unsupported image type. Upload a PNG or JPEG image.",
            status_code=415,
            details={"content_type": content_type},
        )
    if not content:
        raise SentinelError("Uploaded image is empty", status_code=422)
    if len(content) > MAX_IMAGE_BYTES:
        raise SentinelError("Image exceeds the 8 MB upload limit", status_code=413)
    if Path(file_name).suffix.lower() not in {".png", ".jpg", ".jpeg"}:
        raise SentinelError("Image must use .png, .jpg, or .jpeg extension", status_code=422)


def image_dimensions(content: bytes) -> tuple[int | None, int | None]:
    try:
        with Image.open(BytesIO(content)) as image:
            return image.size
    except (UnidentifiedImageError, OSError):
        raise SentinelError("Uploaded file is not a readable image", status_code=422) from None
