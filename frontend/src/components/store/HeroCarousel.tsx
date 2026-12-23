"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { egp } from "@/lib/format";
import type { Banner } from "@/types";
import { PromoBadge } from "./PromoBadge";

/** هيرو بيلف لوحده. بيقف لما تقف عليه بالماوس أو تلمسه، ويحترم prefers-reduced-motion. */
export function HeroCarousel({ banners }: { banners: Banner[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const touch = useRef<number | null>(null);
  const n = banners.length;

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const go = useCallback((d: number) => setI((x) => (x + d + n) % n), [n]);

  useEffect(() => {
    if (n < 2 || paused || reduced) return;
    const t = setTimeout(() => go(1), (banners[i]?.autoplay_seconds || 5) * 1000);
    return () => clearTimeout(t);
  }, [i, n, paused, reduced, go, banners]);

  if (!n) return null;
  return (
    <section
      aria-roledescription="carousel" aria-label="عروض المتجر"
      className="relative overflow-hidden rounded-2xl bg-brand-navy text-white"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { setPaused(true); touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        const dx = e.changedTouches[0].clientX - (touch.current ?? 0);
        if (Math.abs(dx) > 50) go(dx > 0 ? 1 : -1); // RTL: السحب لليمين = التالي
        setPaused(false);
      }}
    >
      <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(${i * 100}%)` }}>
        {banners.map((b, idx) => (
          <div key={b.id} className="w-full shrink-0 p-6 md:p-10" aria-hidden={idx !== i}
               style={b.image ? { backgroundImage: `linear-gradient(rgba(70,71,99,.85),rgba(70,71,99,.85)), url(${b.image})`, backgroundSize: "cover" } : undefined}>
            <div className="mb-5 max-w-lg">
              <h2 className="font-display text-3xl text-brand-yellow md:text-4xl">{b.title}</h2>
              {b.subtitle && <p className="mt-2 text-white/80">{b.subtitle}</p>}
              <Link href={b.cta_link || "/"} tabIndex={idx === i ? 0 : -1}
                    className="mt-4 inline-block rounded-lg bg-brand-yellow px-5 py-2 font-bold text-brand-navy">
                {b.cta_text}
              </Link>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {b.products.map((p) => {
                const sale = p.sale_price && Number(p.sale_price) < Number(p.base_price);
                return (
                  <Link key={p.id} href={`/products/${p.slug}`} tabIndex={idx === i ? 0 : -1}
                        className="w-32 shrink-0 rounded-xl bg-white p-2 text-brand-ink md:w-40">
                    <div className="relative mb-2 grid aspect-[3/4] place-items-center overflow-hidden rounded-lg bg-gray-50">
                      {p.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.cover.url} alt={p.name_ar} loading={idx === 0 ? "eager" : "lazy"} className="h-full w-full object-cover" />
                      ) : <span className="font-display text-4xl font-black text-brand-navy/10">X5</span>}
                      <div className="absolute right-1 top-1">{p.badges.slice(0, 1).map((t) => <PromoBadge key={t} text={t} />)}</div>
                    </div>
                    <div className="line-clamp-1 text-xs font-bold">{p.name_ar}</div>
                    <div className="text-xs">
                      <span className="font-bold text-brand-navy">{egp(sale ? p.sale_price! : p.base_price)}</span>
                      {sale && <span className="mr-1 text-gray-400 line-through">{egp(p.base_price)}</span>}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {n > 1 && (
        <>
          <button aria-label="السابق" onClick={() => go(-1)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/20 px-3 py-2 hover:bg-white/30">›</button>
          <button aria-label="التالي" onClick={() => go(1)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/20 px-3 py-2 hover:bg-white/30">‹</button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-2">
            {banners.map((b, k) => (
              <button key={b.id} aria-label={`سلايد ${k + 1}`} onClick={() => setI(k)}
                      className={`h-2 rounded-full transition-all ${k === i ? "w-6 bg-brand-yellow" : "w-2 bg-white/50"}`} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
