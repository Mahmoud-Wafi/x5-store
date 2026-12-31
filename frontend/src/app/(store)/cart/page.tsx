"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PageEnter } from "@/components/motion";
import { OrderSummary } from "@/components/store/OrderSummary";
import { Button, Container, EmptyState, IconCart, IconTrash, Input, IconButton, QuantityStepper, Skeleton, Breadcrumbs } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { useCartPrice } from "@/hooks/useCartPrice";
import { dur, ease } from "@/lib/motion";
import { egp } from "@/lib/format";
import { useCart } from "@/store/cart";

export default function CartPage() {
  const { items, setQty, remove, coupon, setCoupon } = useCart();
  const [mounted, setMounted] = useState(false);
  const [code, setCode] = useState("");
  useEffect(() => { setMounted(true); setCode(coupon); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const { price, loading } = useCartPrice({ coupon });

  if (!mounted) return <Container className="py-10"><Skeleton className="h-64" /></Container>;
  if (!items.length) {
    return <Container className="py-16"><EmptyState icon={<IconCart size={30} />} title="السلة فاضية" description="ضيف منتجات وتعالى كمّل الطلب."
      action={<Link href="/" className={buttonClasses()}>ابدأ التسوق</Link>} /></Container>;
  }
  const line = (id: number) => price?.lines.find((l) => l.variant_id === id && !l.is_gift);
  const gifts = price?.lines.filter((l) => l.is_gift) ?? [];
  const blocked = items.some((i) => { const a = line(i.variant_id)?.available; return a !== undefined && i.qty > a; });

  return (
    <PageEnter>
      <Container className="py-6 md:py-10">
        <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, { label: "السلة" }]} />
        <h1 className="mb-6">سلة المشتريات</h1>
        <div className="grid gap-6 lg:grid-cols-[1fr_24rem] lg:gap-8">
          <ul className="min-w-0 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
            <AnimatePresence initial={false}>
              {items.map((i) => {
                const l = line(i.variant_id);
                const off = l && Number(l.discount_amount) > 0;
                const avail = l?.available;
                const out = avail === 0;
                const low = avail !== undefined && avail > 0 && i.qty > avail;
                return (
                  <motion.li key={i.variant_id} layout exit={{ opacity: 0, x: -24 }} transition={{ duration: dur.base, ease: ease.out }} className="flex gap-3 bg-surface p-3 sm:gap-4 sm:p-4">
                    <Link href={i.slug ? `/products/${i.slug}` : "#"} className="block h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-surface-sunken sm:h-28 sm:w-[5.25rem]">
                      {i.image
                        ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={i.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                        : <span className="grid h-full place-items-center font-display text-2xl font-black text-navy-600/15">AS</span>}
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0"><h2 className="line-clamp-2 text-sm font-bold sm:text-base">{i.name}</h2><p className="text-caption text-ink-muted sm:text-sm">{i.label}</p></div>
                        <IconButton aria-label={`حذف ${i.name}`} className="shrink-0 rounded-full text-ink-muted hover:text-danger" onClick={() => remove(i.variant_id)}><IconTrash size={18} /></IconButton>
                      </div>
                      <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-3">
                        <div className="flex flex-col gap-1.5">
                          <QuantityStepper size="sm" value={i.qty} onChange={(q) => setQty(i.variant_id, avail ? Math.min(q, Math.max(avail, 1)) : q)} />
                          {out && <p role="alert" className="text-caption font-bold text-danger">المقاس ده خلص. احذفه أو اختار مقاس تاني.</p>}
                          {low && (
                            <p role="alert" className="text-caption font-bold text-danger">
                              المتاح {avail} بس. <button type="button" className="underline" onClick={() => setQty(i.variant_id, avail!)}>خليها {avail}</button>
                            </p>
                          )}
                        </div>
                        <div className="price text-end">
                          {l ? <>
                            {off && <del className="block text-caption text-neutral-500">{egp(Number(l.original_unit_price) * l.qty)}</del>}
                            <b className="text-base text-navy-900 sm:text-lg">{egp(l.line_total)}</b>
                          </> : <Skeleton className="h-6 w-16" />}
                        </div>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {gifts.map((g) => (
              <li key={`g${g.variant_id}`} className="flex items-center gap-3 bg-surface-muted px-4 py-3 text-sm"><span aria-hidden>🎁</span><b>قطعة هدية</b><span className="num text-ink-muted">× {g.qty}</span><b className="ms-auto text-success-fg">مجانًا</b></li>
            ))}
          </ul>

          <aside className="h-fit min-w-0 space-y-5 rounded-xl border border-line bg-surface p-5 shadow-xs lg:sticky lg:top-24">
            <h2 className="text-xl">ملخص الطلب</h2>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setCoupon(code.trim()); }}>
              <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="كود الخصم" aria-label="كود الخصم" dir="ltr" className="min-w-0 flex-1 text-start" />
              <Button type="submit" variant="secondary" className="shrink-0">تطبيق</Button>
            </form>
            {coupon && <p className="-mt-3 text-caption text-ink-muted">الكود المُطبّق: <b dir="ltr">{coupon}</b> · <button className="font-bold underline" onClick={() => { setCoupon(""); setCode(""); }}>إزالة</button></p>}
            <div aria-busy={loading} className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
              {price ? <OrderSummary price={price} /> : <div className="space-y-3"><Skeleton className="h-5" /><Skeleton className="h-5" /><Skeleton className="h-8" /></div>}
            </div>
            <p className="text-caption text-ink-muted">الشحن بيتحسب في الخطوة الجاية حسب المحافظة.</p>
            {blocked
              ? <><Button size="lg" fullWidth disabled>إتمام الشراء</Button><p role="alert" className="text-caption font-bold text-danger">عدّل المنتجات اللي مقاسها خلص أو كميتها أكبر من المتاح.</p></>
              : <Link href="/checkout" className={buttonClasses({ size: "lg", fullWidth: true })}>إتمام الشراء</Link>}
          </aside>
        </div>
      </Container>
    </PageEnter>
  );
}
