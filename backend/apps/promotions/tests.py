from datetime import timedelta
from decimal import Decimal

from django.test import TestCase
from django.utils import timezone

from apps.catalog.models import Collection, Color, Product, ProductImage, Size, Variant
from apps.catalog.services import stock
from apps.customers.models import Customer
from apps.orders.models import Order
from apps.orders.services.create_order import create_order
from apps.orders.services.transitions import move
from apps.promotions.engine import price_cart
from apps.promotions.models import Promotion
from apps.shipping.models import ShippingRate


def make_variant(price, slug, color, size, stock_qty=10, cost=0):
    coll, _ = Collection.objects.get_or_create(slug="winter", defaults={"name_ar": "الشتاء"})
    p = Product.objects.create(slug=slug, name_ar=slug, collection=coll, base_price=price)
    return Variant.objects.create(product=p, color=color, size=size, sku=slug,
                                  stock_qty=stock_qty, cost_price=cost)


class Base(TestCase):
    def setUp(self):
        self.color = Color.objects.create(name_ar="بيج", slug="beige", hex="#d9c3a0")
        self.size = Size.objects.create(label="L", kind="adult", sort=1)
        ShippingRate.objects.create(governorate="القاهرة", price=Decimal("60"))

    def promo(self, **kw):
        now = timezone.now()
        d = dict(name="p", slug=kw.get("slug", "p"), start_at=now - timedelta(days=1),
                 end_at=now + timedelta(days=1), type="percentage")
        d.update(kw)
        return Promotion.objects.create(**d)


class BundleTests(Base):
    def test_seven_for_two_pays_top_two(self):
        prices = [950, 900, 800, 700, 600, 400, 300]
        items = [(make_variant(p, f"v{p}", self.color, self.size), 1) for p in prices]
        self.promo(type="bundle", bundle_qty=7, bundle_pay=2)
        res = price_cart(items)
        paid = sum(l.line_total for l in res.lines if not l.is_gift)
        gifts = [l for l in res.lines if l.is_gift]
        self.assertEqual(paid, Decimal("1850"))
        self.assertEqual(len(gifts), 5)
        self.assertTrue(all(g.unit_price == 0 for g in gifts))

    def test_eight_pieces_one_bundle_plus_extra(self):
        v = make_variant(100, "same", self.color, self.size)
        self.promo(type="bundle", bundle_qty=7, bundle_pay=2)
        res = price_cart([(v, 8)])
        paid_qty = sum(l.qty for l in res.lines if not l.is_gift)
        free_qty = sum(l.qty for l in res.lines if l.is_gift)
        self.assertEqual((paid_qty, free_qty), (3, 5))

    def test_percentage_on_collection(self):
        v = make_variant(1000, "coat", self.color, self.size)
        self.promo(type="percentage", value=70, scope="collection", scope_ids=[v.product.collection_id])
        res = price_cart([(v, 1)])
        self.assertEqual(res.lines[0].unit_price, Decimal("300.00"))
        self.assertEqual(res.lines[0].original_unit_price, Decimal("1000.00"))

    def test_cost_floor(self):
        v = make_variant(1000, "floor", self.color, self.size, cost=600)
        self.promo(type="percentage", value=70)
        res = price_cart([(v, 1)])
        self.assertGreaterEqual(res.lines[0].unit_price, Decimal("600"))


class OrderTests(Base):
    addr = {"governorate": "القاهرة", "city": "مدينة نصر", "street": "شارع 1"}

    def test_first_order_deposit_and_stock(self):
        v = make_variant(1000, "shirt", self.color, self.size, stock_qty=3)
        c = Customer.objects.create(phone="+201000000000")
        o = create_order(c, [{"variant_id": v.id, "qty": 2}], self.addr, "instapay")
        self.assertTrue(o.is_first_order)
        self.assertEqual(o.deposit_amount, Decimal("200"))  # 10% من 2000
        v.refresh_from_db()
        self.assertEqual(v.reserved_qty, 2)
        with self.assertRaises(stock.OutOfStock):
            create_order(c, [{"variant_id": v.id, "qty": 2}], self.addr, "cod")

    def test_idempotency(self):
        v = make_variant(500, "hat", self.color, self.size)
        c = Customer.objects.create(phone="+201000000001")
        a = create_order(c, [{"variant_id": v.id, "qty": 1}], self.addr, "cod", idempotency_key="k1")
        b = create_order(c, [{"variant_id": v.id, "qty": 1}], self.addr, "cod", idempotency_key="k1")
        self.assertEqual(a.pk, b.pk)
        self.assertEqual(Order.objects.count(), 1)

    def test_cancel_releases_and_delivery_counts(self):
        v = make_variant(500, "cap", self.color, self.size, stock_qty=5)
        c = Customer.objects.create(phone="+201000000002")
        o = create_order(c, [{"variant_id": v.id, "qty": 2}], self.addr, "cod")
        move(o, "cancelled")
        v.refresh_from_db(); c.refresh_from_db()
        self.assertEqual((v.reserved_qty, c.orders_completed_count), (0, 0))
        o2 = create_order(c, [{"variant_id": v.id, "qty": 1}], self.addr, "cod")
        for to in ("paid", "ready", "shipped", "delivered"):
            move(o2, to)
        v.refresh_from_db(); c.refresh_from_db()
        self.assertEqual((v.stock_qty, v.reserved_qty, c.orders_completed_count), (4, 0, 1))
        o3 = create_order(c, [{"variant_id": v.id, "qty": 1}], self.addr, "cod")
        self.assertFalse(o3.is_first_order)
        self.assertEqual(o3.deposit_amount, 0)


