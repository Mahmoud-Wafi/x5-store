"use client";
import Link from "next/link";
import { egp } from "@/lib/format";
import { useCartPrice } from "@/hooks/useCartPrice";
import { useCart } from "@/store/cart";

export default function CartPage() {
  const { items, setQty } = useCart();
  const price = useCartPrice();
  if (!items.length) return <p>السلة فاضية.</p>;
  return (
    <div className="space-y-4">
      {items.map((i) => (
        <div key={i.variant_id} className="flex items-center justify-between rounded border p-3">
          <span>{i.name} — {i.label}</span>
          <input type="number" min={0} value={i.qty} className="w-16 rounded border p-1"
                 onChange={(e) => setQty(i.variant_id, Number(e.target.value))} />
        </div>
      ))}
      {price && (
        <div className="space-y-1 rounded bg-gray-50 p-4">
          <div>المجموع: {egp(price.subtotal)}</div>
          {Number(price.discount_total) > 0 && <div>الخصم: -{egp(price.discount_total)} ({price.applied.join("، ")})</div>}
          <div className="font-bold">بعد الخصم: {egp(Number(price.subtotal) - Number(price.discount_total))}</div>
        </div>
      )}
      <Link href="/checkout" className="inline-block rounded-lg bg-brand-yellow px-5 py-3 font-bold text-brand-navy">إتمام الشراء</Link>
    </div>
  );
}
