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
from rest_framework.decorators import action, api_view, permission_classes, throttle_classes
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.catalog.models import Banner, Collection, Color, Product, ProductImage, Size, StockMovement, Variant
from apps.catalog.services import stock
from apps.core.models import StoreSettings
from apps.core.pagination import OptionalPagePagination, paginate_qs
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
@throttle_classes([ScopedRateThrottle])
def admin_login(request):
    user = authenticate(request, username=request.data.get("username"), password=request.data.get("password"))
    if not user or not user.is_staff:
        return Response({"detail": "بيانات الدخول غلط"}, status=400)
    login(request, user)
    return Response({"username": user.username})


admin_login.cls.throttle_scope = "admin_login"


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
    page_size = 10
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
            except ValueError as e:
                return Response({"detail": str(e)}, status=400)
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

    @action(detail=True, methods=["post"], url_path="duplicate")
    def duplicate(self, request, pk=None):
        from apps.catalog.cache_utils import invalidate_facet_cache

        orig = self.get_object()
        base = f"{orig.slug}-copy"
        slug, n = base, 1
        while Product.objects.filter(slug=slug).exists():
            n += 1
            slug = f"{base}-{n}"
        copy = Product.objects.create(
            slug=slug,
            name_ar=f"{orig.name_ar} (نسخة)",
            description=orig.description,
            collection=orig.collection,
            category=orig.category,
            gender=orig.gender,
            base_price=orig.base_price,
            sale_price=orig.sale_price,
            sale_start=orig.sale_start,
            sale_end=orig.sale_end,
            is_active=False,
        )
        for v in orig.variants.all():
            sku_base = f"{v.sku}-C"
            sku, k = sku_base, 1
            while Variant.objects.filter(sku=sku).exists():
                k += 1
                sku = f"{sku_base}{k}"
            Variant.objects.create(
                product=copy, color=v.color, size=v.size, sku=sku,
                price_override=v.price_override, cost_price=v.cost_price,
                stock_qty=0, reserved_qty=0, low_stock_threshold=v.low_stock_threshold,
                is_active=v.is_active,
            )
        invalidate_facet_cache()
        return Response(S.AdminProductSerializer(copy, context={"request": request}).data, status=201)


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
    pagination_class = OptionalPagePagination

    @action(detail=False, methods=["post"], parser_classes=[MultiPartParser, FormParser], url_path="upload")
    def upload(self, request):
        f = request.FILES.get("image")
        if not f:
            return Response({"detail": "ابعت صورة"}, status=400)
        if f.size > 10 * 1024 * 1024:
            return Response({"detail": "الصورة أكبر من 10MB"}, status=400)
        try:
            saved = save_product_image(f)
        except ValueError as e:
            return Response({"detail": str(e)}, status=400)
        except Exception:
            return Response({"detail": "الصورة مش سليمة"}, status=400)
        from apps.core.media import absolutize
        return Response({"url": absolutize(saved["urls"][1600], request)}, status=201)


class ShippingVS(AdminVS):
    serializer_class = S.ShippingRateSerializer
    queryset = ShippingRate.objects.all()


class PromotionVS(AdminVS):
    serializer_class = S.PromotionSerializer
    pagination_class = OptionalPagePagination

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

    def destroy(self, request, *args, **kwargs):
        from django.db.models import ProtectedError

        instance = self.get_object()
        try:
            self.perform_destroy(instance)
        except ProtectedError:
            return Response(
                {
                    "detail": "لا يمكن حذف هذا العرض لأنه مستخدم في طلبات سابقة. يمكنك إيقافه (تعطيله) للحفاظ على سجل الطلبات."
                },
                status=409,
            )
        return Response(status=204)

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
        if "page" in p:
            items, meta = paginate_qs(request, qs, default_size=30, max_size=100)
            return Response({**meta, "results": S.AdminVariantSerializer(items, many=True).data})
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
        if "page" in request.query_params:
            items, meta = paginate_qs(request, qs, default_size=30, max_size=100)
            return Response({**meta, "results": [{**S.CustomerAdminSerializer(c).data, "spent": c.spent or 0} for c in items]})
        return Response([{**S.CustomerAdminSerializer(c).data, "spent": c.spent or 0} for c in qs[:200]])


