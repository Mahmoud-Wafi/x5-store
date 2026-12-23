"""حجز وتحرير المخزون. كله جوه transaction وذرّي على مستوى الـDB."""
from django.db import connection, transaction
from django.db.models import F

from apps.catalog.models import StockMovement, Variant


class OutOfStock(Exception):
    def __init__(self, variant_id):
        self.variant_id = variant_id
        super().__init__(f"المخزون خلص للـvariant {variant_id}")


@transaction.atomic
def reserve(variant_id: int, qty: int, order=None):
    with connection.cursor() as cur:
        cur.execute(
            """
            UPDATE catalog_variant
               SET reserved_qty = reserved_qty + %s
             WHERE id = %s AND is_active AND stock_qty - reserved_qty >= %s
         RETURNING id
            """,
            [qty, variant_id, qty],
        )
        if cur.fetchone() is None:
            raise OutOfStock(variant_id)  # الـAPI بترجع 409
    StockMovement.objects.create(
        variant_id=variant_id, delta=-qty, reason=StockMovement.Reason.ORDER_RESERVED, order=order
    )


@transaction.atomic
def release(variant_id: int, qty: int, order=None, reason=StockMovement.Reason.ORDER_RELEASED):
    Variant.objects.filter(pk=variant_id, reserved_qty__gte=qty).update(
        reserved_qty=F("reserved_qty") - qty
    )
    StockMovement.objects.create(variant_id=variant_id, delta=qty, reason=reason, order=order)


@transaction.atomic
def commit_sale(variant_id: int, qty: int, order=None):
    """عند التسليم: ينقص stock_qty و reserved_qty بنفس الكمية."""
    Variant.objects.filter(pk=variant_id).update(
        stock_qty=F("stock_qty") - qty, reserved_qty=F("reserved_qty") - qty
    )
    StockMovement.objects.create(
        variant_id=variant_id, delta=-qty, reason=StockMovement.Reason.SOLD, order=order
    )


@transaction.atomic
def manual_adjust(variant_id: int, delta: int, note: str = "", by: str = "admin"):
    v = Variant.objects.select_for_update().get(pk=variant_id)
    if v.stock_qty + delta < v.reserved_qty:
        raise ValueError("المخزون مينفعش ينزل تحت المحجوز")
    v.stock_qty += delta
    v.save(update_fields=["stock_qty"])
    StockMovement.objects.create(
        variant=v, delta=delta, reason=StockMovement.Reason.MANUAL, note=note, created_by=by
    )


