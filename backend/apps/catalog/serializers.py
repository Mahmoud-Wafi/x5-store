from rest_framework import serializers

from apps.core.media import absolutize

from .models import Collection, Color, Product, ProductImage, Size, Variant


class ColorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Color
        fields = ["id", "name_ar", "slug", "hex"]


class SizeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Size
        fields = ["id", "label", "kind", "sort"]


class ImageSerializer(serializers.ModelSerializer):
    """كل الروابط كاملة (absolute). url_400/800/1600 للـsrcset، وurl للتوافق."""

    class Meta:
        model = ProductImage
        fields = ["url", "url_400", "url_800", "url_1600", "alt", "width", "height", "variant_id"]

    def to_representation(self, obj):
        data = super().to_representation(obj)
        req = self.context.get("request")
        for k in ("url", "url_400", "url_800", "url_1600"):
            data[k] = absolutize(data[k], req)
        # صور قديمة من غير المقاسات: نرجع للـurl الأساسي
        for k in ("url_400", "url_800", "url_1600"):
            data[k] = data[k] or data["url"]
        return data


class VariantSerializer(serializers.ModelSerializer):
    color = ColorSerializer()
    size = SizeSerializer()
    available = serializers.IntegerField(read_only=True)

    class Meta:
        model = Variant
        fields = ["id", "sku", "color", "size", "price_override", "available"]


class ProductListSerializer(serializers.ModelSerializer):
    cover = serializers.SerializerMethodField()
    hover = serializers.SerializerMethodField()
    colors = serializers.SerializerMethodField()
    badges = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["id", "slug", "name_ar", "base_price", "sale_price", "cover", "hover", "colors", "badges"]

    def get_hover(self, obj):
        """الصورة التانية (للـhover على الكارت). null لو المنتج صورة واحدة."""
        imgs = list(obj.images.all())
        return ImageSerializer(imgs[1], context=self.context).data if len(imgs) > 1 else None

    def get_colors(self, obj):
        """ألوان الـvariants الفعّالة بدون تكرار، بالترتيب (لدواير الألوان على الكارت)."""
        seen, out = set(), []
        for v in obj.variants.all():
            if v.is_active and v.color_id not in seen:
                seen.add(v.color_id)
                out.append({"slug": v.color.slug, "name_ar": v.color.name_ar, "hex": v.color.hex})
        return out

    def get_cover(self, obj):
        imgs = list(obj.images.all())  # prefetch (مفيش query إضافي)
        return ImageSerializer(imgs[0], context=self.context).data if imgs else None

    def get_badges(self, obj):
        return self.context.get("badges", {}).get(obj.id, [])


class ProductDetailSerializer(serializers.ModelSerializer):
    variants = VariantSerializer(many=True)
    images = ImageSerializer(many=True)
    collection = serializers.SlugRelatedField(slug_field="slug", read_only=True)
    badges = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["id", "slug", "name_ar", "description", "collection", "category", "gender",
                  "base_price", "sale_price", "sale_start", "sale_end", "variants", "images", "badges"]

    def get_badges(self, obj):
        return self.context.get("badges", {}).get(obj.id, [])


class CollectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Collection
        fields = ["id", "slug", "name_ar", "name_en", "kind", "hero_image"]

    def to_representation(self, obj):
        data = super().to_representation(obj)
        data["hero_image"] = absolutize(data["hero_image"], self.context.get("request"))
        return data
