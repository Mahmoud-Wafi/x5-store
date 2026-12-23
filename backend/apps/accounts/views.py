from rest_framework.response import Response
from rest_framework.views import APIView

from .services import OTPError, request_otp, verify_otp


def normalize_phone(raw: str) -> str:
    p = "".join(ch for ch in raw if ch.isdigit() or ch == "+")
    if p.startswith("+20"):
        return p
    if p.startswith("20"):
        return "+" + p
    if p.startswith("0"):
        return "+20" + p[1:]
    return "+20" + p


class OTPRequest(APIView):
    def post(self, request):
        try:
            request_otp(normalize_phone(request.data.get("phone", "")))
        except OTPError as e:
            return Response({"detail": str(e)}, status=429)
        return Response({"ok": True})


class OTPVerify(APIView):
    def post(self, request):
        phone = normalize_phone(request.data.get("phone", ""))
        try:
            customer = verify_otp(phone, str(request.data.get("code", "")))
        except OTPError as e:
            return Response({"detail": str(e)}, status=400)
        request.session["customer_id"] = customer.id
        return Response({"ok": True, "phone": customer.phone})
