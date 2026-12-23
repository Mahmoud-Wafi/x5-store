from django.contrib import admin

from .models import Collection, Color, Product, ProductImage, Size, StockMovement, Variant


class VariantInline(admin.TabularInline):
    model = Variant
    extra = 0


class ImageInline(admin.TabularInline):
    model = ProductImage
    extra = 0


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name_ar", "collection", "base_price", "sale_price", "is_active")
    search_fields = ("name_ar", "slug")
    inlines = [VariantInline, ImageInline]


admin.site.register([Collection, Color, Size, StockMovement])
