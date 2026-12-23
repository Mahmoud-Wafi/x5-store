import hashlib
import hmac
import secrets
from datetime import timedelta

from django.conf import settings
from django.utils import timezone

from apps.customers.models import Customer

from .models import OTPCode


class OTPError(Exception):
    pass


def _hash(phone: str, code: str) -> str:
    return hashlib.sha256(f"{settings.SECRET_KEY}:{phone}:{code}".encode()).hexdigest()


def request_otp(phone: str) -> None:
    since = timezone.now() - timedelta(hours=1)
    if OTPCode.objects.filter(phone=phone, created_at__gte=since).count() >= settings.OTP_MAX_REQUESTS_PER_HOUR:
        raise OTPError("محاولات كتير، جرّب بعد شوية")
    code = f"{secrets.randbelow(10**6):06d}"
    OTPCode.objects.create(
        phone=phone, code_hash=_hash(phone, code),
        expires_at=timezone.now() + timedelta(seconds=settings.OTP_TTL_SECONDS),
    )
    if getattr(settings, "OTP_CONSOLE_ONLY", False):
        print(f"[OTP] {phone}: {code}")
    # TODO: إرسال عبر WhatsApp template في الإنتاج


def verify_otp(phone: str, code: str) -> Customer:
    otp = OTPCode.objects.filter(phone=phone, consumed=False, expires_at__gt=timezone.now()).order_by("-created_at").first()
    # مقارنة بوقت ثابت
    if otp is None or not hmac.compare_digest(otp.code_hash, _hash(phone, code)):
        raise OTPError("الكود غلط أو منتهي")
    otp.consumed = True
    otp.save(update_fields=["consumed"])
    customer, _ = Customer.objects.get_or_create(phone=phone)
    if not customer.is_verified:
        customer.is_verified = True
        customer.save(update_fields=["is_verified"])
    return customer
