from decimal import Decimal
from unittest import mock

from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from apps.catalog.models import Collection, Color, Product, Size, Variant
from apps.customers.models import Customer
from apps.orders.models import Order
from apps.orders.services.create_order import create_order
from apps.shipping.models import ShippingRate

INFO = {"sub": "g-1", "email": "Ali@Gmail.com", "email_verified": True, "name": "Ali"}
VERIFY = "apps.accounts.views.verify_google_token"


@override_settings(GOOGLE_CLIENT_ID="cid.apps.googleusercontent.com")
class GoogleLoginTests(TestCase):
    def setUp(self):
        coll = Collection.objects.create(slug="c", name_ar="ق")
        color = Color.objects.create(name_ar="بيج", slug="beige", hex="#d9c3a0")
        size = Size.objects.create(label="L", kind="adult", sort=1)
        ShippingRate.objects.create(governorate="القاهرة", price=Decimal("60"))
        p = Product.objects.create(slug="p1", name_ar="p1", collection=coll, base_price=100)
        self.v = Variant.objects.create(product=p, color=color, size=size, sku="p1", stock_qty=9, cost_price=0)

    def login(self, info=INFO):
        c = APIClient()
        with mock.patch(VERIFY, return_value=info):
            r = c.post("/api/auth/google", {"credential": "tok"}, format="json")
        return c, r

    def test_creates_customer_and_session(self):
        c, r = self.login()
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["email"], "ali@gmail.com")
        me = c.get("/api/auth/me").json()
        self.assertTrue(me["logged_in"])
        self.assertEqual(Customer.objects.count(), 1)
        c2, _ = self.login()
        self.assertEqual(Customer.objects.count(), 1)

    def test_invalid_token_and_unverified_email(self):
        c = APIClient()
        with mock.patch(VERIFY, side_effect=ValueError("bad")):
            self.assertEqual(c.post("/api/auth/google", {"credential": "x"}, format="json").status_code, 400)
        _, r = self.login({**INFO, "email_verified": False})
        self.assertEqual(r.status_code, 400)
        self.assertEqual(APIClient().post("/api/auth/google", {}, format="json").status_code, 400)
        self.assertFalse(APIClient().get("/api/auth/me").json()["logged_in"])

    @override_settings(GOOGLE_CLIENT_ID="")
    def test_disabled_without_client_id(self):
        _, r = self.login()
        self.assertEqual(r.status_code, 503)

    def test_otp_routes_removed(self):
        self.assertEqual(APIClient().post("/api/auth/otp/verify", {}, format="json").status_code, 404)

    def _order(self, c, **addr):
        body = {"items": [{"variant_id": self.v.id, "qty": 1}], "payment_method": "cod",
                "address": {"governorate": "القاهرة", "city": "مدينة نصر", "street": "ش 1", **addr}}
        return c.post("/api/orders", body, format="json")

    def test_checkout_requires_phone_and_saves_it(self):
        c, _ = self.login()
        self.assertEqual(self._order(c).status_code, 400)
        r = self._order(c, recipient_phone="01012345678")
        self.assertEqual(r.status_code, 201, r.content)
        o = Order.objects.get()
        self.assertEqual(o.contact_phone, "+201012345678")
        self.assertEqual(Customer.objects.get().phone, "+201012345678")
        # التتبّع العام بالرقم اللي اتكتب في الأوردر
        t = APIClient().post("/api/track", {"number": o.number, "phone": "01012345678"}, format="json")
        self.assertEqual(t.status_code, 200)

    def test_link_old_phone_account(self):
        old = Customer.objects.create(phone="+201099999999")
        order = create_order(old, [{"variant_id": self.v.id, "qty": 1}],
                             {"governorate": "القاهرة", "city": "x", "street": "y"}, "cod", "", None, None)
        c, _ = self.login()
        bad = c.post("/api/auth/link-order", {"number": order.number, "phone": "01000000000"}, format="json")
        self.assertEqual(bad.status_code, 404)
        self.assertEqual(Order.objects.get(pk=order.pk).customer_id, old.id)
        ok = c.post("/api/auth/link-order", {"number": order.number, "phone": "01099999999"}, format="json")
        self.assertEqual(ok.status_code, 200, ok.content)
        me = Customer.objects.get(email="ali@gmail.com")
        self.assertEqual(Order.objects.get(pk=order.pk).customer_id, me.id)
        self.assertEqual(me.phone, "+201099999999")
        self.assertFalse(Customer.objects.filter(pk=old.pk).exists())
        self.assertEqual(len(c.get("/api/me/orders").json()), 1)

    def test_link_requires_login(self):
        r = APIClient().post("/api/auth/link-order", {"number": 1, "phone": "0109"}, format="json")
        self.assertEqual(r.status_code, 401)


class CloudinaryStorageTests(TestCase):
    @override_settings(CLOUDINARY_URL="cloudinary://key:secret@demo")
    def test_product_and_private_upload_use_cloudinary(self):
        import io

        from PIL import Image

        from apps.core import storage

        buf = io.BytesIO()
        Image.new("RGB", (50, 50), "red").save(buf, "PNG")
        buf.seek(0)
        calls = []

        def fake_upload(data, **kw):
            calls.append(kw)
            return {"secure_url": f"https://res.cloudinary.com/demo/{kw['public_id']}.webp"}

        with mock.patch("cloudinary.uploader.upload", side_effect=fake_upload):
            out = storage.save_product_image(buf)
            buf2 = io.BytesIO()
            Image.new("RGB", (50, 50)).save(buf2, "PNG")
            buf2.seek(0)
            key = storage.save_private_image(buf2)
        self.assertTrue(out["url"].startswith("https://res.cloudinary.com/demo/products/"))
        self.assertEqual({c["type"] for c in calls[:3]}, {"upload"})
        self.assertEqual(calls[3]["type"], "authenticated")
        self.assertTrue(key.startswith("proofs/") and key.endswith(".jpg"))
        self.assertIn("/authenticated/", storage.cloudinary_private_url(key))
