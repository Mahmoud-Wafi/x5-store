"use client";
import { useEffect, useState } from "react";
import { ProductRail } from "@/components/store/ProductGrid";
import { Container, Section } from "@/components/ui";
import { api } from "@/lib/api";
import type { Paginated, ProductListItem } from "@/types";

const KEY = "x5:recent-products";

/** شوهد مؤخرًا: بنخزّن الـslugs بس محليًا، والأسعار بتتجاب من الـAPI (مفيش سعر قديم). */
export function RecentlyViewed({ currentSlug }: { currentSlug: string }) {
  const [items, setItems] = useState<ProductListItem[]>([]);
  useEffect(() => {
    let prev: string[] = [];
    try { prev = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { /* ignore */ }
    try { localStorage.setItem(KEY, JSON.stringify([currentSlug, ...prev.filter((s) => s !== currentSlug)].slice(0, 8))); } catch { /* ignore */ }
    const others = prev.filter((s) => s !== currentSlug).slice(0, 8);
    if (!others.length) return;
    let alive = true;
    api<Paginated<ProductListItem>>(`/api/products?slugs=${others.map(encodeURIComponent).join(",")}&page_size=8`).then((r) => {
      if (!alive) return;
      const order = new Map(others.map((s, i) => [s, i] as const));
      setItems([...r.results].sort((a, b) => (order.get(a.slug) ?? 0) - (order.get(b.slug) ?? 0)));
    }).catch(() => undefined);
    return () => { alive = false; };
  }, [currentSlug]);
  if (!items.length) return null;
  return <Section title="شوهد مؤخرًا"><ProductRail products={items} /></Section>;
}
