"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { IconChevronLeft, IconChevronRight, Price } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dur, ease } from "@/lib/motion";
import type { Banner } from "@/types";

/**
 * هيرو سينمائي بعرض الشاشة بالكامل (100%):
 * الصورة خلفية كاملة بتغطي القسم كله (object-cover)، وفوقها تدرّج لوني داكن لوضوح النص،
 * وكل المحتوى (العنوان، الوصف، الأزرار، ومعاينة المنتجات) متراكب مباشرة فوق الصورة.
 * RTL: التالي = السحب لليمين (dx>0) = الزرار الشمال.
 * بيتوقف عند التمرير/اللمس/الفوكس ومع prefers-reduced-motion.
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
  const coverImg = b.products.find((p) => p.cover)?.cover;
  const bgUrl = b.image || coverImg?.url_1600 || coverImg?.url || "";
  const bgSrcSet = !b.image && coverImg
    ? `${coverImg.url_400} 400w, ${coverImg.url_800} 800w, ${coverImg.url_1600} 1600w`
    : undefined;
  const isPromo = b.id < 0;
  const secondaryHref = isPromo ? "/collections" : "/offers";
  const secondaryLabel = isPromo ? "كل الأقسام" : "تصفّح العروض";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="عروض المتجر"
      className="relative isolate w-full overflow-hidden bg-navy-900 text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => { setPaused(true); touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touch.current ?? 0);
        if (Math.abs(dx) > 50) go(dx > 0 ? 1 : -1);
        setPaused(false);
      }}
    >
      {/* ارتفاع متجاوب ثابت لمنع أي اهتزاز عند تبديل السلايدات */}
      <div className="relative h-[34rem] w-full sm:h-[38rem] md:h-[42rem] lg:h-[45rem]">
        <AnimatePresence initial={false}>
          <motion.div
            key={b.id}
            className="absolute inset-0 h-full w-full"
            aria-live={paused ? "polite" : "off"}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: dur.hero, ease: ease.inOut }}
          >
            {/* 1) طبقة الصورة الخلفية بعرض 100% وارتفاع 100% */}
            <div className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden">
              <motion.div
                className="h-full w-full"
                initial={{ scale: reduced ? 1 : 1.01 }}
                animate={{ scale: reduced ? 1 : 1.06 }}
                transition={{ duration: (b.autoplay_seconds || 5) + 1.5, ease: "linear" }}
              >
                {bgUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={bgUrl}
                    srcSet={bgSrcSet}
                    sizes={bgSrcSet ? "100vw" : undefined}
                    alt=""
                    loading="eager"
                    decoding="async"
                    fetchPriority={i === 0 ? "high" : undefined}
                    className="h-full w-full object-cover object-[50%_22%]"
                  />
                ) : (
                  <div className="h-full w-full bg-[linear-gradient(135deg,theme(colors.navy.700),theme(colors.navy.900))]" />
                )}
              </motion.div>

              {/* 2) طبقات التدرج الداكن لضمان وضوح النص فوق أي صورة */}
              <div className="absolute inset-0 bg-gradient-to-t from-navy-900/95 via-navy-900/50 to-navy-900/25" />
              <div className="hidden md:block md:absolute md:inset-0 md:bg-gradient-to-l md:from-navy-900/90 md:via-navy-900/55 md:to-navy-900/15" />
              <div className="hero-grid-pattern absolute inset-0 opacity-20" />
            </div>

            {/* 3) طبقة المحتوى متراكبة مباشرة فوق الصورة */}
            <div className="relative z-10 mx-auto flex h-full w-full max-w-shell flex-col justify-end px-[var(--gutter)] pb-14 pt-10 sm:pb-16 md:justify-center md:pb-20 md:pt-14">
              <motion.div
                className="min-w-0 max-w-2xl"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: dur.slow, ease: ease.out, delay: 0.12 }}
              >
                {/* شارة الحالة + عداد السلايد */}
                <div className="mb-3.5 flex flex-wrap items-center gap-2 sm:mb-4">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-caption font-bold shadow-xs",
                      isPromo
                        ? "bg-yellow-400 text-navy-900"
                        : "bg-white/15 text-white ring-1 ring-inset ring-white/25 backdrop-blur-md",
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", isPromo ? "bg-navy-900" : "bg-yellow-400")} aria-hidden />
                    {isPromo ? "عرض خاص لفترة محدودة" : "تشكيلة X5"}
                  </span>
                  {n > 1 && (
                    <span className="num rounded-full bg-black/25 px-2.5 py-1 text-caption font-medium text-white/80 backdrop-blur-sm">
                      {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
                    </span>
                  )}
                </div>

                {/* العنوان الرئيسي */}
                <h2 className="break-words !font-display text-[clamp(1.85rem,4.5vw,3.75rem)] font-black leading-[1.12] !text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.4)]">
                  {b.title}
                </h2>

                {/* الوصف */}
                {b.subtitle && (
                  <p className="mt-3 line-clamp-2 max-w-xl text-sm leading-relaxed text-white/90 drop-shadow-sm sm:text-base md:text-lg">
                    {b.subtitle}
                  </p>
                )}

                {/* أزرار الإجراء فوق الصورة */}
                <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-7">
                  {b.cta_text && (
                    <Link
                      href={b.cta_link || "/"}
                      className={cn(
                        "inline-flex h-11 items-center gap-2 rounded-full px-7 text-sm font-bold shadow-lift transition-all duration-fast active:scale-[0.98] sm:h-12 sm:px-8 sm:text-base",
                        isPromo
                          ? "bg-yellow-400 text-navy-900 hover:bg-yellow-300"
                          : "bg-white text-navy-900 hover:bg-yellow-400",
                      )}
                    >
                      <span>{b.cta_text}</span>
                      <IconChevronLeft size={18} />
                    </Link>
                  )}
                  <Link
                    href={secondaryHref}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/35 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur-md transition-colors duration-fast hover:border-white/60 hover:bg-white/20 sm:h-12 sm:px-7 sm:text-base"
                  >
                    <span>{secondaryLabel}</span>
                  </Link>
                </div>

                {/* معاينة أبرز المنتجات فوق الخلفية */}
                {b.products.length > 0 && (
                  <ul className="mt-7 hidden max-w-2xl grid-cols-3 gap-2.5 lg:grid">
                    {b.products.slice(0, 3).map((p) => (
                      <li key={p.id} className="min-w-0">
                        <Link
                          href={`/products/${p.slug}`}
                          className="group flex items-center gap-2.5 rounded-xl bg-navy-900/55 p-2 ring-1 ring-inset ring-white/15 backdrop-blur-md transition-all hover:bg-navy-900/75 hover:ring-yellow-400/70"
                        >
                          {p.cover && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={p.cover.url_400 || p.cover.url}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="h-12 w-10 shrink-0 rounded-md object-cover"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="line-clamp-1 text-caption font-semibold text-white group-hover:text-yellow-300">
                              {p.name_ar}
                            </div>
                            <Price
                              base={p.base_price}
                              sale={p.sale_price}
                              size="sm"
                              showBadge={false}
                              className="[&_span]:!text-xs [&_span]:!text-white/85 [&_del]:!text-[11px] [&_del]:!text-white/50"
                            />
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

      {/* أزرار التنقّل ومؤشرات التقدّم */}
      {n > 1 && (
        <>
          {/* RTL: التالي = الشمال */}
          <div className="absolute bottom-5 start-[var(--gutter)] z-20 hidden gap-2 md:flex">
            <button
              type="button"
              aria-label="التالي"
              onClick={() => go(1)}
              className="grid h-11 w-11 place-items-center rounded-full bg-navy-900/45 text-white ring-1 ring-inset ring-white/25 backdrop-blur-md transition-colors hover:bg-yellow-400 hover:text-navy-900 hover:ring-yellow-400"
            >
              <IconChevronLeft size={20} />
            </button>
            <button
              type="button"
              aria-label="السابق"
              onClick={() => go(-1)}
              className="grid h-11 w-11 place-items-center rounded-full bg-navy-900/45 text-white ring-1 ring-inset ring-white/25 backdrop-blur-md transition-colors hover:bg-yellow-400 hover:text-navy-900 hover:ring-yellow-400"
            >
              <IconChevronRight size={20} />
            </button>
          </div>

          <div className="absolute bottom-5 end-[var(--gutter)] z-20 flex gap-2 sm:bottom-6" role="tablist" aria-label="اختيار السلايد">
            {banners.map((x, k) => (
              <button
                key={x.id}
                type="button"
                role="tab"
                aria-selected={k === i}
                aria-label={`سلايد ${k + 1}`}
                onClick={() => setI(k)}
                className="group grid h-6 w-8 place-items-center sm:w-10"
              >
                <span className="relative block h-1 w-full overflow-hidden rounded-full bg-white/35">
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
