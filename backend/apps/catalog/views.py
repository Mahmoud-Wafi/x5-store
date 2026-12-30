from django.db.models import Case, Count, Exists, IntegerField, OuterRef, Prefetch, Q, TextField, Value, When
from django.db.models.functions import Replace
from django.contrib.postgres.search import SearchQuery, SearchRank, TrigramSimilarity
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.media import absolutize

from .models import Collection, Product, ProductImage, Variant
from .search import normalize_ar, search_tokens, token_variants
from .serializers import CollectionSerializer, ProductDetailSerializer, ProductListSerializer


def _sql_norm(field: str):
    """تطبيع حروف العربي داخل PostgreSQL عشان icontains يلاقي 'اطفال' جوه 'أطفال' و'هودى' جوه 'هودي'."""
    expr = Replace(field, Value("أ"), Value("ا"), output_field=TextField())
    for src, dst in (("إ", "ا"), ("آ", "ا"), ("ى", "ي"), ("ة", "ه"), ("ؤ", "و"), ("ئ", "ي"), ("ـ", "")):
        expr = Replace(expr, Value(src), Value(dst), output_field=TextField())
    return expr


def search_collections(text: str):
    """بحث ذكي في الكوليكشنات بالاسم العربي/الإنجليزي والـslug والنوع مع دعم التطبيع والمرادفات."""
    tokens = search_tokens(text)
    qs = Collection.objects.filter(is_active=True).annotate(
        product_count=Count("products", filter=Q(products__is_active=True))
    )
    if not tokens:
        return qs.none()
    all_q = Q()
    for tok in tokens:
        variants = token_variants(tok)
        tok_q = Q()
        for v in variants:
            tok_q |= (
                Q(n_name__icontains=v)
                | Q(name_en__icontains=v)
                | Q(slug__icontains=v)
                | Q(kind__icontains=v)
            )
        all_q &= tok_q
    return qs.annotate(n_name=_sql_norm("name_ar")).filter(all_q).order_by("sort", "id")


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
    if xg := params.get("exclude_gender"):
        qs = qs.exclude(gender=xg)
    if params.get("on_sale") in ("1", "true"):
        from django.utils import timezone

        from apps.promotions.engine import active_promotions

        now = timezone.now()
        sale_q = Q(sale_price__isnull=False) & (
            Q(sale_start__isnull=True) | Q(sale_start__lte=now)
        ) & (Q(sale_end__isnull=True) | Q(sale_end__gte=now))
        promo_q = active_promotion_q(active_promotions(now=now))
        if promo_q is not None:
            qs = qs if promo_q == Q() else qs.filter(sale_q | promo_q)
        else:
            qs = qs.filter(sale_q)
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
    if text := (params.get("q") or "").strip():
        norm = normalize_ar(text)
        tokens = search_tokens(text)
        qs = qs.annotate(
            n_name=_sql_norm("name_ar"),
            n_desc=_sql_norm("description"),
            n_cat=_sql_norm("category"),
            n_coll=_sql_norm("collection__name_ar"),
            sim=TrigramSimilarity("n_name", norm),
        )
        # كل كلمة في البحث لازم تطابق أحد الحقول (أو مرادفها أو اسم الكوليكشن)
        match_q = Q()
        for tok in tokens:
            variants = token_variants(tok)
            tok_q = Q()
            for v in variants:
                tok_q |= (
                    Q(n_name__icontains=v)
                    | Q(n_cat__icontains=v)
                    | Q(n_desc__icontains=v)
                    | Q(slug__icontains=v)
                    | Q(n_coll__icontains=v)
                    | Q(collection__name_en__icontains=v)
                    | Q(collection__slug__icontains=v)
                    | Q(gender__icontains=v)
                )
            match_q &= tok_q
        fuzzy_q = Q(search_vector=SearchQuery(norm, config="simple")) | Q(sim__gt=0.15)
        qs = qs.filter(match_q | fuzzy_q).annotate(
            exact_rank=Case(
                When(n_name__iexact=norm, then=Value(3)),
                When(n_name__icontains=norm, then=Value(2)),
                When(n_coll__icontains=norm, then=Value(1)),
                default=Value(0),
                output_field=IntegerField(),
            )
        ).order_by("-exact_rank", "-sim", "-created_at")
    return qs


