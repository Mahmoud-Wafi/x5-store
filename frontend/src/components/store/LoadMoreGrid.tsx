"use client";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";
import type { Paginated, ProductListItem } from "@/types";
import { ProductGrid } from "./ProductGrid";

/** "عرض المزيد" بدل الترقيم. بنحفظ عدد الصفحات المحمّلة وموضع السكرول في sessionStorage عشان الرجوع يرجّعك لنفس المكان. */
export function LoadMoreGrid({ initial, hasNext, total, query, startPage = 1 }: {
  initial: ProductListItem[]; hasNext: boolean; total: number; query: string; startPage?: number;
}) {
  const key = `x5:lm:${query}`;
  const [items, setItems] = useState(initial);
  const [page, setPage] = useState(startPage);
  const [more, setMore] = useState(hasNext);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  const fetchPage = (n: number) => api<Paginated<ProductListItem>>(`/api/products?${query}${query ? "&" : ""}page=${n}`);

  useEffect(() => { setItems(initial); setPage(startPage); setMore(hasNext); }, [initial, startPage, hasNext]);

  // رجوع من صفحة منتج: حمّل الصفحات اللي كنت فاتحها ورجّع السكرول
  useEffect(() => {
    let saved: { pages: number; y: number } | null = null;
    try { saved = JSON.parse(sessionStorage.getItem(key) || "null"); } catch { /* ignore */ }
    if (!saved || saved.pages <= startPage) return;
    let alive = true;
    (async () => {
      let acc = initial; let last: Paginated<ProductListItem> | null = null;
      for (let n = startPage + 1; n <= saved!.pages; n++) {
        try { last = await fetchPage(n); acc = [...acc, ...last.results]; } catch { break; }
      }
      if (!alive) return;
      setItems(acc); setPage(saved!.pages); setMore(last ? !!last.next : hasNext);
      requestAnimationFrame(() => window.scrollTo(0, saved!.y));
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const remember = (pages: number) => { try { sessionStorage.setItem(key, JSON.stringify({ pages, y: window.scrollY })); } catch { /* ignore */ } };

  async function loadMore() {
    setBusy(true); setErr(false);
    try {
      const r = await fetchPage(page + 1);
      setItems((x) => [...x, ...r.results]); setPage(page + 1); setMore(!!r.next); remember(page + 1);
    } catch { setErr(true); } finally { setBusy(false); }
  }

  return (
    <div ref={wrap} onClickCapture={(e) => { if ((e.target as HTMLElement).closest("a")) remember(page); }}>
      <ProductGrid products={items} className="lg:grid-cols-3 xl:grid-cols-4" />
      <div className="mt-10 text-center" aria-live="polite">
        <p className="num mb-3 text-sm text-ink-muted">عرضنا {items.length} من {total}</p>
        {err && <p role="alert" className="mb-2 text-sm text-danger-fg">مقدرناش نحمّل المزيد. جرّب تاني.</p>}
        {more && <Button variant="secondary" size="lg" loading={busy} onClick={loadMore}>عرض المزيد</Button>}
      </div>
    </div>
  );
}
