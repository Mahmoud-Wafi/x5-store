import requests
from celery import shared_task
from django.conf import settings
from django.utils import timezone

from apps.orders.models import Order

from .models import Notification

TEMPLATES = {
    "paid": "order_paid",
    "shipped": "order_shipped",
    "pending_reminder": "order_pending_reminder",
}


@shared_task
def send_order_whatsapp(order_id: int, event: str):
    """المتصفح مبيبعتش واتساب أبدًا. السيرفر بس، عبر Cloud API بـtemplate معتمد."""
    order = Order.objects.select_related("customer").get(pk=order_id)
    note = Notification.objects.create(order=order, template=TEMPLATES[event])
    if not settings.WHATSAPP_TOKEN:
        note.status = "failed"
        note.save(update_fields=["status"])
        return "no-token"
    resp = requests.post(
        f"https://graph.facebook.com/v20.0/{settings.WHATSAPP_PHONE_NUMBER_ID}/messages",
        headers={"Authorization": f"Bearer {settings.WHATSAPP_TOKEN}"},
        json={
            "messaging_product": "whatsapp",
            "to": order.customer.phone.lstrip("+"),
            "type": "template",
            "template": {
                "name": TEMPLATES[event],
                "language": {"code": "ar"},
                "components": [{"type": "body", "parameters": [
                    {"type": "text", "text": str(order.number)}]}],
            },
        },
        timeout=15,
    )
    ok = resp.status_code == 200
    note.status = "sent" if ok else "failed"
    note.sent_at = timezone.now() if ok else None
    if ok:
        note.provider_id = resp.json().get("messages", [{}])[0].get("id", "")
    note.save()
