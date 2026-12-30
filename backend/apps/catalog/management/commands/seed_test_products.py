import random
from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.models import ProtectedError
from django.utils import timezone

from apps.catalog.models import Collection, Color, Product, ProductImage, Size, StockMovement, Variant
from apps.core.storage import save_product_image

ROOT = Path(__file__).resolve().parents[5] / "docs" / "catalog" / "images"
ADULT_POOL = [f"{i:02d}.jpg" for i in range(1, 17)]
KIDS_POOL = [f"{i:02d}.jpg" for i in range(17, 21)]

COLORS = {
    "beige": ("بيج", "#D9C3A0"),
    "black": ("أسود", "#1B1B1F"),
    "olive": ("زيتي", "#6B7048"),
    "navy": ("كحلي", "#2F3A5F"),
    "grey": ("رمادي", "#8C8F96"),
    "white": ("أبيض", "#F2F2F0"),
    "mustard": ("خردلي", "#D4A62A"),
}
ADULT_SIZES = ["S", "M", "L", "XL", "2XL"]
KIDS_SIZES = ["2", "4", "6", "8", "10", "12"]

WINTER_NAMES = [
    "هودي قطن أوفر سايز", "جاكيت بومبر", "سويت شيرت بسوستة", "بنطلون جينز سلم",
    "كارديجان صوف", "بلوفر تريكو", "جاكيت باركا مبطن", "سويت شيرت بياقة عالية",
    "هودي فليس ثقيل", "بنطلون كارجو شتوي", "جاكيت جلد كلاسيك", "فيست مبطن",
    "بلوفر كشمير", "سويت شيرت كاجوال", "جاكيت جينز مبطن", "بنطلون صوف رسمي",
]
SUMMER_NAMES = [
    "تيشيرت قطن أساسي", "تيشيرت أوفر سايز", "قميص كتان صيفي", "شورت كارجو",
    "بنطلون كتان واسع", "بولو بيكيه صيفي", "تيشيرت مطبوع", "قميص بأكمام قصيرة",
    "شورت جينز", "بنطلون تشينو خفيف", "بولو مخطط", "تيشيرت رياضي",
    "قميص أوكسفورد خفيف", "شورت قطن مريح", "تيشيرت برقبة V", "طقم صيفي كاجوال",
]
KIDS_NAMES = [
    "هودي أطفال", "بنطلون جوجر أطفال", "تيشيرت أطفال قطن", "جاكيت أطفال مبطن",
    "طقم رياضي أطفال", "شورت أطفال صيفي", "سويت شيرت أطفال", "قميص أطفال كاجوال",
    "بنطلون جينز أطفال", "بلوفر أطفال ناعم", "تيشيرت أطفال مطبوع", "فيست أطفال خفيف",
]
STYLES = ["كلاسيك", "بريميوم", "أوربان", "أساسي", "مودرن", "سبورت", "مريح", "محدود"]
DESCS = {
    "winter": "خامة شتوية ثقيلة ومبطنة من الداخل، مناسبة للبرد والاستخدام اليومي.",
    "summer": "خامة صيفية خفيفة وناعمة بتسمح بتهوية مثالية طوال اليوم.",
    "kids": "خامة قطنية آمنة ومريحة لحركة الأطفال اليومية بألوان عصرية.",
}
SLUG_PREFIX = "test-p-"


