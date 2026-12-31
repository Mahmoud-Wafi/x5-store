from decimal import Decimal

from django.test import TestCase
from rest_framework.test import APIClient

from apps.catalog.models import Collection, Color, Product, Size, Variant
from apps.customers.models import Customer
from apps.orders.services.create_order import create_order
from apps.shipping.models import ShippingRate


class AccountApiTests(TestCase):
    def setUp(self):
        coll = Collection.objects.create(slug="c", name_ar="ق")
        self.color = Color.objects.create(name_ar="بيج", slug="beige", hex="#d9c3a0")
        self.size = Size.objects.create(label="L", kind="adult", sort=1)
        ShippingRate.objects.create(governorate="القاهرة", price=Decimal("60"))
        self.p1 = Product.objects.create(slug="p1", name_ar="p1", collection=coll, base_price=100)
        self.p2 = Product.objects.create(slug="p2", name_ar="p2", collection=coll, base_price=100)
        self.v1 = Variant.objects.create(product=self.p1, color=self.color, size=self.size, sku="p1", stock_qty=5, cost_price=0)
        self.me = Customer.objects.create(phone="+201000000010")
        self.other = Customer.objects.create(phone="+201000000011")

    def login(self, customer):
        c = APIClient()
        s = c.session
        s["customer_id"] = customer.id
        s.save()
        return c

    def test_requires_login(self):
        for url in ["/api/me/wishlist", "/api/me/orders", "/api/me/addresses"]:
            self.assertEqual(APIClient().get(url).status_code, 401)

    def test_wishlist_merge_remove_and_isolation(self):
        c = self.login(self.me)
        r = c.post("/api/me/wishlist", {"slugs": ["p1", "p2", "p1", "nope"]}, format="json")
        self.assertEqual(sorted(r.json()["slugs"]), ["p1", "p2"])
        self.assertEqual(c.delete("/api/me/wishlist/p1").json()["slugs"], ["p2"])
        self.assertEqual(self.login(self.other).get("/api/me/wishlist").json()["slugs"], [])

    def test_my_orders_only_mine(self):
        addr = {"governorate": "القاهرة", "city": "م", "street": "ش"}
        create_order(self.me, [{"variant_id": self.v1.id, "qty": 2}], addr, "cod")
        r = self.login(self.me).get("/api/me/orders").json()
        self.assertEqual(len(r), 1)
        self.assertEqual(r[0]["items_count"], 2)
        self.assertEqual(r[0]["lines_count"], 1)
        self.assertEqual(self.login(self.other).get("/api/me/orders").json(), [])


class SavedCartTests(AccountApiTests):
    def test_cart_roundtrip_and_validation(self):
        c = self.login(self.me)
        body = {"items": [
            {"variant_id": self.v1.id, "qty": 2, "name": "x", "label": "بيج / L", "slug": "p1", "image": ""},
            {"variant_id": 999999, "qty": 1},
            {"variant_id": self.v1.id, "qty": 0},
        ], "coupon": "ABC"}
        r = c.put("/api/me/cart", body, format="json").json()
        self.assertEqual([i["variant_id"] for i in r["items"]], [self.v1.id])
        self.assertEqual(c.get("/api/me/cart").json()["coupon"], "ABC")
        self.assertEqual(self.login(self.other).get("/api/me/cart").json()["items"], [])
        self.assertEqual(APIClient().get("/api/me/cart").status_code, 401)

    def test_price_lines_report_available(self):
        r = APIClient().post("/api/cart/price", {"items": [{"variant_id": self.v1.id, "qty": 2}]}, format="json").json()
        self.assertEqual(r["lines"][0]["available"], 5)
