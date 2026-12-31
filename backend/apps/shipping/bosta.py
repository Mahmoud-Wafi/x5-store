"""
تكامل بوسطا. راجع الحقول مع توثيق بوسطا (docs.bosta.co) قبل التفعيل الإنتاجي.
بيشتغل بس لو BOSTA_API_KEY مضبوط، وإلا بيتجاهل.
"""
import logging

import requests
from celery import shared_task
from django.conf import settings

from apps.orders.models import Order, OrderEvent

logger = logging.getLogger(__name__)
API = "https://app.bosta.co/api/v2/deliveries"


@shared_task
def create_bosta_delivery(order_id: int):
    if not settings.BOSTA_API_KEY:
        return "disabled"
    o = Order.objects.select_related("customer").prefetch_related("items").get(pk=order_id)
    a = o.address_snapshot or {}
    body = {
        "type": 10,
        "specs": {"packageDetails": {"itemsCount": sum(i.qty for i in o.items.all()),
                                      "description": f"Arabia Store #{o.number}"}},
        "dropOffAddress": {"city": a.get("governorate", ""), "firstLine": f"{a.get('street', '')} {a.get('building', '')}".strip(),
                           "secondLine": a.get("landmark", "")},
        "receiver": {"firstName": o.customer.name or "عميل", "lastName": "Arabia Store", "phone": o.customer.phone},
        "cod": float(o.amount_due_on_delivery),
        "businessReference": str(o.number),
    }
    try:
        r = requests.post(API, json=body, headers={"Authorization": settings.BOSTA_API_KEY}, timeout=20)
        if r.ok:
            o.tracking_no = str(r.json().get("trackingNumber") or r.json().get("_id", ""))
            o.save(update_fields=["tracking_no"])
            OrderEvent.objects.create(
                order=o, from_status=o.status, to_status=o.status, actor="system",
                note=f"تم إنشاء بوليصة بوسطا: {o.tracking_no}",
            )
        else:
            logger.error("Bosta delivery failed for order %s: %s %s", o.number, r.status_code, r.text[:200])
            OrderEvent.objects.create(
                order=o, from_status=o.status, to_status=o.status, actor="system",
                note=f"تعذّر إنشاء بوليصة بوسطا (HTTP {r.status_code})",
            )
        return r.status_code
    except requests.RequestException as exc:
        logger.error("Bosta delivery error for order %s: %s", o.number, exc)
        OrderEvent.objects.create(
            order=o, from_status=o.status, to_status=o.status, actor="system",
            note="تعذّر الاتصال بشركة الشحن (بوسطا)",
        )
        return "error"
