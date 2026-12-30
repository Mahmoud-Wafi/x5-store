from django.db import transaction
from django.utils import timezone
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.storage import save_private_image
from apps.orders.models import Order, OrderEvent
from apps.orders.services.transitions import InvalidTransition, move

from .models import PaymentProof


class ProofUpload(APIView):
    """multipart: image + amount_claimed + reference_no + sender_phone."""
    parser_classes = [MultiPartParser, FormParser]
    throttle_scope = "proof_upload"

    def post(self, request, number):
        order = Order.objects.filter(number=number, customer_id=request.session.get("customer_id")).first()
        if not order:
            return Response(status=404)
        if order.status != Order.Status.PENDING:
            return Response({"detail": "لا يمكن رفع إثبات دفع بعد تأكيد أو إلغاء الطلب"}, status=400)
        image = request.FILES.get("image")
        if not image or image.size > 8 * 1024 * 1024:
            return Response({"detail": "ابعت صورة أقل من 8MB"}, status=400)
        try:
            key = save_private_image(image)
        except ValueError as e:
            return Response({"detail": str(e)}, status=400)
        except Exception:
            return Response({"detail": "الصورة مش سليمة"}, status=400)
        proof = PaymentProof.objects.create(
            order=order, image_key=key,
            amount_claimed=request.data.get("amount_claimed") or None,
            reference_no=str(request.data.get("reference_no", ""))[:100],
            sender_phone=str(request.data.get("sender_phone", ""))[:16],
        )
        return Response({"id": proof.id, "status": proof.status}, status=201)


class ConfirmPayment(APIView):
    permission_classes = [IsAdminUser]

    @transaction.atomic
    def post(self, request, pk):
        proof_id = request.data.get("proof_id")
        if not proof_id:
            return Response({"detail": "proof_id مطلوب"}, status=400)
        proof = (
            PaymentProof.objects.select_for_update()
            .select_related("order")
            .filter(pk=proof_id, order_id=pk)
            .first()
        )
        if not proof:
            return Response({"detail": "إثبات الدفع غير موجود"}, status=404)
        if proof.status != PaymentProof.Status.PENDING:
            return Response({"detail": "إثبات الدفع تمّت مراجعته بالفعل"}, status=400)

        order = proof.order
        if order.status != Order.Status.PENDING:
            return Response(
                {"detail": f"لا يمكن تأكيد الدفع لأن حالة الطلب الحالية هي «{order.get_status_display()}»"},
                status=400,
            )

        now = timezone.now()
        proof.status = PaymentProof.Status.APPROVED
        proof.reviewed_by = request.user.username
        proof.reviewed_at = now
        proof.reject_reason = ""
        proof.save(update_fields=["status", "reviewed_by", "reviewed_at", "reject_reason"])

        note_parts = [f"تم تأكيد التحويل #{proof.id} بواسطة {request.user.username}"]
        if proof.reference_no:
            note_parts.append(f"مرجع: {proof.reference_no}")
        if proof.amount_claimed is not None:
            note_parts.append(f"مبلغ: {proof.amount_claimed}")

        try:
            updated = move(order, "paid", actor="admin", note=" · ".join(note_parts))
        except InvalidTransition as e:
            return Response({"detail": str(e)}, status=400)

        return Response({"ok": True, "proof_status": proof.status, "order_status": updated.status})


class RejectPayment(APIView):
    permission_classes = [IsAdminUser]

    @transaction.atomic
    def post(self, request, pk):
        proof_id = request.data.get("proof_id")
        if not proof_id:
            return Response({"detail": "proof_id مطلوب"}, status=400)
        reason = str(request.data.get("reason", "")).strip()
        if not reason:
            return Response({"detail": "سبب الرفض مطلوب"}, status=400)

        proof = (
            PaymentProof.objects.select_for_update()
            .select_related("order")
            .filter(pk=proof_id, order_id=pk)
            .first()
        )
        if not proof:
            return Response({"detail": "إثبات الدفع غير موجود"}, status=404)
        if proof.status != PaymentProof.Status.PENDING:
            return Response({"detail": "إثبات الدفع تمّت مراجعته بالفعل"}, status=400)

        now = timezone.now()
        proof.status = PaymentProof.Status.REJECTED
        proof.reviewed_by = request.user.username
        proof.reviewed_at = now
        proof.reject_reason = reason[:300]
        proof.save(update_fields=["status", "reviewed_by", "reviewed_at", "reject_reason"])

        OrderEvent.objects.create(
            order=proof.order,
            from_status=proof.order.status,
            to_status=proof.order.status,
            actor="admin",
            note=f"تم رفض التحويل #{proof.id} بواسطة {request.user.username} · السبب: {proof.reject_reason}",
        )
        return Response({"ok": True, "proof_status": proof.status, "order_status": proof.order.status})
