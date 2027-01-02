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


def _cloudinary():
    """إعداد Cloudinary من CLOUDINARY_URL (cloudinary://key:secret@cloud_name)."""
    from urllib.parse import urlparse

    import cloudinary
    import cloudinary.uploader  # noqa: F401  (لازم يتعمله import صريح وإلا مش بيتحمّل)
    import cloudinary.utils  # noqa: F401

    u = urlparse(settings.CLOUDINARY_URL)
    cloudinary.config(cloud_name=u.hostname, api_key=u.username, api_secret=u.password, secure=True)
    return cloudinary


def _cloudinary_id(key: str) -> str:
    return key.rsplit(".", 1)[0]


def cloudinary_private_url(key: str) -> str:
    """لينك موقّع لصور التحويل (type=authenticated)، للأدمن بس."""
    c = _cloudinary()
    fmt = key.rsplit(".", 1)[-1]
    url, _ = c.utils.cloudinary_url(_cloudinary_id(key), type="authenticated", sign_url=True, secure=True, format=fmt)
    return url


def _put(key: str, data: bytes, content_type: str, private: bool = False) -> str | None:
    """بيرجّع لينك الصورة العام لو Cloudinary، وإلا None (وبنحسبه من public_url)."""
    if settings.CLOUDINARY_URL:
        import time

        c = _cloudinary()
        last = None
        for attempt in range(4):  # 502/تايم أوت مؤقتين من Cloudinary: نعيد المحاولة
            try:
                res = c.uploader.upload(
                    data, public_id=_cloudinary_id(key), resource_type="image", overwrite=True,
                    type="authenticated" if private else "upload", timeout=60,
                )
                return None if private else res["secure_url"]
            except Exception as exc:  # noqa: BLE001
                last = exc
                time.sleep(2 ** attempt)
        raise last
    if settings.R2_ENDPOINT_URL:
        _r2().put_object(Bucket=settings.R2_BUCKET, Key=key, Body=data, ContentType=content_type)
    else:
        path = Path(settings.MEDIA_ROOT) / key
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    return None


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
        urls[w] = _put(key, buf.getvalue(), "image/webp") or public_url(key)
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
    _put(key, buf.getvalue(), "image/jpeg", private=True)
    return key
