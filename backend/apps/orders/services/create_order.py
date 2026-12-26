import math
from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from apps.catalog.models import Variant
from apps.catalog.services import stock
from apps.core.models import StoreSettings
from apps.customers.models import Address, Customer
from apps.orders.models import Order, OrderEvent, OrderItem
from apps.promotions.engine import price_cart
from apps.promotions.models import PromotionRedemption
from apps.shipping.models import ShippingRate


def compute_deposit(total: Decimal, is_first_order: bool) -> Decimal:
    """السيرفر هو اللي بيحسب العربون. ممنوع يجي من العميل."""
    if not is_first_order:
        return Decimal("0")
    s = StoreSettings.load()
    pct = (total * s.deposit_percent / 100).quantize(Decimal("1"))
    return max(Decimal(s.deposit_min), pct)


def _next_number() -> int:
    last = Order.objects.order_by("-number").values_list("number", flat=True).first()
    return (last or 1000) + 1


@transaction.atomic
def create_order(customer: Customer, items, address: dict, payment_method: str,
                 note: str = "", coupon_code: str | None = None, idempotency_key: str | None = None):
    # Idempotency: الدبل تاتش ميعملش أوردرين
    if idempotency_key:
        existing = Order.objects.filter(idempotency_key=idempotency_key).first()
        if existing:
            return existing

    StoreSettings.objects.select_for_update().get_or_create(pk=1)  # قفل لترقيم الأوردرات
    variants = {
        v.id: v for v in Variant.objects.select_related("product").filter(
            id__in=[i["variant_id"] for i in items], is_active=True, product__is_active=True
        )
    }
    cart = []
    for it in items:
        v = variants.get(it["variant_id"])
        if v is None or it["qty"] < 1:
            raise ValueError("منتج غير متاح")
        cart.append((v, it["qty"]))

    priced = price_cart(cart, coupon_code)
    rate = ShippingRate.objects.filter(governorate=address.get("governorate"), is_active=True).first()
    if rate is None:
        raise ValueError("المحافظة دي مش متاحة للشحن حاليًا")  # الـview بيحولها 400
    shipping = rate.price

    is_first = customer.orders_completed_count == 0
    after_discount = priced.subtotal - priced.discount_total
    deposit = compute_deposit(after_discount, is_first)  # على الإجمالي بعد الخصم، من غير الشحن
    total = after_discount + shipping

    order = Order.objects.create(
        number=_next_number(), customer=customer, address_snapshot=address,
        subtotal=priced.subtotal, discount_total=priced.discount_total,
        coupon_code=coupon_code or "", shipping=shipping, deposit_amount=deposit,
        total=total, amount_due_on_delivery=total - deposit, payment_method=payment_method,
        customer_note=note, is_first_order=is_first, idempotency_key=idempotency_key,
    )
    for line in priced.lines:
        v = line.variant
        OrderItem.objects.create(
            order=order, variant=v, name_snapshot=v.product.name_ar,
            variant_snapshot=f"{v.color.name_ar} / {v.size.label}",
            original_unit_price=line.original_unit_price, unit_price=line.unit_price,
            discount_amount=line.discount_amount, promotion=line.promotion,
            promotion_name=line.promotion.name if line.promotion else "",
            is_gift=line.is_gift, qty=line.qty, line_total=line.line_total,
        )
        stock.reserve(v.id, line.qty, order=order)  # يرفع OutOfStock -> 409

    for promo in {l.promotion for l in priced.lines if l.promotion}:
        PromotionRedemption.objects.create(
            promotion=promo, order=order, customer=customer,
            amount=sum(l.discount_amount * l.qty for l in priced.lines if l.promotion == promo),
        )
    OrderEvent.objects.create(order=order, from_status="", to_status=order.status, actor="customer")
    return order
