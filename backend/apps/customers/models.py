from django.db import models


class Address(models.Model):
    customer = models.ForeignKey("Customer", on_delete=models.CASCADE, related_name="addresses")
    governorate = models.CharField(max_length=60)
    city = models.CharField(max_length=80)
    area = models.CharField(max_length=80, blank=True)
    street = models.CharField(max_length=200)
    building = models.CharField(max_length=60, blank=True)
    landmark = models.CharField(max_length=200, blank=True)
    notes = models.CharField(max_length=300, blank=True)


class Customer(models.Model):
    """العميل = حساب جوجل (email + google_sub). الموبايل رقم تواصل بيتسجّل وقت الشراء (مش هوية)."""

    email = models.EmailField(unique=True, null=True, blank=True)
    google_sub = models.CharField(max_length=64, unique=True, null=True, blank=True)
    phone = models.CharField(max_length=16, blank=True, default="", db_index=True)
    name = models.CharField(max_length=120, blank=True)
    default_address = models.ForeignKey(
        Address, on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    # بيزيد بس لما الأوردر يوصل delivered
    orders_completed_count = models.PositiveIntegerField(default=0)
    is_verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.email or self.phone or f"customer#{self.pk}"


class WishlistItem(models.Model):
    """المفضلة المحفوظة على السيرفر للعميل المسجّل. بنخزّن المنتج بس، والسعر بيتجاب طازة من الكتالوج."""

    customer = models.ForeignKey(Customer, on_delete=models.CASCADE, related_name="wishlist")
    product = models.ForeignKey("catalog.Product", on_delete=models.CASCADE, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["customer", "product"], name="uniq_wishlist_customer_product")]
        ordering = ["-created_at", "-id"]


class SavedCart(models.Model):
    """سلة العميل المسجّل (لنفس السلة من أي جهاز). بنخزّن المتغيّر والكمية وبيانات العرض بس، والسعر بيتحسب في الباك."""

    customer = models.OneToOneField(Customer, on_delete=models.CASCADE, related_name="saved_cart")
    items = models.JSONField(default=list)
    coupon = models.CharField(max_length=40, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
