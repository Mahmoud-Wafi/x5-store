from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Product
from apps.core.pagination import paginate_qs
from apps.orders.models import Order

from .models import Address, Customer, WishlistItem


def _customer(request):
    cid = request.session.get("customer_id")
    return Customer.objects.filter(pk=cid).first() if cid else None


def _guard(view):
    def wrapped(self, request, *a, **kw):
        c = _customer(request)
        if c is None:
            return Response({"detail": "سجّل دخولك الأول"}, status=401)
        return view(self, request, c, *a, **kw)
    return wrapped


def _slugs(c):
    return list(c.wishlist.values_list("product__slug", flat=True))


class WishlistView(APIView):
    """GET: سلاجات المفضلة. POST {slug} أو {slugs:[...]} بيضيف (دمج من غير تكرار)."""

    @_guard
    def get(self, request, c):
        return Response({"slugs": _slugs(c)})

    @_guard
    def post(self, request, c):
        raw = request.data.get("slugs")
        if raw is None:
            raw = [request.data.get("slug")]
        wanted = [s for s in raw if isinstance(s, str) and s][:200]
        for p in Product.objects.filter(slug__in=wanted, is_active=True):
            WishlistItem.objects.get_or_create(customer=c, product=p)
        return Response({"slugs": _slugs(c)})

    @_guard
    def delete(self, request, c):
        # حذف الكل
        c.wishlist.all().delete()
        return Response({"slugs": []})


class WishlistItemView(APIView):
    @_guard
    def delete(self, request, c, slug):
        c.wishlist.filter(product__slug=slug).delete()
        return Response({"slugs": _slugs(c)})


class MyOrders(APIView):
    @_guard
    def get(self, request, c):
        qs = Order.objects.filter(customer=c).prefetch_related("items")

        def serialize(o):
            return {
                "number": o.number, "status": o.status, "status_label": Order.Status(o.status).label,
                "total": o.total, "created_at": o.created_at,
                "items_count": sum(i.qty for i in o.items.all() if not i.is_gift),
                "preview": [i.name_snapshot for i in o.items.all() if not i.is_gift][:3],
                "lines_count": sum(1 for i in o.items.all() if not i.is_gift),
            }

        if "page" in request.query_params:
            items, meta = paginate_qs(request, qs, default_size=10, max_size=50)
            return Response({**meta, "results": [serialize(o) for o in items]})
        return Response([serialize(o) for o in qs[:50]])


class MyAddresses(APIView):
    @_guard
    def get(self, request, c):
        return Response([
            {"id": a.id, "governorate": a.governorate, "city": a.city, "area": a.area, "street": a.street,
             "building": a.building, "landmark": a.landmark, "is_default": c.default_address_id == a.id}
            for a in c.addresses.order_by("-id")
        ])


class MyAddressDetail(APIView):
    @_guard
    def delete(self, request, c, pk):
        Address.objects.filter(pk=pk, customer=c).delete()
        return Response(status=204)
