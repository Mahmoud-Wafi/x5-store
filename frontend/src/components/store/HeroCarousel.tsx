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
  const isPromo = b.id < 0;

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
      <div aria-hidden className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-60" />
      <div aria-hidden className="pointer-events-none absolute -top-24 start-1/4 h-72 w-72 rounded-full bg-yellow-400/15 blur-3xl" />

      {/* ارتفاع مرن: مناسب لكل الموبايلات والتابلت والديسكتوب */}
      <div className="relative h-[32rem] min-h-[29rem] sm:h-[36rem] md:h-[40rem]">
        <AnimatePresence initial={false}>
          <motion.div key={b.id} className="absolute inset-0" aria-live={paused ? "polite" : "off"}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: dur.hero, ease: ease.inOut }}>
            <div className="absolute inset-0 overflow-hidden md:end-0 md:start-auto md:w-[48%] md:p-5">
              <div className="relative h-full w-full overflow-hidden md:rounded-2xl md:ring-1 md:ring-white/10">
                <motion.div className="h-full w-full" initial={{ scale: 1 }} animate={{ scale: 1.05 }} transition={{ duration: (b.autoplay_seconds || 5) + 1.5, ease: "linear" }}>
                  {bg
                    ? <img src={bg} alt="" className="h-full w-full object-cover object-[50%_25%]" fetchPriority={i === 0 ? "high" : undefined} />
                    : <div className="h-full w-full bg-[linear-gradient(160deg,theme(colors.navy.600),theme(colors.navy.900))]" />}
                </motion.div>
                <div className="absolute inset-0 bg-gradient-to-t from-navy-900/90 via-navy-900/25 to-transparent md:from-navy-900/35 md:via-transparent" />
              </div>
            </div>

            <div className="relative mx-auto grid h-full max-w-shell grid-cols-1 px-[var(--gutter)] md:grid-cols-2">
              <motion.div className="flex flex-col justify-end pb-14 sm:pb-16 md:justify-center md:pb-0 md:pe-10 lg:pe-14" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: dur.slow, ease: ease.out, delay: 0.12 }}>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-caption font-bold",
                    isPromo ? "bg-yellow-400 text-navy-900" : "bg-white/12 text-white ring-1 ring-inset ring-white/20 backdrop-blur-sm")}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", isPromo ? "bg-navy-900" : "bg-yellow-400")} aria-hidden />
                    {isPromo ? "عرض خاص" : "تشكيلة X5"}
                  </span>
                  {n > 1 && <span className="num text-caption text-white/60">{String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>}
                </div>
                <h2 className="!font-display !text-white text-display-sm font-black leading-[1.08] md:text-display">{b.title}</h2>
                {b.subtitle && <p className="mt-3 max-w-md text-base text-white/85 md:text-lg">{b.subtitle}</p>}
                {b.cta_text && (
                  <Link href={b.cta_link || "/"} className={cn(
                    "mt-7 inline-flex h-12 w-fit items-center gap-2 rounded-full px-8 text-base font-bold shadow-md transition-all duration-fast active:scale-[0.98]",
                    isPromo ? "bg-yellow-400 text-navy-900 hover:bg-yellow-300" : "bg-white text-navy-900 hover:bg-yellow-400",
                  )}>
                    <span>{b.cta_text}</span>
                    <IconChevronLeft size={18} />
                  </Link>
                )}
                {b.products.length > 0 && (
                  <ul className="mt-8 hidden gap-3 lg:flex">
                    {b.products.slice(0, 3).map((p) => (
                      <li key={p.id} className="min-w-0 flex-1">
                        <Link href={`/products/${p.slug}`} className="group flex items-center gap-2.5 rounded-xl bg-white/8 p-2 ring-1 ring-inset ring-white/12 backdrop-blur-sm transition-colors hover:bg-white/14 hover:ring-yellow-400/60">
                          {p.cover && (
                            <img src={p.cover.url_400 || p.cover.url} alt="" className="h-12 w-10 shrink-0 rounded-md object-cover" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="line-clamp-1 text-caption font-medium text-white group-hover:text-yellow-300">{p.name_ar}</div>
                            <Price base={p.base_price} sale={p.sale_price} size="sm" showBadge={false} className="[&_span]:!text-xs [&_span]:!text-white/80 [&_del]:!text-[11px] [&_del]:!text-white/45" />
                          </div>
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
          <div className="absolute bottom-5 start-[var(--gutter)] hidden gap-2 md:flex">
            <button aria-label="التالي" onClick={() => go(1)} className="grid h-11 w-11 place-items-center rounded-full bg-white/12 text-white ring-1 ring-inset ring-white/25 backdrop-blur-md transition-colors hover:bg-yellow-400 hover:text-navy-900 hover:ring-yellow-400"><IconChevronLeft size={20} /></button>
            <button aria-label="السابق" onClick={() => go(-1)} className="grid h-11 w-11 place-items-center rounded-full bg-white/12 text-white ring-1 ring-inset ring-white/25 backdrop-blur-md transition-colors hover:bg-yellow-400 hover:text-navy-900 hover:ring-yellow-400"><IconChevronRight size={20} /></button>
          </div>
          <div className="absolute bottom-6 end-[var(--gutter)] flex gap-2" role="tablist" aria-label="اختيار السلايد">
            {banners.map((x, k) => (
              <button key={x.id} role="tab" aria-selected={k === i} aria-label={`سلايد ${k + 1}`} onClick={() => setI(k)} className="group grid h-6 w-9 place-items-center">
                <span className="relative block h-1 w-full overflow-hidden rounded-full bg-white/30">
                  {k === i && (
                    <motion.span
                      key={`${i}-${paused}-${reduced}`}
                      initial={{ scaleX: reduced || paused ? 1 : 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: reduced || paused ? 0 : (banners[i]?.autoplay_seconds || 5), ease: "linear" }}
                      className="absolute inset-0 origin-right rounded-full bg-yellow-400"
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
