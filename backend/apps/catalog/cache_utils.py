from django.core.cache import cache

from apps.catalog.models import Collection


def invalidate_facet_cache():
    """يمسح كاش الفلاتر لكل الكوليكشنات (بدل المفتاح القديم الثابت اللي كان بيسيب بيانات قديمة)."""
    keys = ["filters:facets", "filters:facets:"]
    keys.extend(f"filters:facets:{slug}" for slug in Collection.objects.values_list("slug", flat=True))
    cache.delete_many(keys)

