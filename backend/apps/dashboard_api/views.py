from django.db.models import Count, Q, Sum
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.services.stock import manual_adjust
from apps.core.pagination import paginate_qs
from apps.orders.models import Order
from apps.orders.services.transitions import InvalidTransition, move
from apps.payments.models import PaymentProof


def _order_summary(o: Order) -> dict:
    addr = o.address_snapshot or {}
    return {
        "id": o.id,
        "number": o.number,
        "status": o.status,
        "payment_method": o.payment_method,
        "total": o.total,
        "subtotal": o.subtotal,
        "discount_total": o.discount_total,
        "shipping": o.shipping,
        "deposit_amount": o.deposit_amount,
        "amount_due_on_delivery": o.amount_due_on_delivery,
        "phone": o.customer.phone,
        "customer_name": o.customer.name or addr.get("recipient_name", ""),
        "governorate": addr.get("governorate", ""),
        "items_count": getattr(o, "items_count", 0) or 0,
        "pending_proofs": getattr(o, "pending_proofs", 0) or 0,
        "approved_proofs": getattr(o, "approved_proofs", 0) or 0,
        "is_first_order": o.is_first_order,
        "created_at": o.created_at,
    }


class OrderList(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = (
            Order.objects.select_related("customer")
            .annotate(
                items_count=Sum("items__qty"),
                pending_proofs=Count("proofs", filter=Q(proofs__status="pending"), distinct=True),
                approved_proofs=Count("proofs", filter=Q(proofs__status="approved"), distinct=True),
            )
            .order_by("-created_at")
        )
        if s := request.query_params.get("status"):
            qs = qs.filter(status=s)
        if pm := request.query_params.get("payment_method"):
            qs = qs.filter(payment_method=pm)
        if q := (request.query_params.get("q") or "").strip():
            cond = (
                Q(customer__phone__icontains=q)
                | Q(customer__name__icontains=q)
            )
            num = q.lstrip("#")
            if num.isdigit():
                cond |= Q(number=int(num))
            qs = qs.filter(cond)
        if "page" in request.query_params:
            items, meta = paginate_qs(request, qs, default_size=20, max_size=100)
            return Response({**meta, "results": [_order_summary(o) for o in items]})
        return Response([_order_summary(o) for o in qs[:150]])


class PaymentQueue(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = PaymentProof.objects.filter(status=request.query_params.get("status", "pending")).order_by("uploaded_at")
        return Response([{"id": p.id, "order_id": p.order_id, "image_key": p.image_key,
                          "amount": p.amount_claimed, "uploaded_at": p.uploaded_at} for p in qs])


class OrderStatus(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        order = Order.objects.filter(pk=pk).first()
        if not order:
            return Response({"detail": "الأوردر غير موجود"}, status=404)
        to = str(request.data.get("to", "")).strip()
        note = str(request.data.get("note", "")).strip()[:300]
        tracking_no = str(request.data.get("tracking_no", "")).strip()[:80]
        if tracking_no:
            order.tracking_no = tracking_no
            order.save(update_fields=["tracking_no"])
        if to == "shipped" and tracking_no and not note:
            note = f"رقم التتبع: {tracking_no}"
        try:
            updated = move(order, to, actor="admin", note=note)
        except (InvalidTransition, KeyError) as e:
            return Response({"detail": f"انتقال حالة غير مسموح: {e}"}, status=400)
        return Response({"ok": True, "status": updated.status, "tracking_no": updated.tracking_no})


class VariantStock(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        manual_adjust(pk, int(request.data["delta"]), request.data.get("note", ""), request.user.username)
        return Response({"ok": True})
