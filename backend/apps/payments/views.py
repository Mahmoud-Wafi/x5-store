from django.utils import timezone
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAdminUser

from apps.core.storage import save_private_image
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.orders.models import Order
from apps.orders.services.transitions import move

from .models import PaymentProof


class ProofUpload(APIView):
    """multipart: image + amount_claimed + reference_no + sender_phone."""
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, number):
        order = Order.objects.filter(number=number, customer_id=request.session.get("customer_id")).first()
        if not order:
            return Response(status=404)
        image = request.FILES.get("image")
        if not image or image.size > 8 * 1024 * 1024:
            return Response({"detail": "ابعت صورة أقل من 8MB"}, status=400)
        try:
            key = save_private_image(image)
        except Exception:
            return Response({"detail": "الصورة مش سليمة"}, status=400)
        proof = PaymentProof.objects.create(
            order=order, image_key=key,
            amount_claimed=request.data.get("amount_claimed") or None,
            reference_no=request.data.get("reference_no", ""),
            sender_phone=request.data.get("sender_phone", ""),
        )
        return Response({"id": proof.id}, status=201)


class ConfirmPayment(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        proof = PaymentProof.objects.select_related("order").get(pk=request.data["proof_id"], order_id=pk)
        proof.status, proof.reviewed_by, proof.reviewed_at = "approved", request.user.username, timezone.now()
        proof.save()
        move(proof.order, "paid", actor="admin")
        return Response({"ok": True})


class RejectPayment(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        proof = PaymentProof.objects.get(pk=request.data["proof_id"], order_id=pk)
        proof.status, proof.reviewed_by, proof.reviewed_at = "rejected", request.user.username, timezone.now()
        proof.reject_reason = request.data.get("reason", "")
        proof.save()
        return Response({"ok": True})
