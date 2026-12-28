"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button, Checkbox, ColorSwatch, Field, IconFilter, Input, Select, Sheet } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { Facets } from "@/lib/data";

const SORTS = [
  { v: "", t: "الأحدث" }, { v: "price_asc", t: "السعر: الأقل أولًا" }, { v: "price_desc", t: "السعر: الأعلى أولًا" },
];

/** الفلاتر كلها في الـURL (قابلة للمشاركة والـSSR). أي تغيير بيرجّع للصفحة الأولى. */
function useQuery() {
  const router = useRouter(); const path = usePathname(); const sp = useSearchParams();
  const [pending, start] = useTransition();
  const set = (patch: Record<string, string | null>) => {
    const q = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? q.set(k, v) : q.delete(k)));
    q.delete("page");
    start(() => router.push(`${path}${q.size ? `?${q}` : ""}`, { scroll: false }));
  };
  return { sp, set, pending, clear: () => start(() => router.push(path, { scroll: false })) };
}

function Panel({ facets }: { facets: Facets }) {
  const { sp, set, clear } = useQuery();
  const [min, setMin] = useState(sp.get("min_price") ?? "");
  const [max, setMax] = useState(sp.get("max_price") ?? "");
  useEffect(() => { setMin(sp.get("min_price") ?? ""); setMax(sp.get("max_price") ?? ""); }, [sp]);
  const size = sp.get("size"); const color = sp.get("color");
  const active = ["size", "color", "min_price", "max_price", "on_sale"].some((k) => sp.get(k));
  const group = "border-b border-line py-5 first:pt-0 last:border-0";
  const h = "mb-3 text-base font-bold";

  return (
    <div>
      <section className={group}>
        <h3 className={h}>المقاس</h3>
        <div className="flex flex-wrap gap-2">
          {facets.sizes.map((s) => (
            <button key={s.size__label} type="button" aria-pressed={size === s.size__label}
              onClick={() => set({ size: size === s.size__label ? null : s.size__label })}
              className={cn("h-10 min-w-11 rounded-md border px-3 text-sm font-bold transition-[background-color,border-color,color,box-shadow] duration-fast",
                size === s.size__label ? "border-navy-900 bg-navy-900 text-white shadow-xs" : "border-line-strong bg-surface hover:border-navy-900 hover:bg-neutral-50")}>
              {s.size__label}
            </button>
          ))}
        </div>
      </section>
      <section className={group}>
        <h3 className={h}>اللون</h3>
        <div role="radiogroup" aria-label="اللون" className="flex flex-wrap gap-1">
          {facets.colors.map((c) => (
            <ColorSwatch key={c.color__slug} name={c.color__name_ar} hex={c.color__hex} selected={color === c.color__slug}
              onSelect={() => set({ color: color === c.color__slug ? null : c.color__slug })} />
          ))}
        </div>
      </section>
      <section className={group}>
        <h3 className={h}>السعر (ج.م)</h3>
        <form className="grid grid-cols-2 gap-2 sm:flex sm:items-end" onSubmit={(e) => { e.preventDefault(); set({ min_price: min || null, max_price: max || null }); }}>
          <Field label="من" className="min-w-0 flex-1"><Input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} placeholder={facets.price.min ? String(Math.floor(Number(facets.price.min))) : "0"} /></Field>
          <Field label="إلى" className="min-w-0 flex-1"><Input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} placeholder={facets.price.max ? String(Math.ceil(Number(facets.price.max))) : ""} /></Field>
          <Button type="submit" variant="secondary" className="col-span-2 shrink-0 sm:col-auto">تطبيق</Button>
        </form>
      </section>
      <section className={group}>
        <Checkbox label="العروض فقط" checked={sp.get("on_sale") === "1"} onChange={(e) => set({ on_sale: e.target.checked ? "1" : null })} />
      </section>
      {active && <Button variant="ghost" fullWidth onClick={clear} className="mt-2">مسح الفلاتر</Button>}
    </div>
  );
}

export function SortSelect() {
  const { sp, set } = useQuery();
  return (
    <label className="flex min-w-0 flex-1 items-center gap-2 text-sm sm:flex-none">
      <span className="hidden text-ink-muted sm:inline">الترتيب</span>
      <Select aria-label="ترتيب النتائج" className="!h-10 w-full min-w-0 text-sm sm:w-auto sm:min-w-44" value={sp.get("sort") ?? ""} onChange={(e) => set({ sort: e.target.value || null })}>
        {SORTS.map((s) => <option key={s.v} value={s.v}>{s.t}</option>)}
      </Select>
    </label>
  );
}

export function FilterSidebar({ facets }: { facets: Facets }) {
  return (
    <aside aria-label="الفلاتر" className="sticky top-24 hidden self-start rounded-xl border border-line bg-surface-muted/60 p-5 shadow-xs lg:block">
      <Panel facets={facets} />
    </aside>
  );
}

/** موبايل وتابلت: زرار بيفتح Sheet فيه نفس الفلاتر. */
export function FilterButton({ facets }: { facets: Facets }) {
  const [open, setOpen] = useState(false);
  const { sp } = useQuery();
  const count = ["size", "color", "min_price", "max_price", "on_sale"].filter((k) => sp.get(k)).length;
  return (
    <div className="shrink-0 lg:hidden">
      <Button variant="ghost" size="md" icon={<IconFilter size={18} />} onClick={() => setOpen(true)} className="rounded-full bg-surface shadow-xs">
        فلترة{count > 0 && <span className="num ms-1 rounded-full bg-yellow-400 px-2 py-0.5 text-[11px] font-black text-navy-900">{count}</span>}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="الفلاتر" footer={<Button fullWidth onClick={() => setOpen(false)}>عرض النتائج</Button>}>
        <Panel facets={facets} />
      </Sheet>
    </div>
  );
}
