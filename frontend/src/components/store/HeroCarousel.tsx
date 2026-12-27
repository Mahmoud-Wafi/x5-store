"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconChevronLeft, IconChevronRight, Price } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dur, ease } from "@/lib/motion";
import type { Banner } from "@/types";

/**
 * هيرو أوتو بصورة كاملة العرض: crossfade + scale بطيء، والنص تحت على الـstart، وشريط منتجات صغير.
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
  // الصورة: صورة البانر لو موجودة، وإلا أكبر صورة لأول منتج فيه
  const bg = b.image || b.products.find((p) => p.cover)?.cover?.url_1600 || b.products.find((p) => p.cover)?.cover?.url || "";

  return (
    <section aria-roledescription="carousel" aria-label="عروض المتجر"
      className="relative isolate overflow-hidden bg-navy-900 text-white"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => { setPaused(true); touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touch.current ?? 0);
        if (Math.abs(dx) > 50) go(dx > 0 ? 1 : -1);
        setPaused(false);
      }}>
      {/* ارتفاع ثابت: مفيش قفزة. موبايل: صورة كاملة والنص تحت. ديسكتوب: النص على اليمين والبورتريه على الشمال */}
      <div className="relative h-[34rem] md:h-[38rem]">
        <AnimatePresence initial={false}>
          <motion.div key={b.id} className="absolute inset-0" aria-live={paused ? "polite" : "off"}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: dur.hero, ease: ease.inOut }}>
            <div className="absolute inset-0 overflow-hidden md:end-0 md:start-auto md:w-1/2">
              <motion.div className="h-full w-full" initial={{ scale: 1 }} animate={{ scale: 1.04 }} transition={{ duration: (b.autoplay_seconds || 5) + 1.5, ease: "linear" }}>
                {bg
                  ? <img src={bg} alt="" className="h-full w-full object-cover object-[50%_25%]" fetchPriority={i === 0 ? "high" : undefined} />
                  : <div className="h-full w-full bg-[linear-gradient(160deg,theme(colors.navy.600),theme(colors.navy.900))]" />}
              </motion.div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/5 to-transparent md:hidden" />
            </div>

            <div className="relative mx-auto grid h-full max-w-shell grid-cols-1 px-[var(--gutter)] md:grid-cols-2">
              <motion.div className="flex flex-col justify-end pb-14 md:justify-center md:pb-0 md:pe-12" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: dur.slow, ease: ease.out, delay: 0.15 }}>
                <h2 className="!font-display !text-white text-display-sm font-black md:text-display">{b.title}</h2>
                {b.subtitle && <p className="mt-2 text-lg text-white/90">{b.subtitle}</p>}
                {b.cta_text && (
                  <Link href={b.cta_link || "/"} className="mt-6 inline-flex h-12 w-fit items-center bg-white px-8 text-base font-medium text-navy-900 transition-colors hover:bg-yellow-400">{b.cta_text}</Link>
                )}
                {b.products.length > 0 && (
                  <ul className="mt-10 hidden gap-px md:flex">
                    {b.products.slice(0, 3).map((p) => (
                      <li key={p.id} className="min-w-0 flex-1">
                        <Link href={`/products/${p.slug}`} className="block border-t border-white/40 pt-3 text-white hover:border-yellow-400">
                          <div className="line-clamp-1 text-sm">{p.name_ar}</div>
                          <Price base={p.base_price} sale={p.sale_price} size="sm" showBadge={false} className="[&_span]:!text-white/80 [&_del]:!text-white/50" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </motion.div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {n > 1 && (
        <>
          {/* RTL: التالي = الشمال */}
          <div className="absolute bottom-5 start-[var(--gutter)] hidden gap-1 md:flex">
            <button aria-label="التالي" onClick={() => go(1)} className="grid h-11 w-11 place-items-center bg-white/90 text-navy-900 hover:bg-white"><IconChevronLeft size={22} /></button>
            <button aria-label="السابق" onClick={() => go(-1)} className="grid h-11 w-11 place-items-center bg-white/90 text-navy-900 hover:bg-white"><IconChevronRight size={22} /></button>
          </div>
          <div className="absolute bottom-5 end-[var(--gutter)] flex gap-1.5" role="tablist" aria-label="اختيار السلايد">
            {banners.map((x, k) => (
              <button key={x.id} role="tab" aria-selected={k === i} aria-label={`سلايد ${k + 1}`} onClick={() => setI(k)} className="group grid h-6 w-10 place-items-center">
                <span className={cn("block h-0.5 w-full transition-colors duration-base", k === i ? "bg-white" : "bg-white/40 group-hover:bg-white/70")} />
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
