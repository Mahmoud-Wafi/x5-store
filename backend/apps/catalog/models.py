from django.contrib.postgres.indexes import GinIndex
from django.contrib.postgres.search import SearchVectorField
from django.db import models
from django.db.models import F, Q


class Collection(models.Model):
    class Kind(models.TextChoices):
        MEN = "men", "رجالي"
        KIDS = "kids", "أطفال"
        UNISEX = "unisex", "يونيسكس"

    slug = models.SlugField(unique=True, allow_unicode=True)
    name_ar = models.CharField(max_length=120)
    name_en = models.CharField(max_length=120, blank=True)
    kind = models.CharField(max_length=10, choices=Kind.choices, default=Kind.UNISEX)
    hero_image = models.CharField(max_length=500, blank=True)
    sort = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["sort", "id"]

    def __str__(self):
        return self.name_ar


class Color(models.Model):
    name_ar = models.CharField(max_length=60)
    slug = models.SlugField(unique=True, allow_unicode=True)
    hex = models.CharField(max_length=7)

    def __str__(self):
        return self.name_ar


class Size(models.Model):
    class Kind(models.TextChoices):
        ADULT = "adult", "كبار"
        KIDS = "kids", "أطفال"

    label = models.CharField(max_length=20)
    kind = models.CharField(max_length=10, choices=Kind.choices)
    sort = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["kind", "sort"]
        constraints = [models.UniqueConstraint(fields=["label", "kind"], name="uniq_size_label_kind")]

    def __str__(self):
        return self.label


class Product(models.Model):
    slug = models.SlugField(unique=True, allow_unicode=True, max_length=200)
    name_ar = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    collection = models.ForeignKey(Collection, on_delete=models.PROTECT, related_name="products")
    category = models.CharField(max_length=80, blank=True)
    gender = models.CharField(max_length=10, choices=Collection.Kind.choices, default="unisex")
    # السعر الأصلي مش بيتلمس. الخصم بيتحسب على السيرفر وقت الأوردر.
    base_price = models.DecimalField(max_digits=10, decimal_places=2)
    sale_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    sale_start = models.DateTimeField(null=True, blank=True)
    sale_end = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    search_vector = SearchVectorField(null=True, editable=False)

    class Meta:
        indexes = [
            models.Index(fields=["is_active", "collection"], name="product_active_coll_idx"),
            GinIndex(fields=["search_vector"], name="product_search_gin"),
            GinIndex(
                fields=["name_ar"], name="product_name_trgm", opclasses=["gin_trgm_ops"]
            ),
        ]

    def __str__(self):
        return self.name_ar


class Variant(models.Model):
    """أهم جدول: منتج × لون × مقاس. المتاح = stock_qty - reserved_qty."""

    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="variants")
    color = models.ForeignKey(Color, on_delete=models.PROTECT)
    size = models.ForeignKey(Size, on_delete=models.PROTECT)
    sku = models.CharField(max_length=64, unique=True)
    price_override = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    cost_price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    stock_qty = models.PositiveIntegerField(default=0)
    reserved_qty = models.PositiveIntegerField(default=0)
    low_stock_threshold = models.PositiveIntegerField(default=3)
    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["product", "color", "size"], name="uniq_product_color_size"
            ),
            models.CheckConstraint(
                condition=Q(reserved_qty__lte=F("stock_qty")), name="reserved_lte_stock"
            ),
        ]

    @property
    def available(self) -> int:
        return self.stock_qty - self.reserved_qty

    def __str__(self):
        return f"{self.product} / {self.color} / {self.size}"


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    variant = models.ForeignKey(
        Variant, on_delete=models.CASCADE, null=True, blank=True, related_name="images"
    )
    url = models.CharField(max_length=500)
    # المقاسات التلاتة (webp). url = 800 للتوافق مع الـAPI القديم
    url_400 = models.CharField(max_length=500, blank=True)
    url_800 = models.CharField(max_length=500, blank=True)
    url_1600 = models.CharField(max_length=500, blank=True)
    alt = models.CharField(max_length=200, blank=True)
    sort = models.PositiveIntegerField(default=0)
    width = models.PositiveIntegerField(default=0)
    height = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["sort", "id"]


class StockMovement(models.Model):
    """سجل ما بيتعدلش. أي تغيير في المخزون بيسيب صف هنا."""

    class Reason(models.TextChoices):
        ORDER_RESERVED = "order_reserved"
        ORDER_RELEASED = "order_released"
        SOLD = "sold"
        MANUAL = "manual"

    variant = models.ForeignKey(Variant, on_delete=models.PROTECT, related_name="movements")
    delta = models.IntegerField()
    reason = models.CharField(max_length=20, choices=Reason.choices)
    order = models.ForeignKey(
        "orders.Order", on_delete=models.SET_NULL, null=True, blank=True, related_name="+"
    )
    note = models.CharField(max_length=300, blank=True)
    created_by = models.CharField(max_length=80, default="system")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class Banner(models.Model):
    """سلايد في الهيرو. المنتجات بتتجاب أوتوماتيك حسب `source` أو تتحدد يدويًا."""

    class Source(models.TextChoices):
        MANUAL = "manual", "منتجات بإيدي"
        COLLECTION = "collection", "كوليكشن"
        NEW_ARRIVALS = "new", "وصل حديثًا"
        ON_SALE = "sale", "عليه خصم"
        BEST_SELLERS = "best", "الأكثر مبيعًا"

    title = models.CharField(max_length=160)
    subtitle = models.CharField(max_length=240, blank=True)
    cta_text = models.CharField(max_length=60, blank=True, default="تسوق الآن")
    cta_link = models.CharField(max_length=300, blank=True, default="/")
    image = models.CharField(max_length=500, blank=True)  # خلفية اختيارية
    source = models.CharField(max_length=12, choices=Source.choices, default=Source.NEW_ARRIVALS)
    collection = models.ForeignKey(Collection, on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    products = models.ManyToManyField(Product, blank=True, related_name="+")
    max_products = models.PositiveIntegerField(default=6)
    sort = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    start_at = models.DateTimeField(null=True, blank=True)
    end_at = models.DateTimeField(null=True, blank=True)
    autoplay_seconds = models.PositiveIntegerField(default=5)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["sort", "id"]

    def __str__(self):
        return self.title
