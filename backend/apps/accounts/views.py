from rest_framework.response import Response
from rest_framework.views import APIView

from .services import OTPError, request_otp, verify_otp


def normalize_phone(raw: str) -> str:
    p = "".join(ch for ch in str(raw) if ch.isdigit() or ch == "+")
    if p.startswith("+20"):
        return p
    if p.startswith("20"):
        return "+" + p
    if p.startswith("0"):
        return "+20" + p[1:]
    return "+20" + p


class OTPRequest(APIView):
    throttle_scope = "otp_request"

    def post(self, request):
        try:
            request_otp(normalize_phone(request.data.get("phone", "")))
        except OTPError as e:
            return Response({"detail": str(e)}, status=429)
        return Response({"ok": True})


class OTPVerify(APIView):
    throttle_scope = "otp_verify"

    def post(self, request):
        phone = normalize_phone(request.data.get("phone", ""))
        try:
            customer = verify_otp(phone, str(request.data.get("code", "")))
        except OTPError as e:
            return Response({"detail": str(e)}, status=400)
        request.session["customer_id"] = customer.id
        return Response({"ok": True, "phone": customer.phone, "name": customer.name})


class AuthMe(APIView):
    def get(self, request):
        cid = request.session.get("customer_id")
        if not cid:
            return Response({"logged_in": False})
        from apps.customers.models import Customer

        c = Customer.objects.filter(id=cid).first()
        if not c:
            request.session.pop("customer_id", None)
            return Response({"logged_in": False})
        return Response({"logged_in": True, "phone": c.phone, "name": c.name})

    def patch(self, request):
        cid = request.session.get("customer_id")
        if not cid:
            return Response({"detail": "سجّل دخول الأول"}, status=401)
        from apps.customers.models import Customer

        c = Customer.objects.filter(id=cid).first()
        if not c:
            request.session.pop("customer_id", None)
            return Response({"detail": "سجّل دخول الأول"}, status=401)
        name = str(request.data.get("name", "")).strip()[:120]
        c.name = name
        c.save(update_fields=["name"])
        return Response({"logged_in": True, "phone": c.phone, "name": c.name})


class AuthLogout(APIView):
    def post(self, request):
        request.session.pop("customer_id", None)
        return Response({"ok": True})
