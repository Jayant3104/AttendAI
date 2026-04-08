import cloudinary
import cloudinary.uploader
from io import BytesIO
from PIL import Image
import uuid
from app.config import settings

cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True,
)


def compress_image(image_bytes: bytes, max_size: int = 1920, quality: int = 85) -> bytes:
    """Compress image before uploading to Cloudinary."""
    img = Image.open(BytesIO(image_bytes))
    if img.mode in ("RGBA", "P"):
        img = img.convert("RGB")
    img.thumbnail((max_size, max_size), Image.LANCZOS)
    output = BytesIO()
    img.save(output, format="JPEG", quality=quality, optimize=True)
    return output.getvalue()


async def upload_student_profile(image_bytes: bytes, student_uuid: str = None) -> str:
    """Upload student profile picture to Cloudinary."""
    if student_uuid is None:
        student_uuid = str(uuid.uuid4())
    compressed = compress_image(image_bytes)
    result = cloudinary.uploader.upload(
        compressed,
        folder="student_profiles",
        public_id=student_uuid,
        overwrite=True,
        resource_type="image",
        transformation=[
            {"width": 400, "height": 400, "crop": "fill", "gravity": "face"},
            {"quality": "auto:good"},
        ],
    )
    return result["secure_url"]


async def upload_group_photo(image_bytes: bytes) -> str:
    """Upload group attendance photo to Cloudinary."""
    photo_uuid = str(uuid.uuid4())
    compressed = compress_image(image_bytes, max_size=2048, quality=90)
    result = cloudinary.uploader.upload(
        compressed,
        folder="group_photos",
        public_id=photo_uuid,
        resource_type="image",
    )
    return result["secure_url"]


async def delete_image(public_id: str) -> bool:
    """Delete image from Cloudinary."""
    try:
        result = cloudinary.uploader.destroy(public_id)
        return result.get("result") == "ok"
    except Exception:
        return False
