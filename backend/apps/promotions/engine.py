"""
محرك العروض. دالة واحدة بيستخدمها السيرفر وقت الأوردر وشاشة المعاينة في الأدمن.
السعر الأصلي (Product.base_price) مبيتلمسش؛ الخصم بيتحسب هنا ويتحفظ في OrderItem.
"""
from dataclasses import dataclass, field
from decimal import ROUND_HALF_UP, Decimal

from django.db.models import Q
from django.utils import timezone

from apps.core.models import StoreSettings
from apps.promotions.models import Promotion

TWO = Decimal("0.01")


def q(x) -> Decimal:
    return Decimal(x).quantize(TWO, rounding=ROUND_HALF_UP)


@dataclass
class Unit:
    variant: object
    original: Decimal  # السعر الأصلي
    price: Decimal  # بعد sale_price/override
    discount: Decimal = Decimal("0")
    gift: bool = False
    promotion: Promotion | None = None


@dataclass
class PricedLine:
    variant: object
    qty: int
    original_unit_price: Decimal
    unit_price: Decimal
    discount_amount: Decimal
    promotion: Promotion | None
    is_gift: bool
    line_total: Decimal


@dataclass
class CartResult:
    lines: list[PricedLine] = field(default_factory=list)
    subtotal: Decimal = Decimal("0")
    discount_total: Decimal = Decimal("0")
    applied: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)


def base_unit_price(variant, now=None):
    now = now or timezone.now()
    p = variant.product
    if variant.price_override is not None:
        return variant.price_override
    on_sale = (
        p.sale_price is not None
        and (p.sale_start is None or p.sale_start <= now)
        and (p.sale_end is None or now <= p.sale_end)
    )
    return p.sale_price if on_sale else p.base_price


def active_promotions(coupon_code: str | None = None, now=None):
    now = now or timezone.now()
    qs = Promotion.objects.filter(is_active=True, start_at__lte=now, end_at__gte=now)
    cond = Q(coupon_code__isnull=True) | Q(coupon_code="")
    if coupon_code:
        cond |= Q(coupon_code__iexact=coupon_code)
    qs = qs.filter(cond).order_by("-priority", "-id")
    return [p for p in qs if p.max_uses is None or p.used_count < p.max_uses]


def covers(promo: Promotion, variant) -> bool:
    if promo.scope == Promotion.Scope.STORE or not promo.scope_ids:
        return True
    ids = set(promo.scope_ids)
    return {
        Promotion.Scope.COLLECTION: variant.product.collection_id,
        Promotion.Scope.PRODUCT: variant.product_id,
        Promotion.Scope.VARIANT: variant.id,
    }[promo.scope] in ids


def _promo_value(promo: Promotion, units: list[Unit]) -> Decimal:
    total = sum((u.price for u in units), Decimal("0"))
    if promo.type == Promotion.Type.PERCENTAGE:
        return total * promo.value / 100
    return min(promo.value, total)


