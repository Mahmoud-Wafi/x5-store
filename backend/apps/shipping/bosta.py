"""
تكامل بوسطا. غير مجرّب على حساب حقيقي: راجع الحقول مع توثيق بوسطا (docs.bosta.co) قبل التفعيل.
بيشتغل بس لو BOSTA_API_KEY مضبوط، وإلا بيتجاهل.
"""
import requests
from celery import shared_task
from django.conf import settings

from apps.orders.models import Order

API = "https://app.bosta.co/api/v2/deliveries"


@shared_task
def create_bosta_delivery(order_id: int):
    if not settings.BOSTA_API_KEY:
        return "disabled"
    o = Order.objects.select_related("customer").prefetch_related("items").get(pk=order_id)
    a = o.address_snapshot
    body = {
        "type": 10,
        "specs": {"packageDetails": {"itemsCount": sum(i.qty for i in o.items.all()),
                                      "description": f"X5 #{o.number}"}},
        "dropOffAddress": {"city": a.get("governorate", ""), "firstLine": f"{a.get('street', '')} {a.get('building', '')}".strip(),
                           "secondLine": a.get("landmark", "")},
        "receiver": {"firstName": o.customer.name or "عميل", "lastName": "X5", "phone": o.customer.phone},
        "cod": float(o.amount_due_on_delivery),
        "businessReference": str(o.number),
    }
    r = requests.post(API, json=body, headers={"Authorization": settings.BOSTA_API_KEY}, timeout=20)
    if r.ok:
        o.tracking_no = str(r.json().get("trackingNumber") or r.json().get("_id", ""))
        o.save(update_fields=["tracking_no"])
    return r.status_code
