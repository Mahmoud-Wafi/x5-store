from django.db import models


class PaymentProof(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending"
        APPROVED = "approved"
        REJECTED = "rejected"

    order = models.ForeignKey("orders.Order", on_delete=models.CASCADE, related_name="proofs")
    image_key = models.CharField(max_length=300)
    amount_claimed = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    reference_no = models.CharField(max_length=100, blank=True)
    sender_phone = models.CharField(max_length=16, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING)
    reviewed_by = models.CharField(max_length=80, blank=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reject_reason = models.CharField(max_length=300, blank=True)

    class Meta:
        indexes = [models.Index(fields=["status", "uploaded_at"])]
