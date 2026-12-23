import random

from django.core.management.base import BaseCommand

from apps.catalog.models import Banner, Collection, Color, Product, Size, Variant
from apps.shipping.models import ShippingRate


class Command(BaseCommand):
    help = "20 منتج تجريبي + ألوان ومقاسات + شحن"

    def handle(self, *args, **opts):
        colors = [Color.objects.get_or_create(slug=s, defaults={"name_ar": n, "hex": h})[0]
                  for s, n, h in [("beige", "بيج", "#D9C3A0"), ("black", "أسود", "#111111"),
                                  ("olive", "زيتي", "#6B7048")]]
        sizes = [Size.objects.get_or_create(label=l, kind="adult", defaults={"sort": i})[0]
                 for i, l in enumerate(["S", "M", "L", "XL", "2XL"])]
        winter, _ = Collection.objects.get_or_create(slug="winter", defaults={"name_ar": "كوليكشن الشتاء", "kind": "men"})
        summer, _ = Collection.objects.get_or_create(slug="summer", defaults={"name_ar": "كوليكشن الصيف", "kind": "men"})
        for i in range(1, 21):
            p, created = Product.objects.get_or_create(
                slug=f"demo-{i}",
                defaults={"name_ar": f"منتج تجريبي {i}", "collection": winter if i % 2 else summer,
                          "base_price": random.choice([300, 450, 650, 950]), "gender": "men"})
            if created:
                for c in colors:
                    for s in sizes:
                        Variant.objects.create(product=p, color=c, size=s, sku=f"demo-{i}-{c.slug}-{s.label}",
                                               stock_qty=random.randint(0, 12),
                                               cost_price=p.base_price * 0.5)
        for g, price in [("القاهرة", 50), ("الجيزة", 50), ("الإسكندرية", 65)]:
            ShippingRate.objects.get_or_create(governorate=g, defaults={"price": price})
        # سعر مخفض على 4 منتجات عشان بانر التخفيضات يظهر
        for p in Product.objects.filter(slug__in=["demo-1", "demo-2", "demo-3", "demo-4"]):
            p.sale_price = (p.base_price * 7 / 10).quantize(p.base_price)
            p.save()
        if not Banner.objects.exists():
            Banner.objects.create(title="وصل حديثًا", subtitle="أحدث قطع الموسم", source="new", sort=1)
            Banner.objects.create(title="تخفيضات الشتاء", subtitle="خصومات لفترة محدودة", source="sale", sort=2,
                                  cta_link="/?sort=price_asc")
            Banner.objects.create(title="كوليكشن الشتاء", subtitle="دفا وستايل", source="collection",
                                  collection=winter, cta_link="/collections/winter", sort=3)
        self.stdout.write("تمام: 20 منتج + 3 بانرات جاهزين")
