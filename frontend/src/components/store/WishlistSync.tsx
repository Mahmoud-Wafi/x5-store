"use client";
import { useEffect, useRef } from "react";
import { useCustomer } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { useWishlist } from "@/store/wishlist";
import type { Paginated, ProductListItem } from "@/types";

type Slugs = { slugs: string[] };

/**
 * بيزامن المفضلة مع السيرفر للعميل المسجّل:
 * - أول ما يسجّل دخول: بندمج اللي على الجهاز مع اللي على السيرفر، وبنجيب بيانات المنتجات طازة (الأسعار من الباك).
 * - بعد كده أي إضافة/حذف بيتبعت للسيرفر.
 * الزائر من غير دخول بيفضل على الجهاز بس.
 */
export function WishlistSync() {
  const { me } = useCustomer();
  const loggedIn = !!me?.logged_in;
  const applying = useRef(false);
  const ready = useRef(false);

  useEffect(() => {
    if (!loggedIn) {
      ready.current = false;
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const local = useWishlist.getState().items.map((i) => i.slug);
        const merged = await api<Slugs>("/api/me/wishlist", { method: "POST", body: JSON.stringify({ slugs: local }) });
        if (cancelled) return;
        const slugs = merged.slugs;
        let items: ProductListItem[] = [];
        if (slugs.length) {
          const r = await api<Paginated<ProductListItem>>(`/api/products?slugs=${slugs.map(encodeURIComponent).join(",")}&page_size=48`, { revalidate: false });
          const bySlug = new Map(r.results.map((p) => [p.slug, p]));
          items = slugs.map((s) => bySlug.get(s)).filter(Boolean) as ProductListItem[];
        }
        applying.current = true;
        useWishlist.getState().replaceAll(items);
        applying.current = false;
        ready.current = true;
      } catch {
        /* بنكمل بالنسخة المحلية */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loggedIn]);

  useEffect(() => {
    let prev = new Set(useWishlist.getState().items.map((i) => i.slug));
    return useWishlist.subscribe((s) => {
      const now = new Set(s.items.map((i) => i.slug));
      const before = prev;
      prev = now;
      if (applying.current || !ready.current) return;
      const added = Array.from(now).filter((x) => !before.has(x));
      const removed = Array.from(before).filter((x) => !now.has(x));
      if (added.length) api("/api/me/wishlist", { method: "POST", body: JSON.stringify({ slugs: added }) }).catch(() => {});
      removed.forEach((slug) => api(`/api/me/wishlist/${encodeURIComponent(slug)}`, { method: "DELETE" }).catch(() => {}));
    });
  }, []);

  return null;
}