def promo_text(p):
    if p["type"] == "bundle":
        return f"{p['bundle_qty']} بسعر {p['bundle_pay']}"
    if p["type"] == "percentage":
        return f"-{int(float(p['value']))}%"
    if p["type"] == "fixed_amount":
        return f"-{int(float(p['value']))} ج.م"
    return p["name"]


def active_promotion_q(promos):
    """Q يطابق المنتجات المشمولة في قائمة عروض. يرجّع Q() لكل المتجر أو None لو مفيش."""
    if not promos:
        return None
    combined = None
    for p in promos:
        if p.scope == "store" or not p.scope_ids:
            return Q()
        if p.scope == "collection":
            clause = Q(collection_id__in=p.scope_ids)
        elif p.scope == "product":
            clause = Q(id__in=p.scope_ids)
        elif p.scope == "variant":
            clause = Exists(Variant.objects.filter(product=OuterRef("pk"), is_active=True, id__in=p.scope_ids))
        else:
            continue
        combined = clause if combined is None else (combined | clause)
    return combined


def promotion_target(p):
    """رابط العرض واسم النطاق وصورة الخلفية (إن وجدت) لعرضه في البانر."""
    if p.scope == "collection" and p.scope_ids and len(p.scope_ids) == 1:
        c = Collection.objects.filter(id=p.scope_ids[0], is_active=True).first()
        if c:
            return f"/collections/{c.slug}", c.name_ar, c.hero_image
    if p.scope == "product" and p.scope_ids and len(p.scope_ids) == 1:
        pr = Product.objects.filter(id=p.scope_ids[0], is_active=True).first()
        if pr:
            return f"/products/{pr.slug}", pr.name_ar, ""
    if p.scope == "store" or not p.scope_ids:
        return "/search?on_sale=1", "كل المتجر", ""
    return "/search?on_sale=1", "", ""


def promotion_banner_products(p, limit=6):
    from django.db.models import F

    promo_q = active_promotion_q([p])
    if promo_q is None:
        return []
    qs = Product.objects.filter(is_active=True).filter(
        variants__is_active=True, variants__stock_qty__gt=F("variants__reserved_qty")
    )
    if promo_q != Q():
        qs = qs.filter(promo_q)
    return list(
        qs.distinct().order_by("-created_at").prefetch_related(
            Prefetch("images", queryset=ProductImage.objects.order_by("sort", "id")), "variants__color"
        )[:limit]
    )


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


class SearchView(APIView):
    """بحث موحّد في الكوليكشنات والمنتجات لـ SearchBox الفوري وصفحة البحث."""

    def get(self, request):
        q = (request.query_params.get("q") or "").strip()
        try:
            page_size = min(24, max(1, int(request.query_params.get("page_size", 8))))
        except ValueError:
            page_size = 8
        colls = list(search_collections(q)[:6])
        coll_data = [
            {**CollectionSerializer(c, context={"request": request}).data, "product_count": c.product_count}
            for c in colls
        ]
        if q:
            pqs = filtered_products({"q": q}).prefetch_related(
                Prefetch("images", queryset=ProductImage.objects.order_by("sort", "id")), "variants__color"
            )
            count = pqs.count()
            prods = list(pqs[:page_size])
        else:
            count, prods = 0, []
        ctx = {"badges": promo_badges(prods), "request": request}
        return Response({
            "query": q,
            "collections": coll_data,
            "products": ProductListSerializer(prods, many=True, context=ctx).data,
            "count": count,
        })


