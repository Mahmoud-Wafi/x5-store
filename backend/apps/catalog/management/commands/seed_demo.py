import csv
import io
from datetime import timedelta
from decimal import Decimal
import random
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import ProtectedError
from django.utils import timezone

from apps.catalog.models import Banner, Collection, Color, Product, ProductImage, Size, StockMovement, Variant
from apps.core.storage import save_product_image
from apps.shipping.models import ShippingRate

from .demo_images import draw

COLORS = {"beige": ("بيج", "#D9C3A0"), "black": ("أسود", "#1B1B1F"), "olive": ("زيتي", "#6B7048"),
          "navy": ("كحلي", "#2F3A5F"), "grey": ("رمادي", "#8C8F96"), "white": ("أبيض", "#F2F2F0"),
          "mustard": ("خردلي", "#D4A62A")}
ADULT = ["S", "M", "L", "XL", "2XL"]
KIDS = ["2", "4", "6", "8", "10", "12"]

# (slug, الاسم, الكوليكشن, النوع, السعر, التكلفة، شكل الصورة، الألوان، وصف)
P = [
    ("hoodie-oversize", "هودي قطن أوفر سايز", "winter", "men", 850, 420, "hoodie", ["black", "beige", "grey"], "هودي قطن ثقيل بخامة مبطنة من جوه وكاب واسع."),
    ("bomber-jacket", "جاكيت بومبر", "winter", "men", 1250, 640, "jacket", ["olive", "black", "navy"], "جاكيت بومبر بسوستة وشغل مطاط عند الأطراف."),
    ("zip-sweatshirt", "سويت شيرت بسوستة", "winter", "men", 780, 380, "sweat", ["grey", "navy", "black"], "سويت شيرت بسوستة كاملة وجيبين."),
    ("slim-jeans", "بنطلون جينز سلم فيت", "winter", "men", 690, 330, "pants", ["navy", "black", "grey"], "جينز ستريتش مريح بقصة سلم."),
    ("wool-cardigan", "كارديجان صوف", "winter", "men", 950, 480, "sweat", ["beige", "olive", "grey"], "كارديجان صوف ناعم للشتا."),
    ("polo-pique", "بولو بيكيه", "winter", "men", 420, 190, "polo", ["navy", "white", "black"], "بولو بيكيه قطن بياقة كلاسيك."),
    ("basic-tee", "تيشيرت قطن أساسي", "summer", "men", 320, 140, "tee", ["white", "black", "beige", "olive"], "تيشيرت قطن 100% بقصة مريحة."),
    ("oversize-tee", "تيشيرت أوفر سايز", "summer", "men", 380, 170, "tee", ["black", "white", "mustard"], "تيشيرت أوفر سايز بخامة سميكة."),
    ("linen-shirt", "قميص كتان", "summer", "men", 590, 290, "shirt", ["beige", "white", "olive"], "قميص كتان خفيف ومناسب للصيف."),
    ("cargo-shorts", "شورت كارجو", "summer", "men", 450, 210, "shorts", ["olive", "beige", "black"], "شورت كارجو بجيوب جانبية."),
    ("linen-pants", "بنطلون كتان", "summer", "men", 640, 310, "pants", ["beige", "white", "navy"], "بنطلون كتان واسع ومريح."),
    ("summer-polo", "بولو صيفي", "summer", "men", 460, 210, "polo", ["white", "mustard", "navy"], "بولو خفيف بخامة بتتنفس."),
    ("kids-hoodie", "هودي أطفال", "kids", "kids", 520, 250, "hoodie", ["navy", "grey", "mustard"], "هودي قطن دافي للأطفال."),
    ("kids-jogger", "بنطلون جوجر أطفال", "kids", "kids", 380, 170, "pants", ["grey", "black", "navy"], "جوجر قطن بأستك مريح."),
    ("kids-tee", "تيشيرت أطفال قطن", "kids", "kids", 240, 100, "tee", ["white", "mustard", "navy", "olive"], "تيشيرت قطن ناعم على الجلد."),
    ("kids-padded-jacket", "جاكيت أطفال مبطن", "kids", "kids", 690, 340, "jacket", ["navy", "olive"], "جاكيت مبطن للبرد وبسوستة."),
    ("kids-tracksuit", "طقم رياضي أطفال", "kids", "kids", 560, 270, "sweat", ["grey", "navy", "black"], "طقم رياضي قطعتين."),
    ("kids-shorts", "شورت أطفال", "kids", "kids", 210, 90, "shorts", ["beige", "navy", "olive"], "شورت قطن خفيف للصيف."),
]
GOVS = [("القاهرة", 50), ("الجيزة", 50), ("الإسكندرية", 65), ("القليوبية", 55), ("الدقهلية", 70), ("الغربية", 70),
        ("المنوفية", 70), ("الشرقية", 70), ("أسيوط", 85), ("سوهاج", 85), ("الأقصر", 90), ("أسوان", 95)]


