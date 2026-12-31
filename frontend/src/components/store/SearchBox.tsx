"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { IconChevronLeft, IconClose, IconSearch, Picture, Price } from "@/components/ui";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { ProductListItem, SearchCollection, SearchResponse } from "@/types";

const KEY = "x5:recent-searches";
const QUICK = ["كوليكشن الشتاء", "كوليكشن الصيف", "كوليكشن الأطفال", "هودي", "جاكيت", "تيشيرت", "بولو"];
const readRecent = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } };
const saveRecent = (q: string) => { try { localStorage.setItem(KEY, JSON.stringify([q, ...readRecent().filter((x) => x !== q)].slice(0, 6))); } catch { /* التخزين مش متاح */ } };

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; collections: SearchCollection[]; products: ProductListItem[]; count: number };

/** بحث فوري موحّد في الأقسام والمنتجات. combobox/listbox بالكيبورد (أسهم، Enter، Esc). */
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
    if (term.length < 1) { setState({ status: "idle" }); return; }
    const mine = ++reqId.current;
    setState({ status: "loading" });
    const t = setTimeout(() => {
      api<SearchResponse>(`/api/search?q=${encodeURIComponent(term)}&page_size=6`, { revalidate: false })
        .then((r) => {
          if (mine === reqId.current) {
            setState({ status: "ready", collections: r.collections, products: r.products, count: r.count });
            setActive(-1);
          }
        })
        .catch(() => { if (mine === reqId.current) setState({ status: "error" }); });
    }, 220);
    return () => clearTimeout(t);
  }, [term]);

  const collections = state.status === "ready" ? state.collections : [];
  const items = state.status === "ready" ? state.products : [];
  const goAll = (text = term) => {
    if (!text) return;
    saveRecent(text);
    onDone();
    router.push(`/search?q=${encodeURIComponent(text)}`);
  };
  const goItem = (p: ProductListItem) => { saveRecent(term); onDone(); router.push(`/products/${p.slug}`); };

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, -1)); }
    else if (e.key === "Enter" && active >= 0 && items[active]) { e.preventDefault(); goItem(items[active]); }
  }
  const listId = `${id}-list`;

  return (
    <div className="space-y-5">
      <form role="search" onSubmit={(e) => { e.preventDefault(); goAll(); }} className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <IconSearch size={18} className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            data-autofocus
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            placeholder="ابحث عن منتج أو كوليكشن…"
            aria-label="ابحث عن منتج أو كوليكشن"
            role="combobox"
            aria-expanded={items.length > 0 || collections.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${id}-o${active}` : undefined}
            enterKeyHint="search"
            autoComplete="off"
            className="h-12 w-full rounded-full border border-line-control bg-surface-muted pe-10 ps-10 text-base shadow-xs transition-colors hover:border-navy-400 focus:border-navy-900 focus:bg-surface"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="مسح البحث"
              className="absolute end-2.5 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-ink-muted hover:bg-neutral-200 hover:text-ink"
            >
              <IconClose size={14} />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-navy-900 px-5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-navy-700"
        >
          بحث
        </button>
      </form>

      <div aria-live="polite" className="space-y-5">
        {state.status === "loading" && (
          <ul aria-busy className="space-y-2.5">
            {[0, 1, 2].map((i) => <li key={i} className="skeleton h-16 rounded-xl" />)}
          </ul>
        )}

        {state.status === "error" && (
          <p role="alert" className="rounded-xl bg-danger-bg p-3.5 text-sm text-danger-fg">مقدرناش نجيب النتائج. جرّب تاني.</p>
        )}

        {state.status === "ready" && collections.length === 0 && items.length === 0 && (
          <div className="rounded-xl border border-dashed border-line-strong bg-surface-muted/70 p-6 text-center">
            <p className="text-sm font-bold text-ink">مفيش نتائج لـ «{term}»</p>
            <p className="mt-1 text-caption text-ink-muted">جرّب اسم قسم زي الشتاء أو الصيف أو الأطفال، أو كلمة أقصر.</p>
          </div>
        )}

        {collections.length > 0 && (
          <div>
            <h3 className="mb-2.5 text-xs font-bold text-ink-muted">الأقسام المطابقة</h3>
            <ul className="space-y-2">
              {collections.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/collections/${c.slug}`}
                    onClick={() => { saveRecent(term); onDone(); }}
                    className="group flex items-center gap-3 rounded-xl border border-line bg-surface-muted/60 p-2.5 transition-all hover:border-navy-900 hover:bg-white hover:shadow-xs"
                  >
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-navy-900">
                      {c.hero_image
                        ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.hero_image} alt="" className="h-full w-full object-cover" />
                        : <div className="grid h-full w-full place-items-center font-display text-sm font-black text-accent-300">AS</div>}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-ink">{c.name_ar}</div>
                      <div className="num text-caption text-ink-muted">{c.product_count} منتج</div>
                    </div>
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-navy-900 ring-1 ring-inset ring-line transition-colors group-hover:bg-navy-900 group-hover:text-white group-hover:ring-navy-900">
                      <IconChevronLeft size={16} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {items.length > 0 && (
          <div>
            <h3 className="mb-2.5 text-xs font-bold text-ink-muted">المنتجات</h3>
            <ul id={listId} role="listbox" aria-label="نتائج البحث" className="space-y-1.5">
              {items.map((p, i) => (
                <li key={p.id} id={`${id}-o${i}`} role="option" aria-selected={i === active}>
                  <Link
                    href={`/products/${p.slug}`}
                    onClick={() => { saveRecent(term); onDone(); }}
                    tabIndex={-1}
                    className={cn(
                      "flex min-h-16 items-center gap-3 rounded-xl p-2 transition-colors hover:bg-surface-muted",
                      i === active && "bg-surface-muted ring-1 ring-inset ring-line-strong",
                    )}
                  >
                    {p.cover
                      ? <Picture image={p.cover} sizes="52px" alt="" className="h-16 w-[3.25rem] shrink-0 rounded-lg bg-surface-sunken object-cover" />
                      : <span className="h-16 w-[3.25rem] shrink-0 rounded-lg bg-surface-sunken" aria-hidden />}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="line-clamp-1 text-sm font-semibold text-ink">{p.name_ar}</span>
                        {p.badges[0] && (
                          <span className="shrink-0 rounded-xs bg-navy-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            <span dir={/^-\d+%$/.test(p.badges[0]) ? "ltr" : "rtl"} className="inline-block">{p.badges[0]}</span>
                          </span>
                        )}
                      </span>
                      <Price base={p.base_price} sale={p.sale_price} size="sm" showBadge={false} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => goAll()}
              className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-navy-900 text-sm font-bold text-white shadow-xs transition-colors hover:bg-navy-700"
            >
              <span>عرض كل النتائج</span>
              <span className="num text-accent-300">({state.status === "ready" ? state.count : 0})</span>
            </button>
          </div>
        )}

        {state.status === "idle" && (
          <div className="space-y-5">
            {recent.length > 0 && (
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-ink-muted">عمليات بحث سابقة</h3>
                  <button
                    type="button"
                    onClick={() => { localStorage.removeItem(KEY); setRecent([]); }}
                    className="text-caption font-bold text-ink-muted hover:text-danger"
                  >
                    مسح
                  </button>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {recent.map((r) => (
                    <li key={r}>
                      <button
                        type="button"
                        onClick={() => goAll(r)}
                        className="inline-flex min-h-9 items-center rounded-full border border-line-strong bg-surface px-3.5 text-sm transition-colors hover:border-navy-900 hover:bg-navy-900 hover:text-white"
                      >
                        {r}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div>
              <h3 className="mb-2.5 text-xs font-bold text-ink-muted">اقتراحات سريعة</h3>
              <ul className="flex flex-wrap gap-2">
                {QUICK.map((item) => (
                  <li key={item}>
                    <button
                      type="button"
                      onClick={() => setQ(item)}
                      className="inline-flex min-h-9 items-center rounded-md bg-surface-muted px-3.5 text-sm font-medium text-ink ring-1 ring-inset ring-line transition-colors hover:bg-surface-sunken hover:ring-line-strong"
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
