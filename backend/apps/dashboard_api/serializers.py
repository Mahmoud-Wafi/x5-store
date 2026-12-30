from django.utils.text import slugify
from rest_framework import serializers

from apps.core.media import absolutize

from apps.catalog.models import Banner, Collection, Color, Product, ProductImage, Size, Variant
from apps.catalog.services import stock
from apps.core.models import StoreSettings
from apps.customers.models import Customer
from apps.promotions.models import Promotion
from apps.shipping.models import ShippingRate


class AdminVariantSerializer(serializers.ModelSerializer):
    color_name = serializers.CharField(source="color.name_ar", read_only=True)
    size_label = serializers.CharField(source="size.label", read_only=True)
    product_name = serializers.CharField(source="product.name_ar", read_only=True)
    available = serializers.IntegerField(read_only=True)

    class Meta:
        model = Variant
        fields = ["id", "product", "product_name", "color", "color_name", "size", "size_label", "sku",
                  "price_override", "cost_price", "stock_qty", "reserved_qty", "available",
                  "low_stock_threshold", "is_active"]
        read_only_fields = ["stock_qty", "reserved_qty", "product"]  # المخزون بيتغير من endpoint المخزون بس


class AdminImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "url", "url_400", "url_800", "url_1600", "alt", "sort", "width", "height", "variant"]

    def to_representation(self, obj):
        data = super().to_representation(obj)
        req = self.context.get("request")
        for k in ("url", "url_400", "url_800", "url_1600"):
            data[k] = absolutize(data[k], req)
        for k in ("url_400", "url_800", "url_1600"):
            data[k] = data[k] or data["url"]
        return data


class VariantInput(serializers.Serializer):
    color = serializers.PrimaryKeyRelatedField(queryset=Color.objects.all())
    size = serializers.PrimaryKeyRelatedField(queryset=Size.objects.all())
    sku = serializers.CharField(required=False, allow_blank=True)
    stock_qty = serializers.IntegerField(required=False, min_value=0, default=0)
    cost_price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, default=0)
    price_override = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, allow_null=True)
    low_stock_threshold = serializers.IntegerField(required=False, default=3)


class AdminProductSerializer(serializers.ModelSerializer):
    variants = AdminVariantSerializer(many=True, read_only=True)
    images = AdminImageSerializer(many=True, read_only=True)
    variants_input = VariantInput(many=True, write_only=True, required=False)
    slug = serializers.SlugField(required=False, allow_unicode=True)

    class Meta:
        model = Product
        fields = ["id", "slug", "name_ar", "description", "collection", "category", "gender", "base_price",
                  "sale_price", "sale_start", "sale_end", "is_active", "created_at", "variants", "images",
                  "variants_input"]

    def _sync_variants(self, product, rows, creating):
        for r in rows:
            v, made = Variant.objects.get_or_create(
                product=product, color=r["color"], size=r["size"],
                defaults={"sku": r.get("sku") or f"{product.slug}-{r['color'].slug}-{r['size'].label}",
                          "stock_qty": r.get("stock_qty", 0) if creating else 0,
                          "cost_price": r.get("cost_price", 0), "price_override": r.get("price_override"),
                          "low_stock_threshold": r.get("low_stock_threshold", 3)})
            if not made:
                for k in ("cost_price", "price_override", "low_stock_threshold"):
                    if k in r:
                        setattr(v, k, r[k])
                v.save()
            # الكمية الابتدائية للـvariant الجديد بس؛ التعديل بعدها من المخزون وبيسيب StockMovement
            if made and not creating and r.get("stock_qty"):
                stock.manual_adjust(v.id, r["stock_qty"], "رصيد ابتدائي")
            elif made and creating and r.get("stock_qty"):
                from apps.catalog.models import StockMovement
                StockMovement.objects.create(variant=v, delta=r["stock_qty"], reason="manual", note="رصيد ابتدائي")

    def create(self, data):
        rows = data.pop("variants_input", [])
        if not data.get("slug"):
            data["slug"] = slugify(data["name_ar"], allow_unicode=True) or "product"
            base, n = data["slug"], 1
            while Product.objects.filter(slug=data["slug"]).exists():
                n += 1
                data["slug"] = f"{base}-{n}"
        p = super().create(data)
        self._sync_variants(p, rows, creating=True)
        return p

    def update(self, inst, data):
        rows = data.pop("variants_input", None)
        p = super().update(inst, data)
        if rows is not None:
            self._sync_variants(p, rows, creating=False)
        from apps.catalog.cache_utils import invalidate_facet_cache
        invalidate_facet_cache()
        return p


class CollectionAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Collection
        fields = "__all__"


class ColorAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Color
        fields = "__all__"


class SizeAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Size
        fields = "__all__"


class PromotionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Promotion
        fields = "__all__"
        read_only_fields = ["used_count", "created_by", "created_at"]
        extra_kwargs = {"slug": {"required": False, "allow_blank": True}}

    def create(self, data):
        if not data.get("slug"):
            max_len = Promotion._meta.get_field("slug").max_length
            base = (slugify(data.get("name", ""), allow_unicode=True) or "promo")[:max_len].rstrip("-") or "promo"
            slug, n = base, 1
            while Promotion.objects.filter(slug=slug).exists():
                n += 1
                suffix = f"-{n}"
                slug = f"{base[:max_len - len(suffix)].rstrip('-') or 'promo'}{suffix}"
            data["slug"] = slug
        return super().create(data)

    def validate(self, d):
        t = d.get("type", getattr(self.instance, "type", None))
        g = lambda k: d.get(k, getattr(self.instance, k, None))
        if g("end_at") and g("start_at") and g("end_at") <= g("start_at"):
            raise serializers.ValidationError("تاريخ النهاية لازم يكون بعد البداية")
        if t == "bundle":
            bq, bp = g("bundle_qty"), g("bundle_pay")
            if not bq or not bp or bp >= bq:
                raise serializers.ValidationError("الباندل: عدد القطع لازم يكون أكبر من عدد اللي بيدفع تمنهم")
        if t == "percentage" and not (0 < (g("value") or 0) <= 100):
            raise serializers.ValidationError("النسبة بين 1 و100")
        if t == "buy_x_get_y" and not (g("buy_qty") and g("get_qty")):
            raise serializers.ValidationError("buy_qty و get_qty مطلوبين")
        return d


class BannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Banner
        fields = "__all__"


class SettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = StoreSettings
        exclude = ["id"]


class CustomerAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Customer
        fields = ["id", "phone", "name", "orders_completed_count", "is_verified", "created_at"]


class ShippingRateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShippingRate
        fields = "__all__"