class Command(BaseCommand):
    help = "يولّد 100 منتج اختباري بصور حقيقية من docs/catalog/images (مع --reset لحذفهم)."

    def add_arguments(self, parser):
        parser.add_argument("--count", type=int, default=100, help="عدد المنتجات (الافتراضي 100)")
        parser.add_argument("--reset", action="store_true", help="امسح منتجات الاختبار السابقة قبل الإنشاء")
        parser.add_argument("--delete-only", action="store_true", help="امسح منتجات الاختبار فقط")

    def handle(self, *args, count=100, reset=False, delete_only=False, **options):
        rng = random.Random(42)

        if reset or delete_only:
            qs = Product.objects.filter(slug__startswith=SLUG_PREFIX)
            removed = skipped = 0
            for p in qs:
                try:
                    with transaction.atomic():
                        StockMovement.objects.filter(variant__product=p).delete()
                        p.delete()
                    removed += 1
                except ProtectedError:
                    skipped += 1
            self.stdout.write(f"تم مسح {removed} منتج اختباري (تم تخطي {skipped} مرتبط بطلبات).")
            if delete_only:
                return

        colors = {
            k: Color.objects.get_or_create(slug=k, defaults={"name_ar": n, "hex": h})[0]
            for k, (n, h) in COLORS.items()
        }
        sizes = {
            ("adult", l): Size.objects.get_or_create(label=l, kind="adult", defaults={"sort": i})[0]
            for i, l in enumerate(ADULT_SIZES)
        }
        sizes.update({
            ("kids", l): Size.objects.get_or_create(label=l, kind="kids", defaults={"sort": i})[0]
            for i, l in enumerate(KIDS_SIZES)
        })
        colls = {
            "winter": Collection.objects.get_or_create(
                slug="winter", defaults={"name_ar": "كوليكشن الشتاء", "name_en": "Winter", "kind": "men", "sort": 1}
            )[0],
            "summer": Collection.objects.get_or_create(
                slug="summer", defaults={"name_ar": "كوليكشن الصيف", "name_en": "Summer", "kind": "men", "sort": 2}
            )[0],
            "kids": Collection.objects.get_or_create(
                slug="kids", defaults={"name_ar": "كوليكشن الأطفال", "name_en": "Kids", "kind": "kids", "sort": 3}
            )[0],
        }

        saved_images: dict[str, dict] = {}

        def get_image(filename: str) -> dict:
            if filename not in saved_images:
                with (ROOT / filename).open("rb") as f:
                    saved_images[filename] = save_product_image(f)
            return saved_images[filename]

        now = timezone.now()
        created_prods = created_variants = 0
        color_keys = list(COLORS.keys())

        for i in range(1, count + 1):
            slug = f"{SLUG_PREFIX}{i:03d}"
            if i % 4 == 0:
                coll_key, gender, kind, names, pool, base_lo, base_hi = (
                    "kids", "kids", "kids", KIDS_NAMES, KIDS_POOL, 210, 720
                )
                size_labels = KIDS_SIZES
            elif i % 2 == 0:
                coll_key, gender, kind, names, pool, base_lo, base_hi = (
                    "summer", "men", "adult", SUMMER_NAMES, ADULT_POOL, 290, 750
                )
                size_labels = ADULT_SIZES
            else:
                coll_key, gender, kind, names, pool, base_lo, base_hi = (
                    "winter", "men", "adult", WINTER_NAMES, ADULT_POOL, 550, 1450
                )
                size_labels = ADULT_SIZES

            base_name = names[(i - 1) % len(names)]
            style = STYLES[((i - 1) // len(names)) % len(STYLES)]
            name_ar = f"{base_name} {style} #{i}"
            base_price = Decimal(str(rng.randrange(base_lo, base_hi + 1, 20)))
            cost_price = (base_price * Decimal("0.5")).quantize(Decimal("1"))

            on_sale = i % 4 == 1
            sale_price = (base_price * Decimal("0.8")).quantize(Decimal("1")) if on_sale else None

            prod, made = Product.objects.get_or_create(
                slug=slug,
                defaults={
                    "name_ar": name_ar,
                    "collection": colls[coll_key],
                    "gender": gender,
                    "category": coll_key,
                    "description": DESCS[coll_key],
                    "base_price": base_price,
                    "sale_price": sale_price,
                    "sale_start": now - timedelta(days=1) if on_sale else None,
                    "sale_end": now + timedelta(days=30) if on_sale else None,
                    "is_active": True,
                },
            )
            if not made:
                continue
            created_prods += 1

            chosen_colors = rng.sample(color_keys, k=rng.choice([2, 3]))
            for idx, ck in enumerate(chosen_colors):
                first_variant = None
                for lab in size_labels:
                    qty = rng.choice([0, 2, 4, 6, 8, 12, 15])
                    v = Variant.objects.create(
                        product=prod,
                        color=colors[ck],
                        size=sizes[(kind, lab)],
                        sku=f"X5T-{i:03d}-{ck[:2].upper()}-{lab}",
                        cost_price=cost_price,
                        stock_qty=qty,
                        low_stock_threshold=3,
                    )
                    if qty:
                        StockMovement.objects.create(
                            variant=v, delta=qty, reason="manual", note="رصيد اختباري"
                        )
                    first_variant = first_variant or v
                    created_variants += 1

                img_data = get_image(pool[(i + idx) % len(pool)])
                ProductImage.objects.create(
                    product=prod,
                    variant=first_variant,
                    url=img_data["url"],
                    url_400=img_data["url_400"],
                    url_800=img_data["url_800"],
                    url_1600=img_data["url_1600"],
                    width=img_data["width"],
                    height=img_data["height"],
                    alt=f"{name_ar} - {COLORS[ck][0]}",
                    sort=idx,
                )

        try:
            from apps.catalog.cache_utils import invalidate_facet_cache

            invalidate_facet_cache()
        except Exception:
            pass

        self.stdout.write(
            self.style.SUCCESS(
                f"تم إنشاء {created_prods} منتج اختباري ({created_variants} variant) باستخدام {len(saved_images)} صورة حقيقية معاد استخدامها."
            )
        )

