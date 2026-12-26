import csv
import io
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import authenticate, login, logout
from django.core.cache import cache
from django.db.models import Count, F, Q, Sum
from django.db.models.functions import TruncDate
from django.middleware.csrf import get_token
from django.utils import timezone
from django.utils.text import slugify
from django.views.decorators.csrf import ensure_csrf_cookie
from rest_framework import viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Banner, Collection, Color, Product, ProductImage, Size, StockMovement, Variant
from apps.catalog.services import stock
from apps.core.models import StoreSettings
from apps.core.storage import save_product_image
from apps.customers.models import Customer
from apps.orders.models import Order, OrderItem
from apps.payments.models import PaymentProof
from apps.promotions.engine import active_promotions, covers, price_cart
from apps.promotions.models import Promotion, PromotionRedemption
from apps.shipping.models import ShippingRate

from . import serializers as S


# ───────── Auth (session + CSRF) ─────────
@api_view(["GET"])
@permission_classes([AllowAny])
@ensure_csrf_cookie
def csrf(request):
    return Response({"csrf": get_token(request)})


@api_view(["POST"])
@permission_classes([AllowAny])
def admin_login(request):
    user = authenticate(request, username=request.data.get("username"), password=request.data.get("password"))
    if not user or not user.is_staff:
        return Response({"detail": "بيانات الدخول غلط"}, status=400)
    login(request, user)
    return Response({"username": user.username})


@api_view(["POST"])
@permission_classes([IsAdminUser])
def admin_logout(request):
    logout(request)
    return Response({"ok": True})


@api_view(["GET"])
@permission_classes([AllowAny])
def admin_me(request):
    u = request.user
    return Response({"is_admin": bool(u.is_authenticated and u.is_staff), "username": u.username or None})


