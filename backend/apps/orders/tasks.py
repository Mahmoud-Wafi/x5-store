from datetime import timedelta

from celery import shared_task
from django.utils import timezone

from apps.core.models import StoreSettings

from .models import Order
from .services.transitions import move


@shared_task
def close_expired_orders():
    """أوردر pending بعد 24 ساعة (إعداد) بيتقفل ويتحرر مخزونه، وقبلها بساعة تذكير."""
    s = StoreSettings.load()
    now = timezone.now()
    expiry = timedelta(hours=s.pending_expiry_hours)
    for o in Order.objects.filter(status="pending", created_at__lte=now - expiry):
        move(o, "cancelled", actor="system", note="تقفيل تلقائي")

    from apps.notifications.tasks import send_order_whatsapp

    remind_at = expiry - timedelta(hours=s.pending_reminder_hours_before)
    window = timedelta(minutes=10)
    for o in Order.objects.filter(
        status="pending", created_at__lte=now - remind_at, created_at__gt=now - remind_at - window
    ):
        send_order_whatsapp.delay(o.pk, "pending_reminder")
