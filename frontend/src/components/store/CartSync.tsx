"use client";
import { useEffect, useRef } from "react";
import { useCustomer } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { useCart } from "@/store/cart";

type ServerCart = { items: ReturnType<typeof useCart.getState>["items"]; coupon: string };

/**
 * سلة العميل المسجّل بتتحفظ على السيرفر وتتفتح من أي جهاز.
 * عند الدخول: بندمج سلة الجهاز مع المحفوظة (الأكبر كمية لكل متغيّر)، وبعد كده كل تعديل بيتحفظ بعد نص ثانية.
 * بيتخزّن المتغيّر والكمية وبيانات العرض بس. السعر والخصم والمخزون بيتحسبوا في الباك.
 */
export function CartSync() {
  const { me } = useCustomer();
  const loggedIn = !!me?.logged_in;
  const ready = useRef(false);
  const applying = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (!loggedIn) {
      ready.current = false;
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const server = await api<ServerCart>("/api/me/cart", { revalidate: false });
        if (cancelled) return;
        const local = useCart.getState();
        const byId = new Map(server.items.map((i) => [i.variant_id, i]));
        for (const i of local.items) {
          const s = byId.get(i.variant_id);
          byId.set(i.variant_id, s ? { ...s, qty: Math.max(s.qty, i.qty) } : i);
        }
        const items = Array.from(byId.values());
        const coupon = local.coupon || server.coupon || "";
        applying.current = true;
        useCart.setState({ items, coupon });
        applying.current = false;
        await api("/api/me/cart", { method: "PUT", body: JSON.stringify({ items, coupon }) });
        ready.current = true;
      } catch {
        /* بنكمل بالسلة المحلية */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loggedIn]);

  useEffect(() => {
    return useCart.subscribe((s) => {
      if (applying.current || !ready.current) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        api("/api/me/cart", { method: "PUT", body: JSON.stringify({ items: s.items, coupon: s.coupon }) }).catch(() => {});
      }, 500);
    });
  }, []);

  return null;
}
