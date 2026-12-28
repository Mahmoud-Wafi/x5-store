"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge, Button, ColorSwatch, IconAlert, IconCheck, IconInfo, IconRuler, IconTruck, Price, QuantityStepper, SizePicker, Sheet, useToast } from "@/components/ui";
import { dur, ease } from "@/lib/motion";
import type { Facets } from "@/lib/data";
import { useCart } from "@/store/cart";
import type { ProductDetail } from "@/types";
import { useFlyToCart } from "./FlyToCart";
import { SizeRows } from "./SizeGuideContent";
import { WishlistButton } from "./WishlistButton";

export function PurchasePanel({ product: p, sizeRows }: { product: ProductDetail; sizeRows: Facets["sizes"] }) {
  const add = useCart((s) => s.add);
  const toast = useToast();
  const fly = useFlyToCart();
  const [colorId, setColorId] = useState<number | null>(null);
  const [sizeId, setSizeId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);
  const [guide, setGuide] = useState(false);
  const [stickyOn, setStickyOn] = useState(false);
  const mainBtn = useRef<HTMLDivElement>(null);

  const colors = useMemo(() => {
    const m = new Map<number, ProductDetail["variants"][number]["color"]>();
    p.variants.forEach((v) => m.set(v.color.id, v.color));
    return Array.from(m.values());
  }, [p.variants]);
  const sizes = useMemo(() => {
    const m = new Map<number, ProductDetail["variants"][number]["size"]>();
    p.variants.forEach((v) => m.set(v.size.id, v.size));
    return Array.from(m.values()).sort((a, b) => a.kind.localeCompare(b.kind) || a.sort - b.sort || a.id - b.id);
  }, [p.variants]);

  // اللون الافتراضي: أول لون فيه مخزون
  useEffect(() => {
    if (colorId == null) setColorId((colors.find((c) => p.variants.some((v) => v.color.id === c.id && v.available > 0)) ?? colors[0])?.id ?? null);
  }, [colors, colorId, p.variants]);

  const variantFor = (c: number | null, s: number | null) => p.variants.find((v) => v.color.id === c && v.size.id === s);
  const variant = variantFor(colorId, sizeId);
  const colorHasStock = (c: number) => p.variants.some((v) => v.color.id === c && v.available > 0);
  const sizeOptions = sizes.map((s) => ({ id: s.id, label: s.label, available: (variantFor(colorId, s.id)?.available ?? 0) > 0 }));
  const allOut = p.variants.every((v) => v.available < 1);
  const color = colors.find((c) => c.id === colorId);
  const max = variant ? Math.min(variant.available, 10) : 10;

  useEffect(() => { if (variant && qty > variant.available) setQty(Math.max(1, variant.available)); }, [variant, qty]);

  // شريط الموبايل بيظهر لما الزرار الأساسي يطلع برا الشاشة
  useEffect(() => {
    const el = mainBtn.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setStickyOn(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el); return () => io.disconnect();
  }, []);

  const stock = !variant ? null : variant.available <= 3
    ? { tone: "warning" as const, text: `باقي ${variant.available} ${variant.available === 1 ? "قطعة" : "قطع"} بس` }
    : { tone: "success" as const, text: "متاح" };

  function onAdd() {
    if (!variant) { toast.info(sizeId == null ? "اختار المقاس الأول" : "المقاس ده مش متاح بالون ده"); return; }
    add({ variant_id: variant.id, qty, name: p.name_ar, label: `${variant.color.name_ar} / ${variant.size.label}`, slug: p.slug, image: p.images[0]?.url_400 });
    fly.start(p.images[0]?.url_800 || p.images[0]?.url || "");
    setDone(true);
    setTimeout(() => setDone(false), 1800);
  }
  const label = allOut ? "نفدت الكمية" : sizeId == null ? "اختار المقاس" : "أضف للسلة";

  const AddButton = ({ className }: { className?: string }) => (
    <Button variant="accent" size="lg" fullWidth disabled={allOut} onClick={onAdd} className={className} aria-live="polite">
      {/* الزرار بيتحول لحالة تأكيد بـroll عمودي */}
      <span className="relative block h-7 overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={done ? "ok" : "add"} className="flex h-7 items-center justify-center gap-2"
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }} transition={{ duration: dur.base, ease: ease.out }}>
            {done ? <><IconCheck size={20} /> اتضافت للسلة</> : label}
          </motion.span>
        </AnimatePresence>
      </span>
    </Button>
  );

  return (
    <div className="space-y-6">
      <div>
        <Price base={p.base_price} sale={p.sale_price} size="lg" />
        {p.badges?.length > 0 && (
          <div className="mt-3 space-y-2 rounded-xl bg-yellow-50 p-3.5 text-sm ring-1 ring-inset ring-yellow-300/60">
            <div className="flex flex-wrap gap-1.5">{p.badges.map((b) => <Badge key={b} tone="brand">{b}</Badge>)}</div>
            <p className="flex gap-2 text-ink-muted"><IconInfo size={16} className="mt-1 shrink-0" />العرض بيتطبق تلقائيًا في السلة، والسعر النهائي بيظهر قبل ما تأكد الطلب.</p>
          </div>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between"><span className="font-bold">اللون: <span className="font-normal text-ink-muted">{color?.name_ar}</span></span></div>
        <div role="radiogroup" aria-label="اللون" className="-m-1 flex flex-wrap">
          {colors.map((c) => (
            <ColorSwatch key={c.id} name={c.name_ar} hex={c.hex} selected={c.id === colorId} disabled={!colorHasStock(c.id)}
              onSelect={() => { setColorId(c.id); setSizeId(null); /* المقاس بيتصفّر مع تغيير اللون */ }} />
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="font-bold">المقاس</span>
          <button type="button" onClick={() => setGuide(true)} className="inline-flex items-center gap-1.5 rounded-sm text-sm font-bold text-navy-600 underline-offset-4 hover:underline"><IconRuler size={18} />دليل المقاسات</button>
        </div>
        <SizePicker sizes={sizeOptions} value={sizeId} onChange={(id) => setSizeId(Number(id))} />
        {stock && <p className="mt-2 flex items-center gap-1.5 text-sm" role="status">
          {stock.tone === "warning" ? <IconAlert size={16} className="text-warning" /> : <IconCheck size={16} className="text-success" />}
          <span className={stock.tone === "warning" ? "font-bold text-warning-fg" : "text-success-fg"}>{stock.text}</span></p>}
      </div>

      <div className="flex items-center gap-4">
        <span className="font-bold">الكمية</span>
        <QuantityStepper value={qty} onChange={setQty} max={max} />
      </div>

      <div ref={mainBtn} className="flex items-stretch gap-2.5">
        <div className="min-w-0 flex-1"><AddButton /></div>
        <WishlistButton
          variant="button"
          product={{
            id: p.id, slug: p.slug, name_ar: p.name_ar, base_price: p.base_price,
            sale_price: p.sale_price, cover: p.images[0] ?? null, badges: p.badges,
          }}
        />
      </div>

      <ul className="space-y-2.5 rounded-md border border-line p-4 text-sm">
        <li className="flex gap-2.5"><IconTruck size={20} className="shrink-0 text-navy-600" /><span>التوصيل لكل المحافظات، والسعر بيظهر في السلة حسب المحافظة. <Link href="/shipping" className="font-bold text-navy-600 underline">أسعار الشحن</Link></span></li>
        <li className="flex gap-2.5"><IconCheck size={20} className="shrink-0 text-navy-600" /><span>الدفع عند الاستلام متاح، والاستبدال متاح. <Link href="/returns" className="font-bold text-navy-600 underline">التفاصيل</Link></span></li>
      </ul>

      {/* شريط الإضافة اللاصق على الموبايل */}
      <AnimatePresence>
        {stickyOn && (
          <motion.div className="safe-bottom surface-glass fixed inset-x-0 bottom-0 z-tabbar border-t border-line p-3 shadow-[0_-8px_24px_-14px_rgb(35_36_56/0.2)] md:hidden"
            initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ duration: dur.base, ease: ease.out }}>
            <div className="flex items-center gap-3">
              <div className="min-w-0 shrink-0"><Price base={p.base_price} sale={p.sale_price} size="sm" showBadge={false} /></div>
              <div className="min-w-0 flex-1"><AddButton className="!h-12 !text-base" /></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Sheet open={guide} onClose={() => setGuide(false)} title="دليل المقاسات"><SizeRows sizes={sizeRows} /></Sheet>
      {fly.node}
    </div>
  );
}
