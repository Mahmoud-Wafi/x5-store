from pathlib import Path

from django.core.cache import cache
from django.core.management.base import BaseCommand

from apps.catalog.models import Product, ProductImage
from apps.core.storage import save_product_image

from .seed_demo import P as DEMO

ROOT = Path(__file__).resolve().parents[5] / "docs" / "catalog" / "images"
ADULT_POOL = [f"{i:02d}.jpg" for i in range(1, 17)]
KIDS_POOL = [f"{i:02d}.jpg" for i in range(17, 21)]
DEMO_SLUGS = {x[0] for x in DEMO}  # منتجات الديمو القديمة (صورها مرسومة بالكود)


class Command(BaseCommand):
    help = ("يضمن إن كل منتج ظاهر في الموقع عنده صور حقيقية. المنتج من غير صور، أو من منتجات الديمو القديمة "
            "(صور مرسومة)، بياخد صور حقيقية من docs/catalog/images. تكرار الصور مسموح.")

    def handle(self, *a, **o):
        saved: dict[str, dict] = {}  # كل ملف بيترفع مرة واحدة وبنعيد استخدام روابطه

        def get(name):
            if name not in saved:
                with (ROOT / name).open("rb") as f:
                    saved[name] = save_product_image(f)
            return saved[name]

        n_prod = n_img = 0
        for idx, p in enumerate(Product.objects.filter(is_active=True).order_by("id")):
            demo = p.slug in DEMO_SLUGS
            if p.images.exists() and not demo:
                continue
            if demo:
                p.images.all().delete()
            pool = KIDS_POOL if p.gender == "kids" else ADULT_POOL
            seen = set()
            for v in p.variants.order_by("color_id", "size__sort"):
                if v.color_id in seen:
                    continue
                seen.add(v.color_id)
                s = get(pool[(idx + len(seen)) % len(pool)])
                ProductImage.objects.create(
                    product=p, variant=v, url=s["url"], url_400=s["url_400"], url_800=s["url_800"],
                    url_1600=s["url_1600"], width=s["width"], height=s["height"],
                    alt=f"{p.name_ar} - {v.color.name_ar}", sort=len(seen) - 1)
                n_img += 1
            if not seen:  # منتج من غير variants: صورة واحدة
                s = get(pool[idx % len(pool)])
                ProductImage.objects.create(product=p, url=s["url"], url_400=s["url_400"], url_800=s["url_800"],
                                            url_1600=s["url_1600"], width=s["width"], height=s["height"],
                                            alt=p.name_ar, sort=0)
                n_img += 1
            n_prod += 1
        try:
            cache.delete("filters:facets")
        except Exception:  # Redis مقفول: مش مشكلة، الكاش بيتجدد لوحده
            pass
        self.stdout.write(f"تمام: {n_prod} منتج اتحطله صور حقيقية ({n_img} صورة).")
