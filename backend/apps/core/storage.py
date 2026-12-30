"""رفع الصور. على R2 لو مضبوط، وإلا على MEDIA_ROOT محليًا. الأصلي مش بيتقدم للزائر: بنطلع webp بتلات مقاسات."""
import io
import uuid
from pathlib import Path

from django.conf import settings
from PIL import Image, ImageOps

SIZES = (400, 800, 1600)
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
# حماية ضد decompression bomb
Image.MAX_IMAGE_PIXELS = 25_000_000


def _open_validated(file) -> Image.Image:
    img = Image.open(file)
    if (img.format or "").upper() not in ALLOWED_FORMATS:
        raise ValueError("صيغة الصورة غير مدعومة (المسموح: JPG, PNG, WEBP)")
    img = ImageOps.exif_transpose(img)
    return img.convert("RGB")


def _r2():
    import boto3

    return boto3.client(
        "s3", endpoint_url=settings.R2_ENDPOINT_URL,
        aws_access_key_id=settings.R2_ACCESS_KEY_ID,
        aws_secret_access_key=settings.R2_SECRET_ACCESS_KEY,
    )


def _put(key: str, data: bytes, content_type: str):
    if settings.R2_ENDPOINT_URL:
        _r2().put_object(Bucket=settings.R2_BUCKET, Key=key, Body=data, ContentType=content_type)
    else:
        path = Path(settings.MEDIA_ROOT) / key
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


def public_url(key: str) -> str:
    """الأولوية: R2_PUBLIC_BASE_URL ثم PUBLIC_BASE_URL، وآخر حل مسار نسبي (بيتحوّل لكامل وقت الـAPI)."""
    if settings.R2_PUBLIC_BASE_URL:
        return f"{settings.R2_PUBLIC_BASE_URL.rstrip('/')}/{key}"
    if settings.PUBLIC_BASE_URL:
        return f"{settings.PUBLIC_BASE_URL.rstrip('/')}/media/{key}"
    return f"/media/{key}"


def save_product_image(file) -> dict:
    """يرجّع url (أكبر مقاس) + width/height + مفاتيح المقاسات."""
    img = _open_validated(file)
    uid = uuid.uuid4().hex
    urls = {}
    width = height = 0
    for w in SIZES:
        copy = img.copy()
        copy.thumbnail((w, w * 2))
        buf = io.BytesIO()
        copy.save(buf, "WEBP", quality=82)
        key = f"products/{uid}-{w}.webp"
        _put(key, buf.getvalue(), "image/webp")
        urls[w] = public_url(key)
        if w == SIZES[-1]:
            width, height = copy.size
    return {"url": urls[800], "urls": urls, "width": width, "height": height,
            "url_400": urls[400], "url_800": urls[800], "url_1600": urls[1600]}


def save_private_image(file, prefix="proofs") -> str:
    """صور التحويل: بترجع key بس (مش لينك عام)."""
    img = _open_validated(file)
    img.thumbnail((1600, 3200))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=85)
    key = f"{prefix}/{uuid.uuid4().hex}.jpg"
    _put(key, buf.getvalue(), "image/jpeg")
    return key
