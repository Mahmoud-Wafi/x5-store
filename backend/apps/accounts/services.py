import hashlib
import hmac
import logging
import secrets
from datetime import timedelta

import requests
from django.conf import settings
from django.core.cache import cache
from django.utils import timezone

from apps.customers.models import Customer

from .models import OTPCode

logger = logging.getLogger(__name__)


class OTPError(Exception):
    pass


def _hash(phone: str, code: str) -> str:
    return hashlib.sha256(f"{settings.SECRET_KEY}:{phone}:{code}".encode()).hexdigest()


def _send_whatsapp_otp(phone: str, code: str) -> bool:
    token = getattr(settings, "WHATSAPP_TOKEN", "")
    phone_id = getattr(settings, "WHATSAPP_PHONE_NUMBER_ID", "")
    if not token or not phone_id:
        logger.warning("WHATSAPP_TOKEN/PHONE_NUMBER_ID not set; OTP was not sent to %s", phone)
        return False
    template_name = getattr(settings, "WHATSAPP_OTP_TEMPLATE", "otp_verification")
    language_code = getattr(settings, "WHATSAPP_OTP_LANGUAGE", "ar")
    try:
        resp = requests.post(
            f"https://graph.facebook.com/v20.0/{phone_id}/messages",
            headers={"Authorization": f"Bearer {token}"},
            json={
                "messaging_product": "whatsapp",
                "to": phone.lstrip("+"),
                "type": "template",
                "template": {
                    "name": template_name,
                    "language": {"code": language_code},
                    "components": [
                        {"type": "body", "parameters": [{"type": "text", "text": code}]},
                        {"type": "button", "sub_type": "url", "index": "0", "parameters": [{"type": "text", "text": code}]},
                    ],
                },
            },
            timeout=15,
        )
        if not resp.ok:
            logger.error("WhatsApp OTP failed (%s): %s", resp.status_code, resp.text[:200])
        return resp.ok
    except requests.RequestException as exc:
        logger.error("WhatsApp OTP request error: %s", exc)
        return False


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
        return
    _send_whatsapp_otp(phone, code)


def verify_otp(phone: str, code: str) -> Customer:
    otp = OTPCode.objects.filter(phone=phone, consumed=False, expires_at__gt=timezone.now()).order_by("-created_at").first()
    if otp is None:
        raise OTPError("الكود غلط أو منتهي")

    attempt_key = f"otp:attempts:{otp.id}"
    max_attempts = getattr(settings, "OTP_MAX_ATTEMPTS", 5)
    attempts = cache.get(attempt_key, 0)
    if attempts >= max_attempts:
        otp.consumed = True
        otp.save(update_fields=["consumed"])
        raise OTPError("تجاوزت عدد المحاولات، اطلب كود جديد")

    # مقارنة بوقت ثابت
    if not hmac.compare_digest(otp.code_hash, _hash(phone, code)):
        attempts += 1
        cache.set(attempt_key, attempts, timeout=settings.OTP_TTL_SECONDS)
        if attempts >= max_attempts:
            otp.consumed = True
            otp.save(update_fields=["consumed"])
            raise OTPError("تجاوزت عدد المحاولات، اطلب كود جديد")
        raise OTPError("الكود غلط أو منتهي")

    cache.delete(attempt_key)
    otp.consumed = True
    otp.save(update_fields=["consumed"])
    customer, _ = Customer.objects.get_or_create(phone=phone)
    if not customer.is_verified:
        customer.is_verified = True
        customer.save(update_fields=["is_verified"])
    return customer