# ───────── CRUD ─────────
class AdminVS(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    pagination_class = None


class Page(PageNumberPagination):
    page_size = 30
    page_size_query_param = "page_size"


class ProductVS(AdminVS):
    serializer_class = S.AdminProductSerializer
    pagination_class = Page

    def get_queryset(self):
        qs = Product.objects.prefetch_related("variants__color", "variants__size", "images").order_by("-created_at")
        p = self.request.query_params
        if q := p.get("q"):
            qs = qs.filter(Q(name_ar__icontains=q) | Q(slug__icontains=q))
        if c := p.get("collection"):
            qs = qs.filter(collection_id=c)
        return qs

    @action(detail=True, methods=["post"], parser_classes=[MultiPartParser, FormParser], url_path="images")
    def upload_images(self, request, pk=None):
        product = self.get_object()
        out = []
        order = product.images.count()
        for f in request.FILES.getlist("images"):
            try:
                saved = save_product_image(f)
            except Exception:
                return Response({"detail": f"{f.name} مش صورة سليمة"}, status=400)
            order += 1
            img = ProductImage.objects.create(
                product=product, url=saved["url"], url_400=saved["url_400"], url_800=saved["url_800"],
                url_1600=saved["url_1600"], width=saved["width"], height=saved["height"],
                sort=order, alt=product.name_ar,
            )
            out.append(S.AdminImageSerializer(img, context={"request": request}).data)
        return Response(out, status=201)


class ImageVS(AdminVS):
    serializer_class = S.AdminImageSerializer
    queryset = ProductImage.objects.all()
    http_method_names = ["patch", "delete"]


class CollectionVS(AdminVS):
    serializer_class = S.CollectionAdminSerializer
    queryset = Collection.objects.all()


class ColorVS(AdminVS):
    serializer_class = S.ColorAdminSerializer
    queryset = Color.objects.all()


class SizeVS(AdminVS):
    serializer_class = S.SizeAdminSerializer
    queryset = Size.objects.all()


class BannerVS(AdminVS):
    serializer_class = S.BannerSerializer
    queryset = Banner.objects.all()

    @action(detail=False, methods=["post"], parser_classes=[MultiPartParser, FormParser], url_path="upload")
    def upload(self, request):
        f = request.FILES.get("image")
        if not f:
            return Response({"detail": "ابعت صورة"}, status=400)
        from apps.core.media import absolutize
        return Response({"url": absolutize(save_product_image(f)["urls"][1600], request)}, status=201)


class ShippingVS(AdminVS):
    serializer_class = S.ShippingRateSerializer
    queryset = ShippingRate.objects.all()


class PromotionVS(AdminVS):
    serializer_class = S.PromotionSerializer

    def get_queryset(self):
        qs = Promotion.objects.order_by("-created_at")
        now = timezone.now()
        state = self.request.query_params.get("state")
        if state == "active":
            qs = qs.filter(is_active=True, start_at__lte=now, end_at__gte=now)
        elif state == "ended":
            qs = qs.filter(end_at__lt=now)
        return qs

    def perform_create(self, ser):
        ser.save(created_by=self.request.user.username)

    @action(detail=False, methods=["post"], url_path="preview")
    def preview(self, request):
        return Response(preview_promotion(request.data))


def preview_promotion(data):
    """معاينة بنفس دالة السيرفر (price_cart). مفيش حساب مكرر في الواجهة."""
    fields = {f.name for f in Promotion._meta.fields}
    now = timezone.now()
    attrs = {k: v for k, v in data.items() if k in fields and k not in ("id", "created_at")}
    attrs.setdefault("start_at", now - timedelta(days=1))
    attrs.setdefault("end_at", now + timedelta(days=1))
    attrs["is_active"] = True
    for k in ("value", "min_subtotal", "max_discount_amount"):
        if attrs.get(k) in ("", None):
            attrs[k] = None if k != "value" else Decimal("0")
        elif k in attrs:
            attrs[k] = Decimal(str(attrs[k]))
    for k in ("bundle_qty", "bundle_pay", "buy_qty", "get_qty", "priority"):
        if attrs.get(k) in ("", None):
            attrs.pop(k, None)
        else:
            attrs[k] = int(attrs[k])
    attrs["coupon_code"] = None
    promo = Promotion(**attrs)

    variants = Variant.objects.filter(is_active=True).select_related("product", "color", "size")
    sample = []
    seen = set()
    for v in variants.order_by("-product__base_price"):
        if v.product_id in seen or not covers(promo, v):
            continue
        seen.add(v.product_id)
        sample.append(v)
        if len(sample) >= 3:
            break
    if not sample:
        return {"products": [], "headline": "مفيش منتجات في النطاق ده", "warnings": ["النطاق فاضي"]}

    t = promo.type
    per = (promo.bundle_qty if t == "bundle" else (promo.buy_qty or 0) + (promo.get_qty or 0) if t == "buy_x_get_y" else 1) or 1
    cart = [(v, per) for v in sample[:1]] if t in ("bundle", "buy_x_get_y") else [(v, 1) for v in sample]
    res = price_cart(cart, promos=[promo])
    products = []
    for v in sample if t not in ("bundle", "buy_x_get_y") else sample[:1]:
        lines = [l for l in res.lines if l.variant.id == v.id]
        paid = [l for l in lines if not l.is_gift]
        products.append({
            "name": v.product.name_ar, "old_price": v.product.base_price,
            "new_price": paid[0].unit_price if paid else 0,
            "qty": sum(l.qty for l in lines), "free_qty": sum(l.qty for l in lines if l.is_gift),
            "badge": f"-{int(promo.value)}%" if t == "percentage" else f"{promo.bundle_qty} بسعر {promo.bundle_pay}" if t == "bundle" else promo.name,
        })
    p0 = products[0]
    if t == "percentage":
        headline = f"العميل هيشوف: خصم {int(promo.value)}% — {p0['old_price']} ← {p0['new_price']} ج.م"
    elif t == "bundle":
        headline = f"العميل هيشوف: {promo.bundle_qty} قطع بسعر {promo.bundle_pay} ({p0['qty'] - p0['free_qty']} مدفوع و{p0['free_qty']} ببلاش)"
    elif t == "fixed_amount":
        headline = f"العميل هيشوف: خصم {promo.value} ج.م على القطعة"
    else:
        headline = f"العميل هيشوف: {promo.name}"

    warnings = list(res.warnings)
    below = [v.product.name_ar for v in sample if v.cost_price and res.lines and any(
        l.variant.id == v.id and not l.is_gift and l.unit_price <= v.cost_price for l in res.lines)]
    if below:
        warnings.append("وصل للتكلفة: " + "، ".join(below))
    for other in active_promotions():
        if other.pk != attrs.get("id") and other.scope == promo.scope and set(other.scope_ids or []) & set(promo.scope_ids or []):
            warnings.append(f"متعارض مع عرض شغال على نفس النطاق: {other.name}")
    return {"products": products, "headline": headline, "warnings": warnings}


# ───────── Inventory / customers / orders ─────────
class InventoryList(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = Variant.objects.select_related("product", "color", "size").order_by("product__name_ar", "color__name_ar", "size__sort")
        p = request.query_params
        if q := p.get("q"):
            qs = qs.filter(Q(product__name_ar__icontains=q) | Q(sku__icontains=q))
        if p.get("low") == "1":
            qs = qs.filter(stock_qty__lte=F("reserved_qty") + F("low_stock_threshold"))
        return Response(S.AdminVariantSerializer(qs[:300], many=True).data)


class MovementList(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        rows = StockMovement.objects.filter(variant_id=pk)[:100]
        return Response([{"delta": m.delta, "reason": m.reason, "note": m.note, "by": m.created_by,
                          "order_id": m.order_id, "at": m.created_at} for m in rows])


class CustomerList(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = Customer.objects.annotate(spent=Sum("orders__total", filter=Q(orders__status="delivered"))).order_by("-created_at")
        if q := request.query_params.get("q"):
            qs = qs.filter(Q(phone__icontains=q) | Q(name__icontains=q))
        return Response([{**S.CustomerAdminSerializer(c).data, "spent": c.spent or 0} for c in qs[:200]])


class OrderAdminDetail(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        o = Order.objects.select_related("customer").prefetch_related("items", "events", "proofs").get(pk=pk)
        return Response({
            "id": o.id, "number": o.number, "status": o.status, "phone": o.customer.phone,
            "address": o.address_snapshot, "subtotal": o.subtotal, "discount_total": o.discount_total,
            "shipping": o.shipping, "deposit_amount": o.deposit_amount, "total": o.total,
            "amount_due_on_delivery": o.amount_due_on_delivery, "payment_method": o.payment_method,
            "is_first_order": o.is_first_order, "tracking_no": o.tracking_no, "note": o.customer_note,
            "items": [{"name": i.name_snapshot, "variant": i.variant_snapshot, "qty": i.qty,
                       "original": i.original_unit_price, "unit_price": i.unit_price,
                       "promotion": i.promotion_name, "is_gift": i.is_gift} for i in o.items.all()],
            "events": [{"from": e.from_status, "to": e.to_status, "actor": e.actor, "note": e.note, "at": e.created_at} for e in o.events.all()],
            "proofs": [{"id": p.id, "status": p.status, "amount": p.amount_claimed, "reference": p.reference_no} for p in o.proofs.all()],
        })


class ProofImage(APIView):
    """صور التحويل خاصة: الأدمن بس يشوفها (مش لينك عام)."""
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        from django.conf import settings
        from django.http import FileResponse, HttpResponseRedirect

        proof = PaymentProof.objects.get(pk=pk)
        if settings.R2_ENDPOINT_URL:
            from apps.core.storage import _r2
            url = _r2().generate_presigned_url(
                "get_object", Params={"Bucket": settings.R2_BUCKET, "Key": proof.image_key}, ExpiresIn=300)
            return HttpResponseRedirect(url)
        return FileResponse(open(settings.MEDIA_ROOT / proof.image_key, "rb"), content_type="image/jpeg")


class PaymentQueueFull(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        st = request.query_params.get("status", "pending")
        qs = PaymentProof.objects.filter(status=st).select_related("order__customer").order_by("uploaded_at")
        return Response([{
            "id": p.id, "order_id": p.order_id, "order_number": p.order.number,
            "phone": p.order.customer.phone, "total": p.order.total, "deposit": p.order.deposit_amount,
            "amount_claimed": p.amount_claimed, "reference": p.reference_no, "sender_phone": p.sender_phone,
            "uploaded_at": p.uploaded_at, "image": f"/admin/api/proofs/{p.id}/image",
            "reject_reason": p.reject_reason,
        } for p in qs[:100]])


# ───────── Settings / reports / import ─────────
class SettingsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        return Response(S.SettingsSerializer(StoreSettings.load()).data)

    def put(self, request):
        ser = S.SettingsSerializer(StoreSettings.load(), data=request.data)
        ser.is_valid(raise_exception=True)
        ser.save()
        return Response(ser.data)


class ReportSummary(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        days = int(request.query_params.get("days", 30))
        since = timezone.now() - timedelta(days=days)
        orders = Order.objects.filter(created_at__gte=since)
        real = orders.exclude(status__in=["cancelled", "returned"])
        by_status = {r["status"]: r["n"] for r in orders.values("status").annotate(n=Count("id"))}
        daily = [{"day": r["d"].isoformat(), "orders": r["n"], "revenue": r["rev"]}
                 for r in real.annotate(d=TruncDate("created_at")).values("d").annotate(n=Count("id"), rev=Sum("total")).order_by("d")]
        top = [{"name": r["name_snapshot"], "qty": r["qty"], "revenue": r["rev"]}
               for r in OrderItem.objects.filter(order__in=real, is_gift=False).values("name_snapshot")
               .annotate(qty=Sum("qty"), rev=Sum("line_total")).order_by("-qty")[:10]]
        promos = [{"name": r["promotion__name"], "uses": r["n"], "discount": r["amt"]}
                  for r in PromotionRedemption.objects.filter(created_at__gte=since)
                  .values("promotion__name").annotate(n=Count("id"), amt=Sum("amount")).order_by("-amt")]
        agg = real.aggregate(rev=Sum("total"), disc=Sum("discount_total"), n=Count("id"))
        low = Variant.objects.filter(is_active=True, stock_qty__lte=F("reserved_qty") + F("low_stock_threshold")).count()
        return Response({
            "days": days, "orders": agg["n"], "revenue": agg["rev"] or 0, "discounts": agg["disc"] or 0,
            "by_status": by_status, "daily": daily, "top_products": top, "promotions": promos, "low_stock": low,
            "pending_payments": PaymentProof.objects.filter(status="pending").count(),
        })


class ProductImport(APIView):
    """CSV: name, collection, color, size, stock, price. بيعمل upsert، والمخزون بيتعدل بـStockMovement."""
    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        f = request.FILES.get("file")
        if not f:
            return Response({"detail": "ابعت ملف CSV"}, status=400)
        text = f.read().decode("utf-8-sig")
        rows = list(csv.DictReader(io.StringIO(text)))
        created, updated, errors = 0, 0, []
        for n, r in enumerate(rows, start=2):
            try:
                name, coll_name = r["name"].strip(), r["collection"].strip()
                color_name, size_label = r["color"].strip(), r["size"].strip()
                qty, price = int(r["stock"]), Decimal(r["price"])
                coll, _ = Collection.objects.get_or_create(
                    name_ar=coll_name, defaults={"slug": slugify(coll_name, allow_unicode=True) or f"c{n}"})
                slug = slugify(name, allow_unicode=True)
                prod, made = Product.objects.get_or_create(
                    slug=slug, defaults={"name_ar": name, "collection": coll, "base_price": price})
                if not made and prod.base_price != price:
                    prod.base_price = price
                    prod.save()
                color, _ = Color.objects.get_or_create(
                    name_ar=color_name, defaults={"slug": slugify(color_name, allow_unicode=True) or f"col{n}", "hex": "#CCCCCC"})
                size, _ = Size.objects.get_or_create(label=size_label, kind="adult", defaults={"sort": 0})
                v, vmade = Variant.objects.get_or_create(
                    product=prod, color=color, size=size, defaults={"sku": f"{slug}-{color.slug}-{size_label}"})
                delta = qty - v.stock_qty
                if delta:
                    stock.manual_adjust(v.id, delta, "استيراد CSV", request.user.username)
                created += int(vmade)
                updated += int(not vmade)
            except Exception as e:  # صف غلط ميوقفش الباقي
                errors.append({"row": n, "error": str(e)})
        cache.delete("filters:facets")
        return Response({"created": created, "updated": updated, "errors": errors})
