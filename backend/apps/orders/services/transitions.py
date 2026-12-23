from django.db import transaction
from django.db.models import F
from django.utils import timezone

from apps.catalog.services import stock
from apps.customers.models import Customer
from apps.orders.models import Order, OrderEvent
from apps.promotions.models import Promotion

ALLOWED = {
    "pending": {"paid", "cancelled"},
    "paid": {"ready", "cancelled"},
    "ready": {"shipped", "cancelled"},
    "shipped": {"delivered", "returned", "cancelled"},
    "delivered": set(),
    "cancelled": set(),
    "returned": set(),
}


class InvalidTransition(Exception):
    pass


@transaction.atomic
def move(order: Order, to: str, actor="admin", note=""):
    order = Order.objects.select_for_update().get(pk=order.pk)
    if to not in ALLOWED[order.status]:
        raise InvalidTransition(f"{order.status} -> {to}")
    prev = order.status
    order.status = to
    now = timezone.now()
    if to == "paid":
        order.confirmed_at = now
    elif to == "shipped":
        order.shipped_at = now
    elif to in ("delivered", "cancelled", "returned"):
        order.closed_at = now
    order.save()

    if to == "cancelled":
        _release_items(order)
    elif to == "delivered":
        for it in order.items.all():
            stock.commit_sale(it.variant_id, it.qty, order=order)
        # العدّاد بيزيد بس عند التسليم
        Customer.objects.filter(pk=order.customer_id).update(
            orders_completed_count=F("orders_completed_count") + 1
        )
        for promo_id in order.items.exclude(promotion=None).values_list("promotion_id", flat=True).distinct():
            Promotion.objects.filter(pk=promo_id).update(used_count=F("used_count") + 1)

    OrderEvent.objects.create(order=order, from_status=prev, to_status=to, actor=actor, note=note)

    if to == "shipped":
        from apps.shipping.bosta import create_bosta_delivery

        transaction.on_commit(lambda: create_bosta_delivery.delay(order.pk))
    if to in ("paid", "shipped"):
        from apps.notifications.tasks import send_order_whatsapp

        transaction.on_commit(lambda: send_order_whatsapp.delay(order.pk, to))
    return order


def _release_items(order: Order):
    for it in order.items.all():
        stock.release(it.variant_id, it.qty, order=order)
