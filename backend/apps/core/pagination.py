import math

from rest_framework.pagination import PageNumberPagination


class StorePagination(PageNumberPagination):
    """نفس شكل رد DRF (count/next/previous/results) + ?page_size= لحد 48 (للريلز في الرئيسية)."""
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 48


class OptionalPagePagination(PageNumberPagination):
    """يرجّع رد paginated فقط لو ?page= موجود، عشان يحافظ على التوافق مع الاستدعاءات القديمة."""
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100

    def paginate_queryset(self, queryset, request, view=None):
        if "page" not in request.query_params:
            return None
        return super().paginate_queryset(queryset, request, view=view)


def paginate_qs(request, queryset, default_size=20, max_size=100):
    """Helper مرن يرجّع (items, meta_dict). يحسب total_pages و next/previous."""
    try:
        page = max(1, int(request.query_params.get("page", 1)))
    except (TypeError, ValueError):
        page = 1
    try:
        page_size = max(1, min(max_size, int(request.query_params.get("page_size", default_size))))
    except (TypeError, ValueError):
        page_size = default_size

    count = queryset.count()
    total_pages = max(1, math.ceil(count / page_size)) if count else 1
    if page > total_pages:
        page = total_pages
    start = (page - 1) * page_size
    end = start + page_size
    items = list(queryset[start:end])
    meta = {
        "count": count,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
        "next": page + 1 if page < total_pages else None,
        "previous": page - 1 if page > 1 else None,
    }
    return items, meta
