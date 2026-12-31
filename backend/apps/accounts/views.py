from rest_framework.response import Response
from rest_framework.views import APIView

def normalize_phone(raw: str) -> str:
    p = "".join(ch for ch in str(raw) if ch.isdigit() or ch == "+")
    if p.startswith("+20"):
        return p
    if p.startswith("20"):
        return "+" + p
    if p.startswith("0"):
        return "+20" + p[1:]
    return "+20" + p


def _me(c):
    return {"logged_in": True, "email": c.email or "", "name": c.name, "phone": c.phone}


class GoogleLogin(APIView):
    """بيستقبل Google ID token من الفرونت، بيتحقق منه من جوجل نفسها، وبيفتح الجلسة."""

    throttle_scope = "otp_verify"

    def post(self, request):
        from django.conf import settings

        from apps.customers.models import Customer

        cred = str(request.data.get("credential", ""))
        if not cred:
            return Response({"detail": "بيانات الدخول ناقصة"}, status=400)
        if not settings.GOOGLE_CLIENT_ID:
            return Response({"detail": "تسجيل الدخول بجوجل مش متفعّل لسه"}, status=503)
        try:
            info = verify_google_token(cred, settings.GOOGLE_CLIENT_ID)
        except ValueError:
            return Response({"detail": "تعذّر التحقق من حساب جوجل، جرّب تاني"}, status=400)
        if not info.get("email") or not info.get("email_verified"):
            return Response({"detail": "إيميل جوجل مش متأكَّد منه"}, status=400)
        email = info["email"].lower()
        sub = str(info["sub"])
        customer = Customer.objects.filter(google_sub=sub).first() or Customer.objects.filter(email=email).first()
        if customer is None:
            customer = Customer.objects.create(email=email, google_sub=sub, name=str(info.get("name", ""))[:120], is_verified=True)
        else:
            fields = []
            if not customer.google_sub:
                customer.google_sub = sub
                fields.append("google_sub")
            if customer.email != email:
                customer.email = email
                fields.append("email")
            if not customer.name and info.get("name"):
                customer.name = str(info["name"])[:120]
                fields.append("name")
            if fields:
                customer.save(update_fields=fields)
        request.session.cycle_key()
        request.session["customer_id"] = customer.id
        return Response({"ok": True, **_me(customer)})


class LinkOldOrder(APIView):
    """ربط حساب قديم (كان بالموبايل) بحساب جوجل الحالي. الإثبات: رقم طلب قديم + رقم الموبايل بتاعه."""

    throttle_scope = "order_track"

    def post(self, request):
        from django.db import transaction

        from apps.customers.models import Address, Customer, SavedCart, WishlistItem
        from apps.orders.models import Order
        from apps.promotions.models import PromotionRedemption

        cid = request.session.get("customer_id")
        me = Customer.objects.filter(id=cid).first() if cid else None
        if me is None:
            return Response({"detail": "سجّل دخول الأول"}, status=401)
        raw_num = str(request.data.get("number", "")).strip().lstrip("#")
        raw_phone = str(request.data.get("phone", "")).strip()
        if not raw_num.isdigit() or not raw_phone:
            return Response({"detail": "اكتب رقم الطلب ورقم الموبايل"}, status=400)
        phone = normalize_phone(raw_phone)
        order = Order.objects.select_related("customer").filter(number=int(raw_num), customer__phone=phone).first()
        if order is None or order.customer_id == me.id:
            if order is not None:
                return Response({"detail": "الطلب ده على حسابك أصلًا"}, status=400)
            return Response({"detail": "لم نجد طلبًا مطابقًا للبيانات المدخلة"}, status=404)
        old = order.customer
        if old.google_sub or old.email:
            return Response({"detail": "الطلب ده تابع لحساب جوجل تاني"}, status=400)
        with transaction.atomic():
            moved = Order.objects.filter(customer=old).update(customer=me)
            PromotionRedemption.objects.filter(customer=old).update(customer=me)
            Address.objects.filter(customer=old).update(customer=me)
            have = set(WishlistItem.objects.filter(customer=me).values_list("product_id", flat=True))
            WishlistItem.objects.filter(customer=old).exclude(product_id__in=have).update(customer=me)
            if not SavedCart.objects.filter(customer=me).exists():
                SavedCart.objects.filter(customer=old).update(customer=me)
            me.orders_completed_count += old.orders_completed_count
            if not me.phone:
                me.phone = old.phone
            me.save(update_fields=["orders_completed_count", "phone"])
            old.delete()
        return Response({"ok": True, "moved_orders": moved})


def verify_google_token(credential: str, client_id: str) -> dict:
    from google.auth.transport import requests as g_requests
    from google.oauth2 import id_token

    return id_token.verify_oauth2_token(credential, g_requests.Request(), client_id)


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
        return Response(_me(c))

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
        return Response(_me(c))


class AuthLogout(APIView):
    def post(self, request):
        request.session.pop("customer_id", None)
        return Response({"ok": True})
