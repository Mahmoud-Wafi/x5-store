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

    def test_reports(self):
        self.client.force_login(self.admin)
        r = self.client.get("/admin/api/reports/summary")
        self.assertEqual(r.status_code, 200)
        self.assertIn("top_products", r.json())
