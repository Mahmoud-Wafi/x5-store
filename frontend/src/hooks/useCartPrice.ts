"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useCart } from "@/store/cart";
import type { CartPrice } from "@/types";

/** كل حساب للسعر (خصم، شحن، إجمالي، عربون) بييجي من /api/cart/price. الفرونت مبيجمعش ولا بيطرح فلوس. */
export function useCartPrice(opts: { coupon?: string; governorate?: string } = {}) {
  const items = useCart((s) => s.items);
  const [data, setData] = useState<CartPrice | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!items.length) { setData(null); return; }
    let live = true;
    setLoading(true);
    const t = setTimeout(() => {
      api<CartPrice>("/api/cart/price", {
        method: "POST",
        body: JSON.stringify({ items: items.map(({ variant_id, qty }) => ({ variant_id, qty })), coupon_code: opts.coupon || undefined, governorate: opts.governorate || undefined }),
      })
        .then((d) => { if (live) { setData(d); setError(""); } })
        .catch((e) => { if (live) setError(e.message || "تعذّر حساب السعر"); })
        .finally(() => live && setLoading(false));
    }, 200);
    return () => { live = false; clearTimeout(t); };
  }, [items, opts.coupon, opts.governorate]);
  return { price: data, loading, error };
}
