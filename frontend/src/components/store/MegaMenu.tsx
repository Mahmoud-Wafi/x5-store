"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Container, Picture, Price } from "@/components/ui";
import { api } from "@/lib/api";
import type { Collection, Paginated, ProductListItem } from "@/types";

const cache = new Map<string, ProductListItem[]>();

/** لوحة القسم تحت الهيدر: روابط سريعة + 4 منتجات. بتتحمّل أول ما تتفتح بس. */
export function MegaMenu({ collection, onNavigate }: { collection: Collection; onNavigate: () => void }) {
  const [items, setItems] = useState<ProductListItem[] | null>(cache.get(collection.slug) ?? null);
  useEffect(() => {
    if (cache.has(collection.slug)) return;
    let alive = true;
    api<Paginated<ProductListItem>>(`/api/products?collection=${encodeURIComponent(collection.slug)}&page_size=4`)
      .then((r) => { cache.set(collection.slug, r.results); if (alive) setItems(r.results); })
      .catch(() => alive && setItems([]));
    return () => { alive = false; };
  }, [collection.slug]);

  const base = `/collections/${collection.slug}`;
  const link = "flex min-h-10 items-center rounded-md px-3 text-sm text-ink-muted transition-colors hover:bg-neutral-100 hover:text-ink";
  return (
    <div className="border-b border-line bg-white/98 shadow-lift backdrop-blur-md" role="region" aria-label={`قائمة ${collection.name_ar}`}>
      <Container className="grid gap-8 py-7 md:grid-cols-[14rem_1fr]">
        <div className="rounded-lg bg-surface-muted p-4 ring-1 ring-inset ring-line">
          <h2 className="mb-3 font-display text-base font-black text-navy-900">{collection.name_ar}</h2>
          <ul className="space-y-1">
            <li><Link href={base} onClick={onNavigate} className={link}>عرض كل المنتجات</Link></li>
            <li><Link href={`${base}?sort=new`} onClick={onNavigate} className={link}>وصل حديثًا</Link></li>
            <li><Link href={`${base}?on_sale=1`} onClick={onNavigate} className="flex min-h-10 items-center justify-between rounded-md px-3 text-sm font-bold text-navy-900 transition-colors hover:bg-yellow-100"><span>عروض وتخفيضات</span><span className="h-2 w-2 rounded-full bg-yellow-400" aria-hidden /></Link></li>
          </ul>
        </div>
        <ul className="grid grid-cols-4 gap-4" aria-busy={items === null}>
          {items === null && [0, 1, 2, 3].map((i) => <li key={i}><div className="skeleton aspect-[3/4] rounded-lg" /></li>)}
          {items?.map((p) => (
            <li key={p.id}>
              <Link href={`/products/${p.slug}`} onClick={onNavigate} className="group block">
                <div className="aspect-[3/4] overflow-hidden rounded-lg bg-surface-sunken ring-1 ring-inset ring-line/60 transition-shadow duration-base group-hover:shadow-card">
                  {p.cover && <Picture image={p.cover} sizes="200px" alt="" className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]" />}
                </div>
                <div className="mt-2.5 line-clamp-1 text-sm font-medium text-ink">{p.name_ar}</div>
                <Price base={p.base_price} sale={p.sale_price} size="sm" showBadge={false} />
              </Link>
            </li>))}
        </ul>
      </Container>
    </div>
  );
}
