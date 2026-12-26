"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, IconChevronLeft, IconChevronRight, Picture, Price } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { cn } from "@/lib/cn";
import { dur, ease } from "@/lib/motion";
import type { Banner } from "@/types";

/**
 * هيرو أوتو: crossfade + scale بطيء على الخلفية، وكروت المنتجات بتدخل ورا بعض.
 * RTL: التالي = السحب لليمين (dx>0) = الزرار الشمال. زي translateX(+100%) في الـRTL.
 * بيقف بالماوس/اللمس/الفوكس، وبيتوقف كليًا مع prefers-reduced-motion.
 */
export function HeroCarousel({ banners }: { banners: Banner[] }) {
  const n = banners.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touch = useRef<number | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const f = () => setReduced(mq.matches);
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, []);

  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);
  useEffect(() => {
    if (n < 2 || paused || reduced) return;
    const t = setTimeout(() => go(1), (banners[i]?.autoplay_seconds || 5) * 1000);
    return () => clearTimeout(t);
  }, [i, n, paused, reduced, go, banners]);

  if (!n) return null;
  const b = banners[i];

  return (
    <section aria-roledescription="carousel" aria-label="عروض المتجر"
      className="relative isolate overflow-hidden bg-navy-600 text-white"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => { setPaused(true); touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touch.current ?? 0);
        if (Math.abs(dx) > 50) go(dx > 0 ? 1 : -1);
        setPaused(false);
      }}>
      {/* مساحة محجوزة: ارتفاع ثابت عشان مفيش قفزة */}
      <div className="relative min-h-[34rem] md:min-h-[32rem]">
        <AnimatePresence initial={false}>
          <motion.div key={b.id} className="absolute inset-0" aria-live={paused ? "polite" : "off"}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: dur.hero, ease: ease.inOut }}>
            {/* خلفية: صورة لو موجودة وإلا جراديانت متعمد. scale بطيء */}
            <motion.div className="absolute inset-0" initial={{ scale: 1 }} animate={{ scale: 1.06 }} transition={{ duration: (b.autoplay_seconds || 5) + 1.5, ease: "linear" }}>
              {b.image
                ? <img src={b.image} alt="" className="h-full w-full object-cover" fetchPriority={i === 0 ? "high" : undefined} />
                : <div className="h-full w-full bg-[radial-gradient(60%_80%_at_85%_10%,theme(colors.navy.400),transparent),linear-gradient(160deg,theme(colors.navy.600),theme(colors.navy.800))]" />}
            </motion.div>
            <div className="absolute inset-0 bg-gradient-to-t from-navy-900/80 via-navy-700/55 to-navy-700/40 md:bg-gradient-to-l md:from-navy-800/90 md:via-navy-700/60 md:to-navy-700/10" />

            <div className="relative mx-auto flex h-full max-w-shell flex-col justify-between gap-6 px-[var(--gutter)] pb-14 pt-10 md:flex-row md:items-center md:gap-12 md:py-12">
              <motion.div className="max-w-lg" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: dur.slow, ease: ease.out, delay: 0.15 }}>
                <h2 className="!text-white text-display-sm md:text-display">{b.title}</h2>
                {b.subtitle && <p className="mt-3 text-lg text-navy-50/90">{b.subtitle}</p>}
                {b.cta_text && (
                  <Link href={b.cta_link || "/"} className={cn(buttonClasses({ size: "lg" }), "mt-6")}>{b.cta_text}</Link>
                )}
              </motion.div>

              <ul className="hide-scrollbar -mx-[var(--gutter)] flex gap-3 overflow-x-auto px-[var(--gutter)] md:mx-0 md:px-0">
                {b.products.slice(0, 4).map((p, k) => (
                  <motion.li key={p.id} className="w-36 shrink-0 md:w-44"
                    initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: dur.slow, ease: ease.out, delay: 0.3 + k * 0.08 }}>
                    <Link href={`/products/${p.slug}`} className="block rounded-lg bg-white p-2 text-ink shadow-md">
                      <div className="relative aspect-[3/4] overflow-hidden rounded-md bg-surface-sunken">
                        {p.cover
                          ? <Picture image={p.cover} alt={p.name_ar} priority={i === 0} sizes="176px" className="h-full w-full object-cover" />
                          : <div className="grid h-full place-items-center font-display text-4xl font-black text-navy-600/15">X5</div>}
                        {p.badges[0] && <Badge tone="brand" className="absolute end-1.5 top-1.5">{p.badges[0]}</Badge>}
                      </div>
                      <div className="mt-2 line-clamp-1 text-xs font-bold">{p.name_ar}</div>
                      <Price base={p.base_price} sale={p.sale_price} size="sm" showBadge={false} />
                    </Link>
                  </motion.li>
                ))}
              </ul>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {n > 1 && (
        <>
          {/* RTL: الشمال = التالي، واليمين = السابق */}
          <button aria-label="السابق" onClick={() => go(-1)} className="absolute end-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 backdrop-blur hover:bg-white/30 md:grid"><IconChevronRight /></button>
          <button aria-label="التالي" onClick={() => go(1)} className="absolute start-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 backdrop-blur hover:bg-white/30 md:grid"><IconChevronLeft /></button>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2" role="tablist" aria-label="اختيار السلايد">
            {banners.map((x, k) => (
              <button key={x.id} role="tab" aria-selected={k === i} aria-label={`سلايد ${k + 1}`} onClick={() => setI(k)}
                className="grid h-6 place-items-center px-0.5">
                <span className={cn("block h-2 rounded-full transition-all duration-base", k === i ? "w-7 bg-yellow-400" : "w-2 bg-white/50")} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