class ShippingTests(Base):
    addr = {"governorate": "القاهرة", "city": "مدينة نصر", "street": "شارع 1"}

    def test_unknown_governorate_rejected(self):
        v = make_variant(500, "sock", self.color, self.size)
        c = Customer.objects.create(phone="+201000000010")
        with self.assertRaises(ValueError):
            create_order(c, [{"variant_id": v.id, "qty": 1}], {**self.addr, "governorate": "مريخ"}, "cod")
        self.assertEqual(Order.objects.count(), 0)

    def test_shipping_added_to_total(self):
        v = make_variant(500, "belt", self.color, self.size)
        c = Customer.objects.create(phone="+201000000011")
        o = create_order(c, [{"variant_id": v.id, "qty": 1}], self.addr, "cod")
        self.assertEqual((o.shipping, o.total), (Decimal("60"), Decimal("560")))

    def test_public_endpoint_lists_active_only(self):
        ShippingRate.objects.create(governorate="الجيزة", price=Decimal("70"), is_active=False)
        r = self.client.get("/api/shipping-rates")
        self.assertEqual(r.status_code, 200)
        self.assertEqual([x["governorate"] for x in r.json()], ["القاهرة"])


class CheckoutTotalsTests(Base):
    def test_cart_price_returns_server_totals(self):
        ShippingRate.objects.create(governorate="الجيزة", price=Decimal("70"))
        v = make_variant(1000, "jacket", self.color, self.size)
        body = {"items": [{"variant_id": v.id, "qty": 1}], "governorate": "الجيزة"}
        r = self.client.post("/api/cart/price", body, content_type="application/json").json()
        self.assertEqual((Decimal(r["shipping"]), Decimal(r["total"]), Decimal(r["deposit_amount"])), (Decimal("70"), Decimal("1070"), Decimal("100")))
        self.assertEqual(Decimal(r["amount_due_on_delivery"]), Decimal("970"))
        body["governorate"] = "مريخ"
        r = self.client.post("/api/cart/price", body, content_type="application/json").json()
        self.assertIsNone(r["total"])
        self.assertNotIn("total", self.client.post("/api/cart/price", {"items": body["items"]}, content_type="application/json").json())


class RecipientTests(Base):
    def test_recipient_fields_kept_in_serializer_and_snapshot(self):
        from apps.customers.serializers import AddressInput
        s = AddressInput(data={"governorate": "القاهرة", "city": "مدينة نصر", "street": "شارع 1", "recipient_name": "أحمد", "recipient_phone": "01012345678"})
        self.assertTrue(s.is_valid(), s.errors)
        v = make_variant(300, "cap", self.color, self.size)
        c = Customer.objects.create(phone="+201000000012")
        o = create_order(c, [{"variant_id": v.id, "qty": 1}], dict(s.validated_data), "cod")
        self.assertEqual((o.address_snapshot["recipient_name"], o.address_snapshot["recipient_phone"]), ("أحمد", "01012345678"))


class UnicodeSlugTests(Base):
    def test_arabic_slug_resolves(self):
        from urllib.parse import quote
        v = make_variant(Decimal("100"), "arabic-test", self.color, self.size)
        v.product.slug = "شورت-أطفال"
        v.product.save()
        r = self.client.get("/api/products/" + quote(v.product.slug))
        self.assertEqual(r.status_code, 200)


class ImportCatalogTests(TestCase):
    def test_import_catalog_creates_products_with_images(self):
        import tempfile
        from django.core.management import call_command
        from django.test import override_settings
        from apps.catalog.models import ProductImage
        with tempfile.TemporaryDirectory() as tmp, override_settings(MEDIA_ROOT=tmp):
            call_command("import_catalog", verbosity=0)
            call_command("import_catalog", verbosity=0)  # تاني مرة: مفيش تكرار
        self.assertEqual(Product.objects.count(), 16)
        self.assertEqual(Variant.objects.count(), 104)
        self.assertEqual(ProductImage.objects.count(), 20)
        self.assertTrue(all(p.images.exists() for p in Product.objects.all()))


