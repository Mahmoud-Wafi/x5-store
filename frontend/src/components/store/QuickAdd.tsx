"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Button, ColorSwatch, IconButton, Sheet, SizePicker, useToast } from "@/components/ui";
import { api } from "@/lib/api";
import { useCart } from "@/store/cart";
import type { ProductDetail, ProductListItem } from "@/types";

const PlusIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>;

/** إضافة سريعة من الكارت: Sheet لاختيار اللون والمقاس. السعر والمخزون من الـAPI، مفيش حساب هنا. */
export function QuickAdd({ p }: { p: ProductListItem }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState<ProductDetail | null>(null);
  const [err, setErr] = useState(false);
  const [colorId, setColorId] = useState<number | null>(null);
  const [sizeId, setSizeId] = useState<string | number | null>(null);
  const add = useCart((s) => s.add);
  const toast = useToast();

  useEffect(() => {
    if (!open || d) return;
    setErr(false);
    api<ProductDetail>(`/api/products/${encodeURIComponent(p.slug)}`).then((r) => {
      setD(r);
      setColorId(r.variants.find((v) => v.available > 0)?.color.id ?? r.variants[0]?.color.id ?? null);
    }).catch(() => setErr(true));
  }, [open, d, p.slug]);

  const colors = useMemo(() => {
    const m = new Map<number, ProductDetail["variants"][number]["color"]>();
    d?.variants.forEach((v) => m.set(v.color.id, v.color));
    return Array.from(m.values());
  }, [d]);
  const sizes = useMemo(() => {
    const m = new Map<number, { id: number; label: string; sort: number; available: boolean }>();
    d?.variants.filter((v) => v.color.id === colorId).forEach((v) => m.set(v.size.id, { id: v.size.id, label: v.size.label, sort: v.size.sort, available: v.available > 0 }));
    return Array.from(m.values()).sort((a, b) => a.sort - b.sort);
  }, [d, colorId]);
  const variant = d?.variants.find((v) => v.color.id === colorId && v.size.id === sizeId && v.available > 0);

  function submit() {
    if (!d || !variant) { toast.info("اختار المقاس الأول"); return; }
    add({ variant_id: variant.id, qty: 1, name: d.name_ar, label: `${variant.color.name_ar} / ${variant.size.label}`, slug: d.slug, image: d.images[0]?.url_400 });
    toast.success("اتضافت للسلة");
    setOpen(false); setSizeId(null);
  }

  return (
    <>
      <IconButton aria-label={`إضافة سريعة: ${p.name_ar}`} onClick={() => setOpen(true)}
        className="absolute bottom-2 end-2 !bg-white text-navy-900 hover:!bg-neutral-100 md:opacity-0 md:transition-opacity md:duration-fast md:group-hover/card:opacity-100 md:focus-visible:opacity-100">
        <PlusIcon />
      </IconButton>
      <Sheet open={open} onClose={() => setOpen(false)} title={p.name_ar}>
        {err && <p role="alert" className="text-sm text-danger-fg">مقدرناش نحمّل المقاسات. <button className="underline" onClick={() => { setErr(false); setD(null); }}>حاول تاني</button></p>}
        {!d && !err && <div aria-busy className="space-y-3"><div className="skeleton h-10 w-1/2" /><div className="skeleton h-11" /></div>}
        {d && (
          <div className="space-y-5">
            {colors.length > 1 && (
              <div><div className="mb-1 font-bold">اللون</div>
                <div role="radiogroup" aria-label="اللون" className="flex flex-wrap gap-1">
                  {colors.map((c) => <ColorSwatch key={c.id} name={c.name_ar} hex={c.hex} selected={c.id === colorId} onSelect={() => { setColorId(c.id); setSizeId(null); }} />)}
                </div>
              </div>)}
            <div><div className="mb-2 font-bold">المقاس</div><SizePicker sizes={sizes} value={sizeId} onChange={setSizeId} /></div>
            <Button variant="accent" size="lg" fullWidth onClick={submit}>{sizeId == null ? "اختار المقاس" : "أضف للسلة"}</Button>
            <Link href={`/products/${p.slug}`} onClick={() => setOpen(false)} className="flex min-h-11 items-center justify-center text-sm font-bold underline underline-offset-4">تفاصيل المنتج</Link>
          </div>)}
      </Sheet>
    </>
  );
}
