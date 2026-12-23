from decimal import Decimal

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
            "lines": [{
                "variant_id": l.variant.id, "qty": l.qty, "unit_price": l.unit_price,
                "original_unit_price": l.original_unit_price, "discount_amount": l.discount_amount,
                "is_gift": l.is_gift, "line_total": l.line_total,
            } for l in res.lines],
        })


class OrderCreate(APIView):
    def post(self, request):
        customer = _session_customer(request)
        if customer is None:
            return Response({"detail": "سجّل دخول بالـOTP الأول"}, status=401)
        addr = AddressInput(data=request.data.get("address", {}))
        addr.is_valid(raise_exception=True)
        try:
            order = create_order(
                customer, _items(request.data), addr.validated_data,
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
        order = Order.objects.filter(number=number, customer=customer).prefetch_related("items", "events").first()
        if not order:
            return Response(status=404)  # بجلسة صاحب الرقم بس
        return Response({
            "number": order.number, "status": order.status, "total": order.total, "payment_method": order.payment_method,
            "deposit_amount": order.deposit_amount,
            "items": [{"name": i.name_snapshot, "variant": i.variant_snapshot, "qty": i.qty,
                       "unit_price": i.unit_price, "is_gift": i.is_gift} for i in order.items.all()],
            "timeline": [{"to": e.to_status, "at": e.created_at} for e in order.events.all()],
        })
