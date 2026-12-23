from django.db import models


class Promotion(models.Model):
    class Type(models.TextChoices):
        PERCENTAGE = "percentage", "نسبة"
        FIXED_AMOUNT = "fixed_amount", "مبلغ ثابت"
        BUY_X_GET_Y = "buy_x_get_y", "اشتري X وخد Y"
        BUNDLE = "bundle", "باندل (7 بسعر 2)"

    class Scope(models.TextChoices):
        STORE = "store"
        COLLECTION = "collection"
        PRODUCT = "product"
        VARIANT = "variant"

    name = models.CharField(max_length=160)
    slug = models.SlugField(allow_unicode=True, unique=True)
    is_active = models.BooleanField(default=True)
    type = models.CharField(max_length=20, choices=Type.choices)
    value = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    scope = models.CharField(max_length=12, choices=Scope.choices, default=Scope.STORE)
    scope_ids = models.JSONField(default=list, blank=True)  # فاضية = كل المتجر
    min_subtotal = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    coupon_code = models.CharField(max_length=40, null=True, blank=True, unique=True)
    start_at = models.DateTimeField()
    end_at = models.DateTimeField()
    max_discount_amount = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    max_uses = models.PositiveIntegerField(null=True, blank=True)
    max_uses_per_customer = models.PositiveIntegerField(null=True, blank=True)
    used_count = models.PositiveIntegerField(default=0)
    priority = models.IntegerField(default=0)  # الأكبر يتقدم
    stackable = models.BooleanField(default=False)
    # buy_x_get_y
    buy_qty = models.PositiveIntegerField(null=True, blank=True)
    get_qty = models.PositiveIntegerField(null=True, blank=True)
    get_discount_pct = models.PositiveIntegerField(null=True, blank=True)
    # bundle: bundle_qty قطعة، بيدفع تمن bundle_pay
    bundle_qty = models.PositiveIntegerField(null=True, blank=True)
    bundle_pay = models.PositiveIntegerField(null=True, blank=True)
    max_bundles_per_order = models.PositiveIntegerField(default=5)
    created_by = models.CharField(max_length=80, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=["is_active", "start_at", "end_at"])]

    def __str__(self):
        return self.name


class PromotionRedemption(models.Model):
    promotion = models.ForeignKey(Promotion, on_delete=models.PROTECT, related_name="redemptions")
    order = models.ForeignKey("orders.Order", on_delete=models.CASCADE, related_name="+")
    customer = models.ForeignKey("customers.Customer", on_delete=models.PROTECT, related_name="+")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    created_at = models.DateTimeField(auto_now_add=True)
