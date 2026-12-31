from django.db import models


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "بانتظار العربون/التأكيد"
        PAID = "paid", "تم تأكيد الدفع"
        READY = "ready", "جاهز للشحن"
        SHIPPED = "shipped", "اتشحن"
        DELIVERED = "delivered", "اتسلم"
        CANCELLED = "cancelled", "ملغي"
        RETURNED = "returned", "مرتجع"

    class PaymentMethod(models.TextChoices):
        VODAFONE_CASH = "vodafone_cash"
        INSTAPAY = "instapay"
        COD = "cod"

    number = models.PositiveIntegerField(unique=True, db_index=True)
    customer = models.ForeignKey("customers.Customer", on_delete=models.PROTECT, related_name="orders")
    address_snapshot = models.JSONField()
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    discount_total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    coupon_code = models.CharField(max_length=40, blank=True)
    shipping = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    deposit_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2)
    amount_due_on_delivery = models.DecimalField(max_digits=10, decimal_places=2)
    payment_method = models.CharField(max_length=20, choices=PaymentMethod.choices)
    payment_reference = models.CharField(max_length=100, blank=True)
    customer_note = models.CharField(max_length=500, blank=True)
    is_first_order = models.BooleanField(default=False)  # snapshot وقت الإنشاء
    idempotency_key = models.CharField(max_length=80, null=True, blank=True, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    confirmed_at = models.DateTimeField(null=True, blank=True)
    shipped_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)
    tracking_no = models.CharField(max_length=80, blank=True)

    @property
    def contact_phone(self) -> str:
        """رقم التواصل للأوردر: اللي اتكتب وقت الشراء، وإلا رقم العميل المحفوظ."""
        from apps.accounts.views import normalize_phone

        snap = self.address_snapshot or {}
        raw = str(snap.get("recipient_phone") or "").strip() or self.customer.phone
        return normalize_phone(raw) if raw else ""

    class Meta:
        indexes = [
            models.Index(fields=["customer", "created_at"]),
            models.Index(fields=["status", "created_at"]),
        ]
        ordering = ["-created_at"]


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    variant = models.ForeignKey("catalog.Variant", on_delete=models.PROTECT, related_name="+")
    name_snapshot = models.CharField(max_length=200)
    variant_snapshot = models.CharField(max_length=80)  # "بيج / L"
    original_unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    promotion = models.ForeignKey(
        "promotions.Promotion", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    promotion_name = models.CharField(max_length=160, blank=True)
    # القطعة المجانية: سطر لوحده بسعر 0 عشان المخزون والمرتجع يتحسبوا صح
    is_gift = models.BooleanField(default=False)
    qty = models.PositiveIntegerField()
    line_total = models.DecimalField(max_digits=10, decimal_places=2)


class OrderEvent(models.Model):
    class Actor(models.TextChoices):
        SYSTEM = "system"
        ADMIN = "admin"
        CUSTOMER = "customer"

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="events")
    from_status = models.CharField(max_length=12, blank=True)
    to_status = models.CharField(max_length=12)
    actor = models.CharField(max_length=10, choices=Actor.choices, default=Actor.SYSTEM)
    note = models.CharField(max_length=300, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]