class ProductList(generics.ListAPIView):
    serializer_class = ProductListSerializer

    def get_queryset(self):
        qs = filtered_products(self.request.query_params)
        sort = self.request.query_params.get("sort")
        if sort == "best":
            # الأكثر مبيعًا: مجموع كميات الطلبات غير الملغية/المرتجعة، والمنتجات من غير مبيعات مش بتظهر
            from django.db.models import IntegerField, OuterRef, Subquery, Sum
            from apps.orders.models import Order, OrderItem

            sold = (OrderItem.objects.filter(variant__product=OuterRef("pk"), is_gift=False)
                    .exclude(order__status__in=[Order.Status.CANCELLED, Order.Status.RETURNED])
                    .order_by().values("variant__product").annotate(t=Sum("qty")).values("t"))
            qs = qs.annotate(sold_qty=Subquery(sold, output_field=IntegerField())).filter(sold_qty__gt=0).order_by("-sold_qty", "-created_at")
            return qs.prefetch_related(Prefetch("images", queryset=ProductImage.objects.order_by("sort", "id")), "variants__color")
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


class PromotionList(APIView):
    """العروض النشطة العامة (من غير كوبون) لعرضها في شريط الإعلانات والبانرات."""

    def get(self, request):
        from apps.promotions.engine import active_promotions

        data = []
        for p in active_promotions():
            text = promo_text({
                "type": p.type, "value": p.value, "bundle_qty": p.bundle_qty,
                "bundle_pay": p.bundle_pay, "name": p.name,
            })
            href, scope_label, _ = promotion_target(p)
            data.append({
                "id": p.id, "name": p.name, "type": p.type, "value": str(p.value),
                "end_at": p.end_at.isoformat(), "text": text, "href": href, "scope_label": scope_label,
            })
        return Response(data)


class OffersPageAPI(APIView):
    """كل العروض النشطة + عينة من المنتجات المشمولة في كل عرض لصفحة /offers."""

    def get(self, request):
        from apps.promotions.engine import active_promotions

        data = []
        for p in active_promotions():
            text = promo_text({
                "type": p.type, "value": p.value, "bundle_qty": p.bundle_qty,
                "bundle_pay": p.bundle_pay, "name": p.name,
            })
            href, scope_label, _ = promotion_target(p)
            prods = promotion_banner_products(p, limit=8)
            ctx = {"badges": promo_badges(prods), "request": request}
            data.append({
                "id": p.id,
                "name": p.name,
                "type": p.type,
                "value": str(p.value),
                "bundle_qty": p.bundle_qty,
                "bundle_pay": p.bundle_pay,
                "buy_qty": p.buy_qty,
                "get_qty": p.get_qty,
                "min_subtotal": str(p.min_subtotal) if p.min_subtotal else None,
                "end_at": p.end_at.isoformat(),
                "text": text,
                "href": href,
                "scope_label": scope_label,
                "products": ProductListSerializer(prods, many=True, context=ctx).data,
            })
        return Response(data)


class BannerList(APIView):
    """سلايدات الهيرو: العروض النشطة أوتوماتيك + السلايدات اليدوية."""

    def get(self, request):
        from apps.promotions.engine import active_promotions

        from .services.banners import banner_products, live_banners

        data = []
        for p in active_promotions():
            prods = promotion_banner_products(p)
            if not prods:
                continue  # عرض من غير منتجات متاحة مبيظهرش كبانر
            text = promo_text({
                "type": p.type, "value": p.value, "bundle_qty": p.bundle_qty,
                "bundle_pay": p.bundle_pay, "name": p.name,
            })
            href, scope_label, img = promotion_target(p)
            parts = []
            if text and text != p.name:
                parts.append(text)
            if scope_label:
                parts.append(f"على {scope_label}")
            ctx = {"badges": promo_badges(prods), "request": request}
            data.append({
                "id": -p.id, "title": p.name, "subtitle": " · ".join(parts),
                "cta_text": "تسوّق العرض", "cta_link": href,
                "image": absolutize(img, request), "autoplay_seconds": 5,
                "products": ProductListSerializer(prods, many=True, context=ctx).data,
            })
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