class FillImagesTests(TestCase):
    def test_every_active_product_gets_real_images(self):
        import tempfile
        from django.core.management import call_command
        from django.test import override_settings
        from apps.catalog.models import Color, ProductImage, Size
        with tempfile.TemporaryDirectory() as tmp, override_settings(MEDIA_ROOT=tmp):
            coll = Collection.objects.create(name_ar="تجربة", slug="t")
            c1, c2 = Color.objects.create(name_ar="أحمر", slug="r", hex="#f00"), Color.objects.create(name_ar="أزرق", slug="b", hex="#00f")
            sz = Size.objects.create(label="M", kind="adult", sort=1)
            p = Product.objects.create(slug="no-img", name_ar="بدون صور", collection=coll, base_price=100)
            for c in (c1, c2):
                Variant.objects.create(product=p, color=c, size=sz, sku=f"x-{c.slug}", stock_qty=3)
            k = Product.objects.create(slug="kids-hoodie", name_ar="هودي أطفال قديم", collection=coll, base_price=100, gender="kids")
            Variant.objects.create(product=k, color=c1, size=sz, sku="k-1", stock_qty=3)
            ProductImage.objects.create(product=k, url="/media/old-demo.webp", url_800="/media/old-demo.webp")
            call_command("fill_images", verbosity=0)
            self.assertEqual(p.images.count(), 2)
            self.assertEqual(k.images.count(), 1)
            self.assertNotIn("old-demo", k.images.first().url)


class FacetScopeTests(Base):
    def test_filters_can_be_scoped_to_a_collection(self):
        from apps.catalog.models import Collection
        v = make_variant(Decimal("100"), "scoped", self.color, self.size)
        other = Collection.objects.create(name_ar="تانية", slug="other-coll")
        v.product.collection = other
        v.product.save()
        all_sizes = self.client.get("/api/filters").json()["sizes"]
        scoped = self.client.get("/api/filters?collection=nope-none").json()["sizes"]
        self.assertTrue(all_sizes)
        self.assertEqual(scoped, [])


class ListCardFieldsTests(TestCase):
    """الكارت: صورة hover ودواير الألوان (إضافة فقط على payload القائمة)."""

    def test_list_has_hover_and_colors(self):
        from django.core.cache import cache
        from rest_framework.test import APIClient

        cache.clear()
        color2 = Color.objects.create(name_ar="أزرق", slug="blue-t", hex="#0000ff")
        size = Size.objects.create(label="M", kind="adult", sort=2)
        v = make_variant(Decimal("100"), "card-fields", color2, size)
        ProductImage.objects.create(product=v.product, url="/a.webp", url_400="/a4.webp", url_800="/a8.webp", url_1600="/a16.webp", sort=0)
        ProductImage.objects.create(product=v.product, url="/b.webp", url_400="/b4.webp", url_800="/b8.webp", url_1600="/b16.webp", sort=1)
        r = APIClient().get("/api/products?q=&page_size=48")
        row = next(x for x in r.json()["results"] if x["slug"] == v.product.slug)
        self.assertTrue(row["hover"]["url_400"].endswith("/b4.webp"))
        self.assertEqual([c["slug"] for c in row["colors"]], ["blue-t"])


class SlugsFilterTests(TestCase):
    def test_slugs_filter(self):
        from django.core.cache import cache
        from rest_framework.test import APIClient

        cache.clear()
        color = Color.objects.create(name_ar="أحمر", slug="red-s", hex="#ff0000")
        size = Size.objects.create(label="S", kind="adult", sort=1)
        a = make_variant(Decimal("10"), "slug-a", color, size)
        make_variant(Decimal("10"), "slug-b", color, size)
        r = APIClient().get("/api/products?slugs=slug-a,nope")
        self.assertEqual([x["slug"] for x in r.json()["results"]], [a.product.slug])


class BestSellersTests(Base):
    addr = {"governorate": "القاهرة", "city": "مدينة نصر", "street": "شارع 1"}

    def test_sort_best_by_sold_qty_excluding_cancelled(self):
        from django.core.cache import cache
        from rest_framework.test import APIClient

        cache.clear()
        a = make_variant(Decimal("100"), "best-a", self.color, self.size)
        b = make_variant(Decimal("100"), "best-b", self.color, self.size)
        make_variant(Decimal("100"), "best-none", self.color, self.size)
        c = Customer.objects.create(phone="+201000000001")
        create_order(c, [{"variant_id": a.id, "qty": 1}], self.addr, "cod")
        ob = create_order(c, [{"variant_id": b.id, "qty": 3}], self.addr, "cod")
        slugs = lambda: [x["slug"] for x in APIClient().get("/api/products?sort=best").json()["results"]]
        self.assertEqual(slugs(), ["best-b", "best-a"])
        ob.status = Order.Status.CANCELLED
        ob.save()
        cache.clear()
        self.assertEqual(slugs(), ["best-a"])