def price_cart(items, coupon_code=None, now=None, promos=None) -> CartResult:
    """items: [(variant, qty)] — variant مجلوب معاه product."""
    settings = StoreSettings.load()
    promos = promos if promos is not None else active_promotions(coupon_code, now)
    units: list[Unit] = []
    for variant, qty in items:
        price = q(base_unit_price(variant, now))
        units += [Unit(variant, q(variant.product.base_price), price) for _ in range(qty)]

    res = CartResult()
    res.subtotal = sum((u.price for u in units), Decimal("0"))

    # 1) الباندل الأول: بيشتغل لوحده، والقطع اللي داخلة فيه بتتشال من باقي العروض
    free_units: list[Unit] = []
    pool = list(units)
    bundles_used = 0
    for promo in [p for p in promos if p.type in (Promotion.Type.BUNDLE, Promotion.Type.BUY_X_GET_Y)]:
        if promo.type == Promotion.Type.BUY_X_GET_Y:
            bq, pay = (promo.buy_qty or 0) + (promo.get_qty or 0), promo.buy_qty or 0
        else:
            bq, pay = promo.bundle_qty or 0, promo.bundle_pay or 0
        if bq <= 0 or pay <= 0 or pay >= bq:
            continue
        covered = sorted((u for u in pool if covers(promo, u.variant)), key=lambda u: -u.price)
        if promo.min_subtotal and sum((u.price for u in covered), Decimal("0")) < promo.min_subtotal:
            continue
        n = min(len(covered) // bq, promo.max_bundles_per_order, settings.max_bundles_per_order)
        for b in range(n):
            chunk = covered[b * bq : (b + 1) * bq]
            for u in chunk[pay:]:  # بيدفع أعلى `pay` قطعة، الباقي ببلاش
                u.gift, u.promotion, u.discount = True, promo, u.price
                free_units.append(u)
            for u in chunk[:pay]:
                u.promotion = promo
            pool = [u for u in pool if u not in chunk]
            bundles_used += 1
        if n:
            res.applied.append(promo.name)

    # 2) عروض النسبة/المبلغ الثابت على اللي فاضل
    simple = [p for p in promos if p.type in (Promotion.Type.PERCENTAGE, Promotion.Type.FIXED_AMOUNT)]
    chosen: list[Promotion] = []
    candidates = []
    for p in simple:
        cov = [u for u in pool if covers(p, u.variant)]
        if not cov:
            continue
        if p.min_subtotal and sum((u.price for u in cov), Decimal("0")) < p.min_subtotal:
            continue
        candidates.append((p, cov))
    if candidates:
        non_stack = [c for c in candidates if not c[0].stackable]
        stack = [c for c in candidates if c[0].stackable]
        if non_stack:
            best = max(non_stack, key=lambda c: (_promo_value(c[0], c[1]), c[0].priority))
            chosen.append(best)
        chosen += stack
    for p, cov in chosen:
        remaining = sum((u.price - u.discount for u in cov), Decimal("0"))
        if remaining <= 0:
            continue
        if p.type == Promotion.Type.PERCENTAGE:
            amount = remaining * p.value / 100
        else:
            amount = min(p.value, remaining)
        if p.max_discount_amount is not None:
            amount = min(amount, p.max_discount_amount)
        amount = q(amount)
        # توزيع نسبي على القطع
        allocated = Decimal("0")
        for i, u in enumerate(cov):
            base = u.price - u.discount
            share = amount - allocated if i == len(cov) - 1 else q(amount * base / remaining)
            share = min(share, base)
            u.discount += share
            u.promotion = u.promotion or p
            allocated += share
        res.applied.append(p.name)

    # 3) الحمايات: أرضية التكلفة + سقف عام على السلة
    for u in units:
        if u.gift:
            continue
        floor = q(u.variant.cost_price or 0)
        if u.price - u.discount < floor:
            u.discount = max(Decimal("0"), u.price - floor)
            res.warnings.append("العرض اتقص عشان ميوصلش تحت التكلفة")
    cap = res.subtotal * settings.max_cart_discount_percent / 100
    total_disc = sum((u.discount for u in units), Decimal("0"))
    if total_disc > cap and total_disc > 0:
        ratio = cap / total_disc
        for u in units:
            if not u.gift:
                u.discount = q(u.discount * ratio)
        res.warnings.append("الخصم اتقص للسقف العام")

    # 4) تجميع الأسطر: المدفوع مجمّع بالـvariant، والمجاني سطر لوحده
    grouped: dict[tuple, PricedLine] = {}
    for u in units:
        key = (u.variant.id, u.gift, u.promotion.id if u.promotion else None, u.price, u.discount)
        if key in grouped:
            line = grouped[key]
            line.qty += 1
        else:
            line = PricedLine(
                variant=u.variant, qty=1, original_unit_price=u.original,
                unit_price=Decimal("0") if u.gift else q(u.price - u.discount),
                discount_amount=q(u.discount), promotion=u.promotion, is_gift=u.gift,
                line_total=Decimal("0"),
            )
            grouped[key] = line
    for line in grouped.values():
        line.line_total = q(line.unit_price * line.qty)
    res.lines = list(grouped.values())
    res.discount_total = q(sum((u.discount for u in units), Decimal("0")))
    return res
