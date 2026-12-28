from django.db.models import Exists, OuterRef, Prefetch, Q
from django.contrib.postgres.search import SearchQuery, SearchRank, TrigramSimilarity
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.media import absolutize

from .models import Collection, Product, ProductImage, Variant
from .search import normalize_ar
from .serializers import CollectionSerializer, ProductDetailSerializer, ProductListSerializer


class CollectionList(generics.ListAPIView):
    queryset = Collection.objects.filter(is_active=True)
    serializer_class = CollectionSerializer
    pagination_class = None


def filtered_products(params):
    qs = Product.objects.filter(is_active=True)
    if c := params.get("collection"):
        qs = qs.filter(collection__slug=c)
    if sl := params.get("slugs"):
        qs = qs.filter(slug__in=[x for x in sl.split(",") if x][:12])  # "شوهد مؤخرًا"
    if g := params.get("gender"):
        qs = qs.filter(gender=g)
    if params.get("on_sale") in ("1", "true"):
        qs = qs.filter(sale_price__isnull=False)
    if (mn := params.get("min_price")):
        qs = qs.filter(base_price__gte=mn)
    if (mx := params.get("max_price")):
        qs = qs.filter(base_price__lte=mx)
    # المقاس واللون بـEXISTS مش JOIN (الـJOIN بيضاعف الصفوف)
    vq = Variant.objects.filter(product=OuterRef("pk"), is_active=True)
    if s := params.get("size"):
        vq = vq.filter(size__label=s)
    if col := params.get("color"):
        vq = vq.filter(color__slug=col)
    if params.get("size") or params.get("color"):
        qs = qs.filter(Exists(vq))
    if text := params.get("q"):
        norm = normalize_ar(text)
        qs = qs.annotate(sim=TrigramSimilarity("name_ar", norm)).filter(
            Q(search_vector=SearchQuery(norm, config="simple")) | Q(sim__gt=0.2)
        ).order_by("-sim")
    return qs


def promo_text(p):
    if p["type"] == "bundle":
        return f"{p['bundle_qty']} بسعر {p['bundle_pay']}"
    if p["type"] == "percentage":
        return f"-{int(float(p['value']))}%"
    if p["type"] == "fixed_amount":
        return f"-{int(float(p['value']))} ج.م"
    return p["name"]


def promo_badges(products):
    """شارات من الكاش (promotions:active) من غير ما نشغّل المحرك في لوب."""
    from django.core.cache import cache

    from apps.promotions.tasks import refresh_active_promotions

    promos = cache.get("promotions:active")
    if promos is None:
        refresh_active_promotions()
        promos = cache.get("promotions:active") or []
    out = {}
    for pr in products:
        out[pr.id] = [
            promo_text(p) for p in promos
            if p["scope"] == "store" or not p["scope_ids"]
            or (p["scope"] == "collection" and pr.collection_id in p["scope_ids"])
            or (p["scope"] == "product" and pr.id in p["scope_ids"])
        ]
    return out


class ProductList(generics.ListAPIView):
    serializer_class = ProductListSerializer

    def get_queryset(self):
        qs = filtered_products(self.request.query_params)
        sort = self.request.query_params.get("sort")
        order = {"price_asc": "base_price", "price_desc": "-base_price", "new": "-created_at"}.get(sort)
        if order:
            qs = qs.order_by(order)
        elif not self.request.query_params.get("q"):
            qs = qs.order_by("-created_at")
        # استعلامين بالكتير: لا N+1
        return qs.prefetch_related(Prefetch("images", queryset=ProductImage.objects.order_by("sort", "id")), "variants__color")

    def paginate_queryset(self, queryset):
        page = super().paginate_queryset(queryset)
        self._page_products = page or []
        return page

    def get_serializer_context(self):
        from django.core.cache import cache
        ctx = super().get_serializer_context()
        ctx["badges"] = promo_badges(list(getattr(self, "_page_products", [])))
        return ctx


class ProductDetail(generics.RetrieveAPIView):
    queryset = Product.objects.filter(is_active=True).prefetch_related(
        "images", "variants__color", "variants__size"
    )
    serializer_class = ProductDetailSerializer
    lookup_field = "slug"

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        if self.kwargs.get(self.lookup_field):
            ctx["badges"] = promo_badges([self.get_object()])
        return ctx


class Filters(APIView):
    """facets بالأعداد. TODO: خزّنها في Redis 5 دقايق."""

    def get(self, request):
        from django.core.cache import cache
        from django.db.models import Count

        coll = request.query_params.get("collection") or ""
        key = f"filters:facets:{coll}"
        data = cache.get(key)
        if data is None:
            base = Variant.objects.filter(is_active=True, product__is_active=True)
            if coll:
                base = base.filter(product__collection__slug=coll)
            sizes = (base.values("size__label", "size__kind", "size__sort")
                     .annotate(n=Count("product", distinct=True)).order_by("size__kind", "size__sort"))
            colors = base.values("color__slug", "color__name_ar", "color__hex").annotate(n=Count("product", distinct=True))
            from django.db.models import Max, Min
            pq = Product.objects.filter(is_active=True)
            if coll:
                pq = pq.filter(collection__slug=coll)
            pr = pq.aggregate(lo=Min("base_price"), hi=Max("base_price"))
            data = {"sizes": list(sizes), "colors": list(colors), "price": {"min": pr["lo"], "max": pr["hi"]}}
            cache.set(key, data, 300)
        return Response(data)


class CollectionDetail(APIView):
    """بيرجع الكوليكشن + active_promotions[] عشان البانر يتكتب من الداتا ويختفي لوحده."""

    def get(self, request, slug):
        from django.shortcuts import get_object_or_404

        from apps.promotions.engine import active_promotions

        c = get_object_or_404(Collection, slug=slug, is_active=True)
        promos = [
            {"id": p.id, "name": p.name, "type": p.type, "value": p.value, "end_at": p.end_at,
             "text": promo_text({"type": p.type, "value": p.value, "bundle_qty": p.bundle_qty,
                                 "bundle_pay": p.bundle_pay, "name": p.name})}
            for p in active_promotions()
            if p.scope == "store" or not p.scope_ids
            or (p.scope == "collection" and c.id in p.scope_ids)
        ]
        return Response({**CollectionSerializer(c, context={"request": request}).data, "active_promotions": promos})


class BannerList(APIView):
    """سلايدات الهيرو. منتجاتها بتتجاب أوتوماتيك حسب مصدر كل سلايد."""

    def get(self, request):
        from .services.banners import banner_products, live_banners

        data = []
        for b in live_banners():
            prods = banner_products(b)
            if not prods and b.source != "manual":
                continue  # سلايد فاضي مبيظهرش
            ctx = {"badges": promo_badges(prods), "request": request}
            data.append({
                "id": b.id, "title": b.title, "subtitle": b.subtitle, "cta_text": b.cta_text,
                "cta_link": b.cta_link, "image": absolutize(b.image, request), "autoplay_seconds": b.autoplay_seconds,
                "products": ProductListSerializer(prods, many=True, context=ctx).data,
            })
        return Response(data)
