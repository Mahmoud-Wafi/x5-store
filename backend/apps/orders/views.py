from decimal import Decimal

from django.db.models import Q

from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Variant
from apps.catalog.services.stock import OutOfStock
from apps.customers.models import Customer
from apps.customers.serializers import AddressInput
from apps.promotions.engine import price_cart

from .models import Order
from .services.create_order import create_order


def _items(data):
    return [{"variant_id": int(i["variant_id"]), "qty": int(i["qty"])} for i in data.get("items", [])]


def _session_customer(request):
    cid = request.session.get("customer_id")
    return Customer.objects.filter(pk=cid).first() if cid else None


class CartPrice(APIView):
    """بيرجع البنود بعد الخصم + الخصومات + السبب. الحساب مرة واحدة على السلة."""

    def post(self, request):
        items = _items(request.data)
        variants = {v.id: v for v in Variant.objects.select_related("product").filter(
            id__in=[i["variant_id"] for i in items])}
        cart = [(variants[i["variant_id"]], i["qty"]) for i in items if i["variant_id"] in variants]
        res = price_cart(cart, request.data.get("coupon_code"))
        return Response({
            "subtotal": res.subtotal, "discount_total": res.discount_total,
            "applied": res.applied, "warnings": res.warnings,
            **self._checkout_totals(request, res),
            "lines": [{
                "variant_id": l.variant.id, "qty": l.qty, "unit_price": l.unit_price,
                "original_unit_price": l.original_unit_price, "discount_amount": l.discount_amount,
                "is_gift": l.is_gift, "line_total": l.line_total,
                "available": max(l.variant.available, 0),
            } for l in res.lines],
        })


    @staticmethod
    def _checkout_totals(request, res):
        """لو الواجهة بعتت governorate بنرجّع الشحن والإجمالي والعربون من السيرفر (الفرونت مبيجمعش فلوس).
        نفس قواعد create_order: العربون على الإجمالي بعد الخصم من غير الشحن، وأول أوردر بس."""
        gov = request.data.get("governorate")
        if not gov:
            return {}
        from apps.orders.services.create_order import compute_deposit
        from apps.shipping.models import ShippingRate
        rate = ShippingRate.objects.filter(governorate=gov, is_active=True).first()
        if rate is None:
            return {"shipping": None, "total": None, "deposit_amount": None, "amount_due_on_delivery": None}
        customer = _session_customer(request)
        is_first = customer is None or customer.orders_completed_count == 0
        after = res.subtotal - res.discount_total
        deposit = compute_deposit(after, is_first)
        total = after + rate.price
        return {"shipping": rate.price, "total": total, "deposit_amount": deposit, "amount_due_on_delivery": total - deposit}


class OrderCreate(APIView):
    throttle_scope = "order_create"

    def get(self, request):
        customer = _session_customer(request)
        if customer is None:
            return Response({"detail": "سجّل دخول بحساب جوجل الأول"}, status=401)
        qs = (
            Order.objects.filter(customer=customer)
            .prefetch_related("items", "proofs")
            .order_by("-created_at")[:50]
        )
        out = []
        for o in qs:
            latest_proof = o.proofs.order_by("-uploaded_at").first()
            out.append({
                "number": o.number,
                "status": o.status,
                "total": o.total,
                "payment_method": o.payment_method,
                "deposit_amount": o.deposit_amount,
                "amount_due_on_delivery": o.amount_due_on_delivery,
                "items_count": sum(i.qty for i in o.items.all()),
                "created_at": o.created_at,
                "latest_proof": {
                    "status": latest_proof.status,
                    "reject_reason": latest_proof.reject_reason,
                } if latest_proof else None,
            })
        return Response(out)

    def post(self, request):
        customer = _session_customer(request)
        if customer is None:
            return Response({"detail": "سجّل دخول بحساب جوجل الأول"}, status=401)
        addr = AddressInput(data=request.data.get("address", {}))
        addr.is_valid(raise_exception=True)
        address = dict(addr.validated_data)
        from apps.accounts.views import normalize_phone
        raw_phone = str(address.get("recipient_phone") or customer.phone or "").strip()
        if sum(ch.isdigit() for ch in raw_phone) < 10:
            return Response({"detail": "اكتب رقم موبايل للتواصل والتوصيل"}, status=400)
        phone = normalize_phone(raw_phone)
        address["recipient_phone"] = phone
        if customer.phone != phone:
            customer.phone = phone
            customer.save(update_fields=["phone"])
        try:
            order = create_order(
                customer, _items(request.data), address,
                request.data.get("payment_method", "cod"), request.data.get("note", ""),
                request.data.get("coupon_code"), request.headers.get("Idempotency-Key"),
            )
        except OutOfStock:
            return Response({"detail": "المخزون خلص"}, status=status.HTTP_409_CONFLICT)
        except ValueError as e:
            return Response({"detail": str(e)}, status=400)
        return Response({"number": order.number, "total": order.total,
                         "deposit_amount": order.deposit_amount,
                         "amount_due_on_delivery": order.amount_due_on_delivery,
                         "status": order.status}, status=201)


