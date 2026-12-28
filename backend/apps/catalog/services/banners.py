from django.db.models import Count, F, Q, Sum
from django.utils import timezone

from apps.catalog.models import Banner, Product


def live_banners(now=None):
    now = now or timezone.now()
    return Banner.objects.filter(is_active=True).filter(
        Q(start_at__isnull=True) | Q(start_at__lte=now), Q(end_at__isnull=True) | Q(end_at__gte=now)
    )


def banner_products(b: Banner, now=None):
    """بيرجع منتجات السلايد أوتوماتيك. أي منتج مخفي أو مخلص مخزونه مبيظهرش."""
    now = now or timezone.now()
    qs = Product.objects.filter(is_active=True).filter(variants__is_active=True, variants__stock_qty__gt=F("variants__reserved_qty")).distinct()
    if b.source == Banner.Source.MANUAL:
        qs = qs.filter(pk__in=b.products.values("pk"))
    elif b.source == Banner.Source.COLLECTION and b.collection_id:
        qs = qs.filter(collection_id=b.collection_id).order_by("-created_at")
    elif b.source == Banner.Source.ON_SALE:
        from apps.catalog.views import active_promotion_q
        from apps.promotions.engine import active_promotions

        sale_q = Q(sale_price__isnull=False) & (
            Q(sale_start__isnull=True) | Q(sale_start__lte=now)
        ) & (Q(sale_end__isnull=True) | Q(sale_end__gte=now))
        promo_q = active_promotion_q(active_promotions(now=now))
        if promo_q is None:
            qs = qs.filter(sale_q)
        elif promo_q != Q():
            qs = qs.filter(sale_q | promo_q)
        qs = qs.order_by("-created_at")
    elif b.source == Banner.Source.BEST_SELLERS:
        qs = qs.annotate(sold=Sum("variants__movements__delta", filter=Q(variants__movements__reason="sold"))).order_by(F("sold").asc(nulls_last=True), "-created_at")
    else:
        qs = qs.order_by("-created_at")
    return list(qs.prefetch_related("images")[: b.max_products])
