"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { IconButton, IconSearch, Picture, Price } from "@/components/ui";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { Paginated, ProductListItem } from "@/types";

const KEY = "x5:recent-searches";
const readRecent = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
const saveRecent = (q: string) => { try { localStorage.setItem(KEY, JSON.stringify([q, ...readRecent().filter((x) => x !== q)].slice(0, 5))); } catch { /* التخزين مش متاح */ } };

type State = { status: "idle" } | { status: "loading" } | { status: "error" } | { status: "ready"; items: ProductListItem[]; count: number };

/** بحث فوري بنتائج بصور. combobox/listbox بالكيبورد (أسهم، Enter، Esc). */
export function SearchBox({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const id = useId();
  const [q, setQ] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const [active, setActive] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  const reqId = useRef(0);
  const term = q.trim();

  useEffect(() => setRecent(readRecent()), []);
  useEffect(() => {
    if (term.length < 2) { setState({ status: "idle" }); return; }
    const mine = ++reqId.current;
    setState({ status: "loading" });
    const t = setTimeout(() => {
      api<Paginated<ProductListItem>>(`/api/products?q=${encodeURIComponent(term)}&page_size=6`)
        .then((r) => { if (mine === reqId.current) { setState({ status: "ready", items: r.results, count: r.count }); setActive(-1); } })
        .catch(() => { if (mine === reqId.current) setState({ status: "error" }); });
    }, 250);
    return () => clearTimeout(t);
  }, [term]);

  const items = state.status === "ready" ? state.items : [];
  const goAll = (text = term) => { if (!text) return; saveRecent(text); onDone(); router.push(`/search?q=${encodeURIComponent(text)}`); };
  const goItem = (p: ProductListItem) => { saveRecent(term); onDone(); router.push(`/products/${p.slug}`); };

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
    else if (e.key === "Enter" && active >= 0 && items[active]) { e.preventDefault(); goItem(items[active]); }
  }
  const listId = `${id}-list`;

  return (
    <div>
      <form role="search" onSubmit={(e) => { e.preventDefault(); goAll(); }} className="flex gap-2">
        <input data-autofocus type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="ابحث عن منتج…" aria-label="ابحث عن منتج"
          role="combobox" aria-expanded={items.length > 0} aria-controls={listId} aria-autocomplete="list" aria-activedescendant={active >= 0 ? `${id}-o${active}` : undefined}
          enterKeyHint="search" autoComplete="off"
          className="h-11 w-full rounded-xs border border-line-strong bg-surface px-3 text-base hover:border-neutral-500 focus:border-navy-900" />
        <IconButton type="submit" aria-label="بحث" variant="secondary"><IconSearch /></IconButton>
      </form>

      <div className="mt-4" aria-live="polite">
        {state.status === "loading" && <ul aria-busy className="space-y-3">{[0, 1, 2].map((i) => <li key={i} className="skeleton h-16" />)}</ul>}
        {state.status === "error" && <p role="alert" className="text-sm text-danger-fg">مقدرناش نجيب النتائج. جرّب تاني.</p>}
        {state.status === "ready" && items.length === 0 && <p className="text-sm text-ink-muted">مفيش نتائج لـ «{term}». جرّب كلمة تانية.</p>}
        {items.length > 0 && (
          <>
            <ul id={listId} role="listbox" aria-label="نتائج البحث" className="divide-y divide-line">
              {items.map((p, i) => (
                <li key={p.id} id={`${id}-o${i}`} role="option" aria-selected={i === active}>
                  <Link href={`/products/${p.slug}`} onClick={() => { saveRecent(term); onDone(); }} tabIndex={-1}
                    className={cn("flex min-h-16 items-center gap-3 py-2 hover:bg-neutral-50", i === active && "bg-neutral-100")}>
                    {p.cover ? <Picture image={p.cover} sizes="48px" alt="" className="h-16 w-12 shrink-0 bg-surface-sunken object-cover" /> : <span className="h-16 w-12 shrink-0 bg-surface-sunken" aria-hidden />}
                    <span className="min-w-0"><span className="line-clamp-2 text-sm font-medium">{p.name_ar}</span><Price base={p.base_price} sale={p.sale_price} size="sm" showBadge={false} /></span>
                  </Link>
                </li>))}
            </ul>
            <button type="button" onClick={() => goAll()} className="mt-3 flex min-h-11 w-full items-center justify-center rounded-xs border border-navy-900 text-sm font-medium hover:bg-neutral-100">
              عرض كل النتائج <span className="num ms-1">({state.status === "ready" ? state.count : 0})</span>
            </button>
          </>
        )}
        {state.status === "idle" && recent.length > 0 && (
          <div><h3 className="mb-2 text-sm font-bold">عمليات بحث سابقة</h3>
            <ul className="flex flex-wrap gap-2">{recent.map((r) => <li key={r}><button type="button" onClick={() => goAll(r)} className="inline-flex min-h-11 items-center rounded-xs border border-line-strong px-3 text-sm hover:bg-neutral-100">{r}</button></li>)}</ul>
          </div>)}
      </div>
    </div>
  );
}
