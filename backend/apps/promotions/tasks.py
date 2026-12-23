from celery import shared_task
from django.core.cache import cache

from .engine import active_promotions


@shared_task
def refresh_active_promotions():
    """بيحدّث كاش الشارات (promotions:active) وبيتنادى كل دقيقة وعند أي save/delete."""
    data = [
        {"id": p.id, "name": p.name, "type": p.type, "scope": p.scope, "scope_ids": p.scope_ids,
         "value": str(p.value), "bundle_qty": p.bundle_qty, "bundle_pay": p.bundle_pay,
         "end_at": p.end_at.isoformat()}
        for p in active_promotions()
    ]
    # TTL قصير: لو Celery beat مش شغال، الكاش بيتجدد لوحده وبداية/نهاية العرض متتأخرش أكتر من دقيقة
    cache.set("promotions:active", data, 60)
    return len(data)
