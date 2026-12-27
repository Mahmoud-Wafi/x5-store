import csv
from decimal import Decimal
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.db.models import ProtectedError
from django.utils.text import slugify

from apps.catalog.models import Collection, Color, Product, ProductImage, Size, StockMovement, Variant
from apps.core.storage import save_product_image
from apps.shipping.models import ShippingRate

from .seed_demo import GOVS

ROOT = Path(__file__).resolve().parents[5] / "docs" / "catalog"
HEX = {"أسود": "#1B1B1F", "أبيض": "#F2F2F0", "بيج": "#D9C3A0", "رمادي": "#8C8F96", "كحلي": "#2F3A5F",
       "زيتي": "#6B7048", "خردلي": "#D4A62A"}
KIND = {"كوليكشن الشتاء": ("winter", "men", 1), "كوليكشن الصيف": ("summer", "men", 2),
        "كوليكشن الأطفال": ("kids", "kids", 3)}
ADULT = ["S", "M", "L", "XL", "2XL"]


class Command(BaseCommand):
    help = "استيراد الكتالوج الحقيقي من docs/catalog/products.csv + docs/catalog/images (صورة لكل منتج+لون)."

    def add_arguments(self, p):
        p.add_argument("--csv", default=str(ROOT / "products.csv"))
        p.add_argument("--images", default=str(ROOT / "images"))
        p.add_argument("--reset", action="store_true", help="امسح المنتجات القديمة (الديمو) الأول، وبيسيب اللي عليه أوردرات")

    @transaction.atomic
    def handle(self, *a, csv=None, images=None, reset=False, **o):
        csv_path, img_dir = Path(o.get("csv") or csv), Path(o.get("images") or images)
        if not csv_path.exists():
            raise CommandError(f"مفيش ملف: {csv_path}")
        rows = list(__import__("csv").DictReader(csv_path.open(encoding="utf-8-sig")))
        if reset:
            for p in Product.objects.all():
                try:
                    with transaction.atomic():
                        StockMovement.objects.filter(variant__product=p).delete()
                        p.delete()
                except ProtectedError:
                    Product.objects.filter(pk=p.pk).update(is_active=False)  # عليه أوردرات: نخفيه بدل ما نمسحه
                    self.stdout.write(f"أخفيت {p.slug}: عليه أوردرات")

        colls, colors, sizes, prods, done = {}, {}, {}, {}, set()
        made_v = made_i = 0
        for n, r in enumerate(rows, start=2):
            name, cname, color_ar, label = r["name"].strip(), r["collection"].strip(), r["color"].strip(), r["size"].strip()
            qty, price = int(r["stock"]), Decimal(r["price"])
            if cname not in colls:
                slug, gender, sort = KIND.get(cname, (slugify(cname, allow_unicode=True), "unisex", 9))
                colls[cname] = Collection.objects.get_or_create(
                    name_ar=cname, defaults={"slug": slug, "kind": gender, "sort": sort})[0]
            coll = colls[cname]
            gender = "kids" if coll.kind == "kids" else "men"
            if color_ar not in colors:
                colors[color_ar] = Color.objects.get_or_create(
                    name_ar=color_ar, defaults={"slug": slugify(color_ar, allow_unicode=True), "hex": HEX.get(color_ar, "#CCCCCC")})[0]
            kind = "kids" if gender == "kids" else "adult"
            if (kind, label) not in sizes:
                order = ADULT.index(label) if label in ADULT else int(label) if label.isdigit() else 0
                sizes[(kind, label)] = Size.objects.get_or_create(label=label, kind=kind, defaults={"sort": order})[0]
            if name not in prods:
                prods[name] = Product.objects.get_or_create(
                    slug=slugify(name, allow_unicode=True),
                    defaults={"name_ar": name, "collection": coll, "gender": gender, "base_price": price})[0]
            prod = prods[name]
            if prod.base_price != price:
                prod.base_price = price
                prod.save()
            v, vmade = Variant.objects.get_or_create(
                product=prod, color=colors[color_ar], size=sizes[(kind, label)],
                defaults={"sku": f"X5-{prod.id}-{colors[color_ar].id}-{label}".upper(), "stock_qty": qty, "low_stock_threshold": 3})
            made_v += int(vmade)
            if vmade and qty:
                StockMovement.objects.create(variant=v, delta=qty, reason="manual", note="رصيد ابتدائي (استيراد)")
            key = (name, color_ar)
            if key not in done and r.get("image"):
                done.add(key)
                f = img_dir / r["image"].strip()
                if not f.exists():
                    raise CommandError(f"الصورة مش موجودة: {f} (سطر {n})")
                if not ProductImage.objects.filter(product=prod, variant__color=colors[color_ar]).exists():
                    s = save_product_image(f.open("rb"))
                    ProductImage.objects.create(
                        product=prod, variant=v, url=s["url"], url_400=s["url_400"], url_800=s["url_800"],
                        url_1600=s["url_1600"], width=s["width"], height=s["height"],
                        alt=f"{name} - {color_ar}", sort=prod.images.count())
                    made_i += 1

        # صورة غلاف لكل كوليكشن من أول منتج فيه، وإخفاء الكوليكشنز الفاضية
        for c in Collection.objects.all():
            active = Product.objects.filter(collection=c, is_active=True)
            if not active.exists():
                Collection.objects.filter(pk=c.pk).update(is_active=False)
                continue
            if not c.hero_image:
                img = ProductImage.objects.filter(product__in=active).order_by("product_id", "sort").first()
                if img:
                    Collection.objects.filter(pk=c.pk).update(hero_image=img.url_1600 or img.url)

        for g, price in GOVS:
            ShippingRate.objects.get_or_create(governorate=g, defaults={"price": price})
        from django.core.cache import cache
        try:
            cache.delete("filters:facets")
        except Exception:  # Redis مقفول: مش مشكلة، الكاش بيتجدد لوحده
            pass
        from django.core.management import call_command
        call_command("fill_images", stdout=self.stdout)  # أي منتج تاني من غير صور حقيقية
        self.stdout.write(f"تمام: {len(prods)} منتج، {made_v} variant جديد، {made_i} صورة.")
