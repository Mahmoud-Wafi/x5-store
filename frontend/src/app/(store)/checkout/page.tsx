"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { useCart } from "@/store/cart";

export default function Checkout() {
  const router = useRouter();
  const { items, clear } = useCart();
  const [f, setF] = useState({ governorate: "القاهرة", city: "", street: "", payment_method: "instapay", note: "" });
  const [err, setErr] = useState("");
  const key = useState(() => crypto.randomUUID())[0]; // Idempotency-Key

  async function submit() {
    setErr("");
    try {
      const order = await api<{ number: number }>("/api/orders", {
        method: "POST", headers: { "Idempotency-Key": key },
        body: JSON.stringify({
          items: items.map(({ variant_id, qty }) => ({ variant_id, qty })),
          address: { governorate: f.governorate, city: f.city, street: f.street },
          payment_method: f.payment_method, note: f.note,
        }),
      });
      clear();
      router.push(`/orders/${order.number}`);
    } catch (e: any) {
      setErr(e.status === 409 ? "المخزون خلص لواحد من المنتجات" : e.status === 401 ? "سجّل دخول الأول" : e.message);
    }
  }
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="max-w-md space-y-3">
      <input placeholder="المحافظة" value={f.governorate} onChange={set("governorate")} className="w-full rounded border p-2" />
      <input placeholder="المدينة" value={f.city} onChange={set("city")} className="w-full rounded border p-2" />
      <input placeholder="الشارع" value={f.street} onChange={set("street")} className="w-full rounded border p-2" />
      <select value={f.payment_method} onChange={set("payment_method")} className="w-full rounded border p-2">
        <option value="instapay">انستاباي</option>
        <option value="vodafone_cash">فودافون كاش</option>
        <option value="cod">الدفع عند الاستلام</option>
      </select>
      {err && <p className="text-red-600">{err}</p>}
      <Button onClick={submit}>تأكيد الأوردر</Button>
    </div>
  );
}