class OrderAdminDetail(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        o = (
            Order.objects.select_related("customer")
            .prefetch_related("items", "events", "proofs")
            .filter(pk=pk)
            .first()
        )
        if not o:
            return Response({"detail": "الأوردر غير موجود"}, status=404)
        return Response({
            "id": o.id, "number": o.number, "status": o.status, "phone": o.contact_phone,
            "customer_name": o.customer.name,
            "address": o.address_snapshot, "subtotal": o.subtotal, "discount_total": o.discount_total,
            "shipping": o.shipping, "deposit_amount": o.deposit_amount, "total": o.total,
            "amount_due_on_delivery": o.amount_due_on_delivery, "payment_method": o.payment_method,
            "coupon_code": o.coupon_code,
            "is_first_order": o.is_first_order, "tracking_no": o.tracking_no, "note": o.customer_note,
            "created_at": o.created_at, "confirmed_at": o.confirmed_at,
            "shipped_at": o.shipped_at, "closed_at": o.closed_at,
            "items": [{"name": i.name_snapshot, "variant": i.variant_snapshot, "qty": i.qty,
                       "original": i.original_unit_price, "unit_price": i.unit_price,
                       "line_total": i.line_total,
                       "promotion": i.promotion_name, "is_gift": i.is_gift} for i in o.items.all()],
            "events": [{"from": e.from_status, "to": e.to_status, "actor": e.actor, "note": e.note, "at": e.created_at} for e in o.events.all()],
            "proofs": [{
                "id": p.id, "order_id": o.id, "order_number": o.number, "order_status": o.status,
                "payment_method": o.payment_method, "phone": o.contact_phone,
                "total": o.total, "deposit": o.deposit_amount,
                "status": p.status, "amount_claimed": p.amount_claimed, "reference": p.reference_no,
                "sender_phone": p.sender_phone, "uploaded_at": p.uploaded_at,
                "image": f"/admin/api/proofs/{p.id}/image",
                "reviewed_by": p.reviewed_by, "reviewed_at": p.reviewed_at,
                "reject_reason": p.reject_reason,
            } for p in o.proofs.order_by("-uploaded_at")],
        })

    def patch(self, request, pk):
        from apps.orders.models import OrderEvent

        o = Order.objects.filter(pk=pk).first()
        if not o:
            return Response({"detail": "الأوردر غير موجود"}, status=404)
        changes = []
        if "tracking_no" in request.data:
            o.tracking_no = str(request.data.get("tracking_no") or "").strip()[:80]
            changes.append(f"تحديث رقم التتبع: {o.tracking_no or '—'}")
        if "customer_note" in request.data:
            o.customer_note = str(request.data.get("customer_note") or "").strip()[:500]
            changes.append("تحديث ملاحظة الطلب")
        if changes:
            o.save(update_fields=["tracking_no", "customer_note"])
            OrderEvent.objects.create(
                order=o, from_status=o.status, to_status=o.status,
                actor="admin", note=f"{request.user.username}: {' · '.join(changes)}",
            )
        return Response({"ok": True, "tracking_no": o.tracking_no, "note": o.customer_note})


class OrderAddNote(APIView):
    """إضافة ملاحظة داخلية على سجل الطلب."""
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        from apps.orders.models import OrderEvent

        o = Order.objects.filter(pk=pk).first()
        if not o:
            return Response({"detail": "الأوردر غير موجود"}, status=404)
        note = str(request.data.get("note", "")).strip()[:300]
        if not note:
            return Response({"detail": "اكتب الملاحظة"}, status=400)
        OrderEvent.objects.create(
            order=o, from_status=o.status, to_status=o.status,
            actor="admin", note=f"ملاحظة ({request.user.username}): {note}",
        )
        return Response({"ok": True}, status=201)


class OrderExportCSV(APIView):
    """تصدير الطلبات إلى CSV متوافق مع Excel (UTF-8 BOM) لشركات الشحن."""
    permission_classes = [IsAdminUser]

    def get(self, request):
        from django.http import HttpResponse

        qs = Order.objects.select_related("customer").prefetch_related("items").order_by("-created_at")
        if s := request.query_params.get("status"):
            qs = qs.filter(status=s)
        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow(["رقم الطلب", "الحالة", "طريقة الدفع", "العميل", "الموبايل", "المحافظة", "العنوان", "المنتجات", "الإجمالي", "العربون", "المطلوب عند الاستلام", "رقم التتبع", "التاريخ"])
        for o in qs[:500]:
            a = o.address_snapshot or {}
            addr = " - ".join(x for x in [a.get("city"), a.get("area"), a.get("street"), a.get("building")] if x)
            items_txt = " | ".join(f"{i.name_snapshot} ({i.variant_snapshot}) x{i.qty}" for i in o.items.all())
            w.writerow([
                o.number, o.get_status_display(), o.payment_method,
                o.customer.name or a.get("recipient_name", ""),
                o.contact_phone, a.get("governorate", ""), addr, items_txt,
                o.total, o.deposit_amount, o.amount_due_on_delivery,
                o.tracking_no, o.created_at.strftime("%Y-%m-%d %H:%M"),
            ])
        resp = HttpResponse("\ufeff" + buf.getvalue(), content_type="text/csv; charset=utf-8")
        resp["Content-Disposition"] = 'attachment; filename="arabia-store-orders.csv"'
        return resp


class ProofImage(APIView):
    """صور التحويل خاصة: الأدمن بس يشوفها (مش لينك عام)."""
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        import mimetypes
        from pathlib import Path

        from django.conf import settings
        from django.http import FileResponse, HttpResponseRedirect

        proof = PaymentProof.objects.filter(pk=pk).first()
        if not proof:
            return Response({"detail": "الإثبات غير موجود"}, status=404)
        if settings.CLOUDINARY_URL:
            from apps.core.storage import cloudinary_private_url
            return HttpResponseRedirect(cloudinary_private_url(proof.image_key))
        if settings.R2_ENDPOINT_URL:
            from apps.core.storage import _r2
            url = _r2().generate_presigned_url(
                "get_object", Params={"Bucket": settings.R2_BUCKET, "Key": proof.image_key}, ExpiresIn=300)
            return HttpResponseRedirect(url)
        file_path = Path(settings.MEDIA_ROOT) / proof.image_key
        if not file_path.is_file():
            return Response({"detail": "ملف الصورة غير موجود على السيرفر"}, status=404)
        ctype = mimetypes.guess_type(str(file_path))[0] or "image/jpeg"
        return FileResponse(file_path.open("rb"), content_type=ctype)


class PaymentQueueFull(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        st = request.query_params.get("status", "pending")
        order_by = "uploaded_at" if st == "pending" else "-reviewed_at"
        qs = PaymentProof.objects.filter(status=st).select_related("order__customer").order_by(order_by)
        counts_raw = PaymentProof.objects.values("status").annotate(n=Count("id"))
        counts = {"pending": 0, "approved": 0, "rejected": 0}
        for r in counts_raw:
            counts[r["status"]] = r["n"]
        if "page" in request.query_params:
            page_items, meta = paginate_qs(request, qs, default_size=12, max_size=100)
            serialized = [{
                "id": p.id, "order_id": p.order_id, "order_number": p.order.number,
                "order_status": p.order.status, "payment_method": p.order.payment_method,
                "phone": p.order.contact_phone, "customer_name": p.order.customer.name,
                "total": p.order.total, "deposit": p.order.deposit_amount,
                "amount_claimed": p.amount_claimed, "reference": p.reference_no, "sender_phone": p.sender_phone,
                "uploaded_at": p.uploaded_at, "status": p.status,
                "reviewed_by": p.reviewed_by, "reviewed_at": p.reviewed_at,
                "image": f"/admin/api/proofs/{p.id}/image",
                "reject_reason": p.reject_reason,
            } for p in page_items]
            resp = {**meta, "results": serialized}
            if request.query_params.get("with_counts") == "1":
                resp["counts"] = counts
            return Response(resp)
        items = [{
            "id": p.id, "order_id": p.order_id, "order_number": p.order.number,
            "order_status": p.order.status, "payment_method": p.order.payment_method,
            "phone": p.order.contact_phone, "customer_name": p.order.customer.name,
            "total": p.order.total, "deposit": p.order.deposit_amount,
            "amount_claimed": p.amount_claimed, "reference": p.reference_no, "sender_phone": p.sender_phone,
            "uploaded_at": p.uploaded_at, "status": p.status,
            "reviewed_by": p.reviewed_by, "reviewed_at": p.reviewed_at,
            "image": f"/admin/api/proofs/{p.id}/image",
            "reject_reason": p.reject_reason,
        } for p in qs[:100]]
        if request.query_params.get("with_counts") == "1":
            return Response({"counts": counts, "results": items})
        return Response(items)


class AdminOverview(APIView):
    """ملخص حي للوحة التحكم + عدادات السايدبار."""
    permission_classes = [IsAdminUser]

    def get(self, request):
        from .views import _order_summary

        now = timezone.now()
        today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

        status_counts = {k: 0 for k, _ in Order.Status.choices}
        for r in Order.objects.values("status").annotate(n=Count("id")):
            status_counts[r["status"]] = r["n"]

        today_qs = Order.objects.filter(created_at__gte=today_start).exclude(status__in=["cancelled", "returned"])
        today_agg = today_qs.aggregate(n=Count("id"), rev=Sum("total"))

        pending_payments = PaymentProof.objects.filter(status="pending").count()
        low_stock = Variant.objects.filter(
            is_active=True, stock_qty__lte=F("reserved_qty") + F("low_stock_threshold")
        ).count()

        recent_orders = (
            Order.objects.select_related("customer")
            .annotate(
                items_count=Sum("items__qty"),
                pending_proofs=Count("proofs", filter=Q(proofs__status="pending"), distinct=True),
                approved_proofs=Count("proofs", filter=Q(proofs__status="approved"), distinct=True),
            )
            .order_by("-created_at")[:6]
        )
        pending_proofs = (
            PaymentProof.objects.filter(status="pending")
            .select_related("order__customer")
            .order_by("uploaded_at")[:4]
        )

        return Response({
            "counts": {
                "by_status": status_counts,
                "total_orders": sum(status_counts.values()),
                "pending_payments": pending_payments,
                "low_stock": low_stock,
                "today_orders": today_agg["n"] or 0,
                "today_revenue": today_agg["rev"] or 0,
                "active_promotions": Promotion.objects.filter(
                    is_active=True, start_at__lte=now, end_at__gte=now
                ).count(),
            },
            "recent_orders": [_order_summary(o) for o in recent_orders],
            "pending_proofs": [{
                "id": p.id, "order_id": p.order_id, "order_number": p.order.number,
                "order_status": p.order.status, "payment_method": p.order.payment_method,
                "phone": p.order.contact_phone, "customer_name": p.order.customer.name,
                "total": p.order.total, "deposit": p.order.deposit_amount,
                "amount_claimed": p.amount_claimed, "reference": p.reference_no,
                "sender_phone": p.sender_phone, "uploaded_at": p.uploaded_at,
                "status": p.status, "image": f"/admin/api/proofs/{p.id}/image",
            } for p in pending_proofs],
        })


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
        from apps.catalog.cache_utils import invalidate_facet_cache
        invalidate_facet_cache()
        return Response({"created": created, "updated": updated, "errors": errors})


@api_view(["POST"])
@permission_classes([AllowAny])
def cron_cleanup(request):
    """نقطة نهاية للـ cron الخارجي لتقفيل الطلبات المنتهية عند عدم وجود Celery Beat."""
    import hmac

    from django.conf import settings

    secret = getattr(settings, "CRON_SECRET", "")
    provided = request.headers.get("X-Cron-Secret", "")
    if not secret or not hmac.compare_digest(provided, secret):
        return Response(status=403)
    from apps.orders.tasks import close_expired_orders

    from apps.promotions.tasks import refresh_active_promotions

    close_expired_orders()
    refresh_active_promotions()
    return Response({"ok": True})
