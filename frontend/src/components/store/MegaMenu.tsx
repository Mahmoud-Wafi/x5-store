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
  const link = "flex min-h-11 items-center text-sm text-ink-muted hover:text-ink hover:underline";
  return (
    <div className="border-t border-line bg-white" role="region" aria-label={`قائمة ${collection.name_ar}`}>
      <Container className="grid gap-8 py-6 md:grid-cols-[12rem_1fr]">
        <div>
          <h2 className="mb-2 text-base font-bold">{collection.name_ar}</h2>
          <ul>
            <li><Link href={base} onClick={onNavigate} className={link}>عرض كل المنتجات</Link></li>
            <li><Link href={`${base}?sort=new`} onClick={onNavigate} className={link}>وصل حديثًا</Link></li>
            <li><Link href={`${base}?on_sale=1`} onClick={onNavigate} className={link}>عروض وتخفيضات</Link></li>
          </ul>
        </div>
        <ul className="grid grid-cols-4 gap-4" aria-busy={items === null}>
          {items === null && [0, 1, 2, 3].map((i) => <li key={i}><div className="skeleton aspect-[3/4]" /></li>)}
          {items?.map((p) => (
            <li key={p.id}>
              <Link href={`/products/${p.slug}`} onClick={onNavigate} className="group block">
                <div className="aspect-[3/4] overflow-hidden bg-surface-sunken">
                  {p.cover && <Picture image={p.cover} sizes="200px" alt="" className="h-full w-full object-cover transition-transform duration-base ease-out group-hover:scale-[1.03]" />}
                </div>
                <div className="mt-2 line-clamp-1 text-sm font-medium">{p.name_ar}</div>
                <Price base={p.base_price} sale={p.sale_price} size="sm" showBadge={false} />
              </Link>
            </li>))}
        </ul>
      </Container>
    </div>
  );
}
