from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.services.stock import manual_adjust
from apps.orders.models import Order
from apps.orders.services.transitions import InvalidTransition, move
from apps.payments.models import PaymentProof


class OrderList(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = Order.objects.select_related("customer")
        if s := request.query_params.get("status"):
            qs = qs.filter(status=s)
        if q := request.query_params.get("q"):
            qs = qs.filter(customer__phone__icontains=q)
        return Response([{"id": o.id, "number": o.number, "status": o.status, "total": o.total,
                          "phone": o.customer.phone, "created_at": o.created_at} for o in qs[:100]])


class PaymentQueue(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = PaymentProof.objects.filter(status=request.query_params.get("status", "pending")).order_by("uploaded_at")
        return Response([{"id": p.id, "order_id": p.order_id, "image_key": p.image_key,
                          "amount": p.amount_claimed, "uploaded_at": p.uploaded_at} for p in qs])


class OrderStatus(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        try:
            move(Order.objects.get(pk=pk), request.data["to"], actor="admin")
        except InvalidTransition as e:
            return Response({"detail": str(e)}, status=400)
        return Response({"ok": True})


class VariantStock(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        manual_adjust(pk, int(request.data["delta"]), request.data.get("note", ""), request.user.username)
        return Response({"ok": True})

