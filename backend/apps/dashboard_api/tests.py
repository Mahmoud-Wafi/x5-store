import io
from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.test import APITestCase

from apps.catalog.models import Banner, Collection, Color, Product, Size, Variant
from apps.promotions.tests import make_variant


def png():
    b = io.BytesIO()
    Image.new("RGB", (900, 1200), "#464763").save(b, "PNG")
    return SimpleUploadedFile("a.png", b.getvalue(), content_type="image/png")


class AdminAPITests(APITestCase):
    def setUp(self):
        self.color = Color.objects.create(name_ar="بيج", slug="beige", hex="#d9c3a0")
        self.size = Size.objects.create(label="L", kind="adult", sort=1)
        self.admin = get_user_model().objects.create_user("boss", password="x", is_staff=True)

    def test_admin_requires_staff(self):
        self.assertEqual(self.client.get("/admin/api/inventory").status_code, 403)
        self.assertEqual(self.client.get("/admin/api/settings").status_code, 403)

    def test_login_flow(self):
        r = self.client.post("/admin/api/auth/login", {"username": "boss", "password": "x"}, format="json")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(self.client.get("/admin/api/auth/me").json()["is_admin"])

    def test_product_create_with_variants_and_stock_log(self):
        self.client.force_login(self.admin)
        coll = Collection.objects.create(slug="w", name_ar="الشتاء")
        r = self.client.post("/admin/api/products/", {
            "name_ar": "جاكيت", "collection": coll.id, "base_price": "950", "gender": "men",
            "variants_input": [{"color": self.color.id, "size": self.size.id, "stock_qty": 5, "cost_price": "400"}],
        }, format="json")
        self.assertEqual(r.status_code, 201, r.content)
        v = Variant.objects.get()
        self.assertEqual(v.stock_qty, 5)
        self.assertEqual(v.movements.count(), 1)  # الرصيد الابتدائي ليه سجل
        # التعديل العادي مبيغيّرش المخزون
        r = self.client.patch(f"/admin/api/products/{r.json()['id']}/", {
            "variants_input": [{"color": self.color.id, "size": self.size.id, "stock_qty": 99}]}, format="json")
        v.refresh_from_db()
        self.assertEqual(v.stock_qty, 5)

    def test_image_upload_makes_webp(self):
        self.client.force_login(self.admin)
        v = make_variant(500, "x", self.color, self.size)
        with override_settings(MEDIA_ROOT=__import__("tempfile").mkdtemp()):
            r = self.client.post(f"/admin/api/products/{v.product_id}/images/", {"images": [png()]}, format="multipart")
        self.assertEqual(r.status_code, 201, r.content)
        self.assertTrue(r.json()[0]["url"].endswith("-800.webp"))

    def test_promotion_validation_and_preview(self):
        self.client.force_login(self.admin)
        make_variant(1000, "coat", self.color, self.size)
        now = timezone.now()
        base = {"name": "شتا", "slug": "winter70", "type": "percentage", "value": "70", "scope": "store",
                "start_at": now.isoformat(), "end_at": (now + timedelta(days=5)).isoformat()}
        bad = {**base, "slug": "bad", "type": "bundle", "bundle_qty": 2, "bundle_pay": 5}
        self.assertEqual(self.client.post("/admin/api/promotions/", bad, format="json").status_code, 400)
        r = self.client.post("/admin/api/promotions/preview/", base, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(Decimal(str(r.json()["products"][0]["new_price"])), Decimal("300"))
        self.assertIn("70%", r.json()["headline"])

    def test_promotion_auto_slug_strips_symbols(self):
        self.client.force_login(self.admin)
        now = timezone.now()
        payload = {
            "name": "خصم الشتاء 70 %",
            "slug": "",
            "type": "percentage",
            "value": "70",
            "scope": "store",
            "start_at": now.isoformat(),
            "end_at": (now + timedelta(days=3)).isoformat(),
        }
        r1 = self.client.post("/admin/api/promotions/", payload, format="json")
        self.assertEqual(r1.status_code, 201, r1.content)
        self.assertEqual(r1.json()["slug"], "خصم-الشتاء-70")
        payload_no_slug = {k: v for k, v in payload.items() if k != "slug"}
        r2 = self.client.post("/admin/api/promotions/", payload_no_slug, format="json")
        self.assertEqual(r2.status_code, 201, r2.content)
        self.assertEqual(r2.json()["slug"], "خصم-الشتاء-70-2")

    def test_csv_import(self):
        self.client.force_login(self.admin)
        csv_text = "name,collection,color,size,stock,price\nتيشيرت,الصيف,أسود,M,4,300\nتيشيرت,الصيف,أسود,M,7,300\n"
        f = SimpleUploadedFile("p.csv", csv_text.encode(), content_type="text/csv")
        r = self.client.post("/admin/api/products/import", {"file": f}, format="multipart")
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(Variant.objects.get().stock_qty, 7)
        self.assertEqual(r.json()["errors"], [])

    def test_hero_banners_auto_populate_and_skip_empty(self):
        v = make_variant(500, "hot", self.color, self.size, stock_qty=3)
        Banner.objects.create(title="جديد", source="new")
        Banner.objects.create(title="تخفيضات", source="sale")  # مفيش منتج عليه خصم => مبيظهرش
        r = self.client.get("/api/banners")
        data = r.json()
        self.assertEqual([b["title"] for b in data], ["جديد"])
        self.assertEqual(data[0]["products"][0]["slug"], "hot")
        v.stock_qty = 0
        v.save()
        self.assertEqual(self.client.get("/api/banners").json(), [])  # المخلّص مبيظهرش

    def test_expired_banner_hidden(self):
        make_variant(500, "p1", self.color, self.size)
        Banner.objects.create(title="قديم", source="new", end_at=timezone.now() - timedelta(hours=1))
        self.assertEqual(self.client.get("/api/banners").json(), [])

    def test_active_promotion_appears_in_public_api_banners_and_on_sale(self):
        from apps.promotions.models import Promotion

        v = make_variant(500, "winter-jacket", self.color, self.size, stock_qty=4)
        other_coll = Collection.objects.create(slug="summer", name_ar="الصيف")
        Product.objects.create(slug="summer-tee", name_ar="تيشيرت", collection=other_coll, base_price=Decimal("200"))
        now = timezone.now()
        p = Promotion.objects.create(
            name="خصم الشتاء 70 %", slug="winter-70", type="percentage", value=Decimal("70"),
            scope="collection", scope_ids=[v.product.collection_id],
            start_at=now - timedelta(hours=1), end_at=now + timedelta(days=2),
        )
        # كوبون / منتهي لا يظهران
        Promotion.objects.create(
            name="سري", slug="secret", type="percentage", value=Decimal("10"), coupon_code="VIP10",
            start_at=now - timedelta(hours=1), end_at=now + timedelta(days=2),
        )
        Promotion.objects.create(
            name="منتهي", slug="old", type="percentage", value=Decimal("10"),
            start_at=now - timedelta(days=5), end_at=now - timedelta(days=1),
        )
        promos = self.client.get("/api/promotions").json()
        self.assertEqual([x["id"] for x in promos], [p.id])
        self.assertEqual(promos[0]["text"], "-70%")
        self.assertEqual(promos[0]["href"], f"/collections/{v.product.collection.slug}")

        banners = self.client.get("/api/banners").json()
        self.assertEqual(len(banners), 1)
        self.assertEqual(banners[0]["title"], "خصم الشتاء 70 %")
        self.assertEqual(banners[0]["cta_link"], f"/collections/{v.product.collection.slug}")
        self.assertEqual([x["slug"] for x in banners[0]["products"]], ["winter-jacket"])

        on_sale = self.client.get("/api/products?on_sale=1").json()["results"]
        self.assertEqual([x["slug"] for x in on_sale], ["winter-jacket"])

        # بانر يدوي بمصدر "sale" بيسحب المنتجات المشمولة في العرض برضه
        b = Banner.objects.create(title="بانر خصم", source="sale", sort=1)
        banners_with_manual = self.client.get("/api/banners").json()
        manual_slide = next(x for x in banners_with_manual if x["id"] == b.id)
        self.assertEqual([x["slug"] for x in manual_slide["products"]], ["winter-jacket"])

    def test_reports(self):
        self.client.force_login(self.admin)
        r = self.client.get("/admin/api/reports/summary")
        self.assertEqual(r.status_code, 200)
        self.assertIn("top_products", r.json())

    def test_payment_review_and_overview_workflow(self):
        from apps.customers.models import Customer
        from apps.orders.models import Order, OrderEvent
        from apps.payments.models import PaymentProof

        self.client.force_login(self.admin)
        cust = Customer.objects.create(phone="+201000000099", name="أحمد")
        o = Order.objects.create(
            number=9001, customer=cust, address_snapshot={"governorate": "القاهرة", "city": "مدينة نصر"},
            status="pending", subtotal=Decimal("500"), shipping=Decimal("50"),
            deposit_amount=Decimal("100"), total=Decimal("550"),
            amount_due_on_delivery=Decimal("450"), payment_method="instapay",
        )
        p1 = PaymentProof.objects.create(order=o, image_key="proofs/test1.jpg", amount_claimed=Decimal("50"), reference_no="REF-1")
        p2 = PaymentProof.objects.create(order=o, image_key="proofs/test2.jpg", amount_claimed=Decimal("100"), reference_no="REF-2")

        # overview + counts
        ov = self.client.get("/admin/api/overview")
        self.assertEqual(ov.status_code, 200, ov.content)
        self.assertEqual(ov.json()["counts"]["pending_payments"], 2)
        self.assertEqual(ov.json()["counts"]["by_status"]["pending"], 1)

        # queue with counts
        q = self.client.get("/admin/api/payments?status=pending&with_counts=1").json()
        self.assertEqual(q["counts"], {"pending": 2, "approved": 0, "rejected": 0})
        self.assertEqual(len(q["results"]), 2)

        # order detail includes full proof metadata
        od = self.client.get(f"/admin/api/orders/{o.id}").json()
        self.assertEqual(len(od["proofs"]), 2)
        self.assertTrue(od["proofs"][0]["image"].startswith("/admin/api/proofs/"))

        # reject requires reason
        self.assertEqual(self.client.post(f"/admin/api/orders/{o.id}/reject-payment", {"proof_id": p1.id, "reason": ""}, format="json").status_code, 400)
        # reject p1 logs order event & keeps order pending
        rr = self.client.post(f"/admin/api/orders/{o.id}/reject-payment", {"proof_id": p1.id, "reason": "المبلغ ناقص"}, format="json")
        self.assertEqual(rr.status_code, 200, rr.content)
        o.refresh_from_db()
        self.assertEqual(o.status, "pending")
        self.assertTrue(OrderEvent.objects.filter(order=o, note__icontains="المبلغ ناقص").exists())

        # double review rejected -> 400
        self.assertEqual(self.client.post(f"/admin/api/orders/{o.id}/confirm-payment", {"proof_id": p1.id}, format="json").status_code, 400)

        # approve p2 -> moves order to paid
        ar = self.client.post(f"/admin/api/orders/{o.id}/confirm-payment", {"proof_id": p2.id}, format="json")
        self.assertEqual(ar.status_code, 200, ar.content)
        self.assertEqual(ar.json()["order_status"], "paid")
        o.refresh_from_db()
        self.assertEqual(o.status, "paid")
        p2.refresh_from_db()
        self.assertEqual(p2.reviewed_by, "boss")

        # double approve -> 400
        self.assertEqual(self.client.post(f"/admin/api/orders/{o.id}/confirm-payment", {"proof_id": p2.id}, format="json").status_code, 400)

        # search orders by #number
        found = self.client.get("/admin/api/orders?q=%239001").json()
        self.assertEqual([x["number"] for x in found], [9001])


class ImageUrlTests(APITestCase):
    """جذر مشكلة الصور: الروابط لازم تتحوّل لكاملة، والمقاسات التلاتة تتعرض."""

    def setUp(self):
        self.color = Color.objects.create(name_ar="بيج", slug="beige", hex="#d9c3a0")
        self.size = Size.objects.create(label="L", kind="adult", sort=1)

    def test_relative_image_urls_become_absolute(self):
        from apps.catalog.models import ProductImage
        v = make_variant(500, "img1", self.color, self.size)
        ProductImage.objects.create(product=v.product, url="/media/products/a-800.webp",
                                    url_400="/media/products/a-400.webp", url_800="/media/products/a-800.webp",
                                    url_1600="/media/products/a-1600.webp", width=800, height=1066)
        Banner.objects.create(title="b", source="new", image="/media/products/bg.webp")
        d = self.client.get("/api/products/img1").json()["images"][0]
        for k in ("url", "url_400", "url_800", "url_1600"):
            self.assertTrue(d[k].startswith("http://testserver/media/products/"), d[k])
        self.assertTrue(self.client.get("/api/banners").json()[0]["image"].startswith("http://testserver/"))
        cover = self.client.get("/api/products").json()["results"][0]["cover"]
        self.assertTrue(cover["url_400"].startswith("http://testserver/"))

    @override_settings(PUBLIC_BASE_URL="https://api.x5.test")
    def test_public_base_url_wins(self):
        from apps.core.media import absolutize
        self.assertEqual(absolutize("/media/products/x.webp"), "https://api.x5.test/media/products/x.webp")
        self.assertEqual(absolutize("https://cdn.x5.test/x.webp"), "https://cdn.x5.test/x.webp")

    def test_old_image_without_sizes_falls_back(self):
        from apps.catalog.models import ProductImage
        v = make_variant(500, "img2", self.color, self.size)
        ProductImage.objects.create(product=v.product, url="/media/products/old.webp")
        d = self.client.get("/api/products/img2").json()["images"][0]
        self.assertEqual(d["url_400"], d["url"])

    def test_upload_stores_three_sizes_with_own_sort(self):
        admin = get_user_model().objects.create_user("boss2", password="x", is_staff=True)
        self.client.force_login(admin)
        v = make_variant(500, "img3", self.color, self.size)
        with override_settings(MEDIA_ROOT=__import__("tempfile").mkdtemp()):
            r = self.client.post(f"/admin/api/products/{v.product_id}/images", {"images": [png(), png()]}, format="multipart")
        self.assertEqual(r.status_code, 201, r.content)
        imgs = r.json()
        self.assertTrue(imgs[0]["url_400"].endswith("-400.webp") and imgs[0]["url_1600"].endswith("-1600.webp"))
        self.assertEqual([i["sort"] for i in imgs], [1, 2])