class OrderDetail(APIView):
    def get(self, request, number):
        customer = _session_customer(request)
        order = (
            Order.objects.filter(number=number, customer=customer)
            .prefetch_related("items", "events", "proofs")
            .first()
        )
        if not order:
            return Response(status=404)  # بجلسة صاحب الرقم بس
        return Response({
            "number": order.number, "status": order.status, "total": order.total, "payment_method": order.payment_method,
            "deposit_amount": order.deposit_amount,
            "subtotal": order.subtotal, "discount_total": order.discount_total, "shipping": order.shipping,
            "amount_due_on_delivery": order.amount_due_on_delivery, "coupon_code": order.coupon_code,
            "tracking_no": order.tracking_no, "created_at": order.created_at,
            "address": order.address_snapshot,
            "items": [{"name": i.name_snapshot, "variant": i.variant_snapshot, "qty": i.qty,
                       "unit_price": i.unit_price, "is_gift": i.is_gift} for i in order.items.all()],
            "timeline": [{"to": e.to_status, "at": e.created_at, "note": e.note} for e in order.events.all()],
            "proofs": [{
                "id": p.id, "status": p.status, "amount_claimed": p.amount_claimed,
                "reference_no": p.reference_no, "reject_reason": p.reject_reason,
                "uploaded_at": p.uploaded_at, "reviewed_at": p.reviewed_at,
            } for p in order.proofs.order_by("-uploaded_at")],
        })


class TrackOrder(APIView):
    """تتبّع عام محمي برقم الطلب + رقم الموبايل (مع rate limit)."""
    authentication_classes: list = []
    permission_classes: list = []
    throttle_scope = "order_track"

    def post(self, request):
        from apps.accounts.views import normalize_phone

        raw_num = str(request.data.get("number", "")).strip().lstrip("#")
        raw_phone = str(request.data.get("phone", "")).strip()
        if not raw_num.isdigit() or not raw_phone:
            return Response({"detail": "اكتب رقم الطلب ورقم الموبايل"}, status=400)
        phone = normalize_phone(raw_phone)
        order = (
            Order.objects.filter(number=int(raw_num))
            .filter(Q(customer__phone=phone) | Q(address_snapshot__recipient_phone=phone))
            .prefetch_related("items", "events")
            .first()
        )
        if not order:
            return Response({"detail": "لم نجد طلبًا مطابقًا للبيانات المدخلة"}, status=404)
        return Response({
            "number": order.number,
            "status": order.status,
            "total": order.total,
            "payment_method": order.payment_method,
            "deposit_amount": order.deposit_amount,
            "amount_due_on_delivery": order.amount_due_on_delivery,
            "tracking_no": order.tracking_no,
            "created_at": order.created_at,
            "items_count": sum(i.qty for i in order.items.all()),
            "timeline": [{"to": e.to_status, "at": e.created_at} for e in order.events.all()],
        })


class ShippingRates(APIView):
    """عام وللقراءة بس: المحافظات المتاحة وسعر الشحن لكل واحدة (الحساب نفسه في create_order)."""
    authentication_classes: list = []
    permission_classes: list = []

    def get(self, request):
        from apps.shipping.models import ShippingRate
        rows = ShippingRate.objects.filter(is_active=True).order_by("governorate")
        return Response([{"governorate": r.governorate, "price": r.price} for r in rows])


class PaymentInfo(APIView):
    """بيانات التحويل للعميل (قراءة فقط)."""
    authentication_classes: list = []
    permission_classes: list = []

    def get(self, request):
        from apps.core.models import StoreSettings
        s = StoreSettings.load()
        return Response({"instapay_handle": s.instapay_handle, "vodafone_cash_number": s.vodafone_cash_number})
