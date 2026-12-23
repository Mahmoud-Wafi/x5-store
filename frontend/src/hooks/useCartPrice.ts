"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useCart } from "@/store/cart";
import type { CartPrice } from "@/types";

/** كل حساب للسعر بيجي من /api/cart/price (نفس دالة السيرفر). */
export function useCartPrice(coupon?: string) {
  const items = useCart((s) => s.items);
  const [data, setData] = useState<CartPrice | null>(null);
  useEffect(() => {
    if (!items.length) return setData(null);
    api<CartPrice>("/api/cart/price", {
      method: "POST",
      body: JSON.stringify({ items: items.map(({ variant_id, qty }) => ({ variant_id, qty })), coupon_code: coupon }),
    }).then(setData).catch(() => setData(null));
  }, [items, coupon]);
  return data;
}