class Command(BaseCommand):
    help = "ديمو واقعي: 18 منتج بأسماء عربي وصور ديمو مرسومة (مش صور حقيقية). --reset بيمسح القديم."

    def add_arguments(self, p):
        p.add_argument("--reset", action="store_true", help="امسح منتجات الديمو القديمة الأول")
        p.add_argument("--no-images", action="store_true")

    def handle(self, *a, reset=False, no_images=False, **o):
        random.seed(7)
        if reset:
            for p in Product.objects.filter(slug__startswith="demo-") | Product.objects.filter(slug__in=[x[0] for x in P]):
                try:
                    with transaction.atomic():
                        StockMovement.objects.filter(variant__product=p).delete()  # سجل الديمو بس
                        p.delete()
                except ProtectedError:
                    self.stdout.write(f"سبت {p.slug}: عليه أوردرات")
            Banner.objects.all().delete()

        colors = {k: Color.objects.get_or_create(slug=k, defaults={"name_ar": n, "hex": h})[0] for k, (n, h) in COLORS.items()}
        sizes = {("adult", l): Size.objects.get_or_create(label=l, kind="adult", defaults={"sort": i})[0] for i, l in enumerate(ADULT)}
        sizes.update({("kids", l): Size.objects.get_or_create(label=l, kind="kids", defaults={"sort": i})[0] for i, l in enumerate(KIDS)})
        colls = {
            "winter": Collection.objects.get_or_create(slug="winter", defaults={"name_ar": "كوليكشن الشتاء", "name_en": "Winter", "kind": "men", "sort": 1})[0],
            "summer": Collection.objects.get_or_create(slug="summer", defaults={"name_ar": "كوليكشن الصيف", "name_en": "Summer", "kind": "men", "sort": 2})[0],
            "kids": Collection.objects.get_or_create(slug="kids", defaults={"name_ar": "كوليكشن الأطفال", "name_en": "Kids", "kind": "kids", "sort": 3})[0],
        }
        rows = []
        for slug, name, coll, gender, price, cost, shape, cols, desc in P:
            prod, made = Product.objects.get_or_create(slug=slug, defaults={
                "name_ar": name, "collection": colls[coll], "gender": gender, "base_price": price,
                "description": desc, "category": shape})
            kind = "kids" if gender == "kids" else "adult"
            labels = KIDS if gender == "kids" else ADULT
            for idx, ck in enumerate(cols):
                first_variant = None
                for lab in labels:
                    v, vmade = Variant.objects.get_or_create(
                        product=prod, color=colors[ck], size=sizes[(kind, lab)],
                        defaults={"sku": f"X5-{slug}-{ck}-{lab}".upper(), "cost_price": cost,
                                  "stock_qty": random.choice([0, 2, 4, 6, 8, 12, 15]), "low_stock_threshold": 3})
                    if vmade and v.stock_qty:
                        StockMovement.objects.create(variant=v, delta=v.stock_qty, reason="manual", note="رصيد ابتدائي (ديمو)")
                    first_variant = first_variant or v
                    rows.append([name, colls[coll].name_ar, COLORS[ck][0], lab, v.stock_qty, price])
                if made and not no_images:
                    saved = save_product_image(self._png(draw(shape, COLORS[ck][1])))
                    ProductImage.objects.create(
                        product=prod, variant=first_variant, url=saved["url"], url_400=saved["url_400"],
                        url_800=saved["url_800"], url_1600=saved["url_1600"], width=saved["width"],
                        height=saved["height"], alt=f"{name} - {COLORS[ck][0]}", sort=idx)
            # تخفيضات ظاهرة على كام منتج
            if slug in ("hoodie-oversize", "zip-sweatshirt", "kids-hoodie", "wool-cardigan") and not prod.sale_price:
                prod.sale_price = (Decimal(str(price)) * 8 / 10).quantize(Decimal("1"))
                prod.sale_start = timezone.now()
                prod.sale_end = timezone.now() + timedelta(days=30)
                prod.save()

        for g, price in GOVS:
            ShippingRate.objects.get_or_create(governorate=g, defaults={"price": price})
        if not Banner.objects.exists():
            Banner.objects.create(title="وصل حديثًا", subtitle="أحدث قطع الموسم", source="new", sort=1)
            Banner.objects.create(title="تخفيضات الشتاء", subtitle="خصم 20% لفترة محدودة", source="sale", sort=2, cta_link="/?sort=price_asc")
            Banner.objects.create(title="كوليكشن الأطفال", subtitle="ألوان وراحة", source="collection", collection=colls["kids"], cta_link="/collections/kids", sort=3)

        out = Path(__file__).resolve().parents[5] / "docs" / "demo-products.csv"
        out.parent.mkdir(exist_ok=True)
        with out.open("w", newline="", encoding="utf-8-sig") as f:
            w = csv.writer(f)
            w.writerow(["name", "collection", "color", "size", "stock", "price"])
            w.writerows(rows)
        self.stdout.write(f"تمام: {len(P)} منتج، {len(rows)} variant، والملف: {out}")

    @staticmethod
    def _png(img):
        b = io.BytesIO()
        img.save(b, "PNG")
        b.seek(0)
        return b
