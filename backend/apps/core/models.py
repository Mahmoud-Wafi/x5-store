from django.db import models


class StoreSettings(models.Model):
    """إعدادات المحل (صف واحد). بتتعدل من الداشبورد، مش ثابتة في الكود."""

    deposit_min = models.PositiveIntegerField(default=50)  # ج.م
    deposit_percent = models.PositiveIntegerField(default=10)
    pending_expiry_hours = models.PositiveIntegerField(default=24)
    pending_reminder_hours_before = models.PositiveIntegerField(default=1)
    max_cart_discount_percent = models.PositiveIntegerField(default=80)
    reject_below_cost = models.BooleanField(
        default=False, help_text="لو true يرفض العرض تحت التكلفة، لو false يقصه."
    )
    max_bundles_per_order = models.PositiveIntegerField(default=5)
    # بيانات التحويل اللي بتظهر للعميل في صفحة الأوردر (بتتعدل من الداشبورد)
    instapay_handle = models.CharField(max_length=80, blank=True)
    vodafone_cash_number = models.CharField(max_length=20, blank=True)

    class Meta:
        verbose_name_plural = "store settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj
