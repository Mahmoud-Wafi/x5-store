from rest_framework import serializers

from .models import Collection, Color, Product, ProductImage, Size, Variant


class ColorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Color
        fields = ["id", "name_ar", "slug", "hex"]


class SizeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Size
        fields = ["id", "label", "kind"]


class ImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["url", "alt", "width", "height", "variant_id"]


class VariantSerializer(serializers.ModelSerializer):
    color = ColorSerializer()
    size = SizeSerializer()
    available = serializers.IntegerField(read_only=True)

    class Meta:
        model = Variant
        fields = ["id", "sku", "color", "size", "price_override", "available"]


class ProductListSerializer(serializers.ModelSerializer):
    cover = serializers.SerializerMethodField()
    badges = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["id", "slug", "name_ar", "base_price", "sale_price", "cover", "badges"]

    def get_cover(self, obj):
        imgs = list(obj.images.all())  # prefetch (مفيش query إضافي)
        return ImageSerializer(imgs[0]).data if imgs else None

    def get_badges(self, obj):
        return self.context.get("badges", {}).get(obj.id, [])


class ProductDetailSerializer(serializers.ModelSerializer):
    variants = VariantSerializer(many=True)
    images = ImageSerializer(many=True)
    collection = serializers.SlugRelatedField(slug_field="slug", read_only=True)

    class Meta:
        model = Product
        fields = ["id", "slug", "name_ar", "description", "collection", "category", "gender",
                  "base_price", "sale_price", "sale_start", "sale_end", "variants", "images"]


class CollectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Collection
        fields = ["id", "slug", "name_ar", "name_en", "kind", "hero_image"]
