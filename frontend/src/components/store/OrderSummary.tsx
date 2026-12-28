import { Badge } from "@/components/ui";
import { egp } from "@/lib/format";
import type { CartPrice } from "@/types";

/** ملخص الفاتورة. كل رقم هنا جاي جاهز من السيرفر. */
export function OrderSummary({ price, showShipping }: { price: CartPrice; showShipping?: boolean }) {
  const Row = ({ k, v, strong, tone }: { k: string; v: string; strong?: boolean; tone?: "success" }) => (
    <div className={`flex items-baseline justify-between gap-3 ${strong ? "border-t border-line pt-3 text-lg font-bold" : "text-sm"}`}>
      <dt className={strong ? "" : "text-ink-muted"}>{k}</dt><dd className={`price ${tone === "success" ? "font-bold text-success-fg" : ""}`}>{v}</dd>
    </div>
  );
  const disc = Number(price.discount_total) > 0;
  return (
    <div className="rounded-xl border border-line bg-surface-muted/60 p-5 shadow-xs">
      <dl className="space-y-3">
        <Row k="المجموع" v={egp(price.subtotal)} />
        {disc && <Row k="الخصم" v={`- ${egp(price.discount_total)}`} tone="success" />}
        {showShipping && price.shipping != null && <Row k="الشحن" v={Number(price.shipping) === 0 ? "مجاني" : egp(price.shipping)} />}
        {showShipping && price.total != null
          ? <Row k="الإجمالي" v={egp(price.total)} strong />
          : <Row k="بعد الخصم" v={egp(Number(price.subtotal) - Number(price.discount_total))} strong />}
      </dl>
      {price.applied.length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{price.applied.map((a) => <Badge key={a} tone="success">{a}</Badge>)}</div>}
      {price.warnings.length > 0 && <ul className="mt-4 space-y-1 rounded-lg bg-warning-bg p-3 text-sm text-warning-fg ring-1 ring-inset ring-warning/20">{price.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
      {showShipping && price.deposit_amount != null && Number(price.deposit_amount) > 0 && (
        <div className="mt-4 space-y-1.5 rounded-lg bg-yellow-50 p-3.5 text-sm ring-1 ring-inset ring-yellow-300/70">
          <div className="flex justify-between"><span>العربون المطلوب الآن</span><b className="price text-navy-900">{egp(price.deposit_amount)}</b></div>
          <div className="flex justify-between text-ink-muted"><span>المتبقي عند الاستلام</span><span className="price">{egp(price.amount_due_on_delivery!)}</span></div>
        </div>
      )}
    </div>
  );
}
