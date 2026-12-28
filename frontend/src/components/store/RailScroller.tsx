"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { IconChevronLeft, IconChevronRight } from "@/components/ui";
import { cn } from "@/lib/cn";

/** غلاف عميل لريل المنتجات: أزرار يمين/شمال للديسكتوب متوافقة مع RTL + مؤشر تقدم السكرول. */
export function RailScroller({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ canPrev: false, canNext: false, progress: 0, ratio: 1 });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = Math.max(0, el.scrollWidth - el.clientWidth);
    const cur = Math.min(max, Math.abs(el.scrollLeft));
    setState({
      canPrev: cur > 4,
      canNext: max - cur > 4,
      progress: max > 0 ? cur / max : 0,
      ratio: el.scrollWidth > 0 ? Math.min(1, el.clientWidth / el.scrollWidth) : 1,
    });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [update]);

  // RTL: التالي = ناحية اليسار (scrollLeft سالب)، السابق = ناحية اليمين (موجب)
  const scrollByDir = (dir: "prev" | "next") => {
    const el = ref.current;
    if (!el) return;
    const step = Math.max(260, Math.round(el.clientWidth * 0.8));
    el.scrollBy({ left: dir === "next" ? -step : step, behavior: "smooth" });
  };

  const hasOverflow = state.canPrev || state.canNext;

  return (
    <div className="relative">
      <div
        ref={ref}
        onScroll={update}
        className="hide-scrollbar -mx-[var(--gutter)] snap-x snap-mandatory overflow-x-auto scroll-smooth px-[var(--gutter)] pb-3 md:mx-0 md:px-0"
      >
        {children}
      </div>

      {hasOverflow && (
        <>
          <button
            type="button"
            aria-label="المنتجات السابقة"
            disabled={!state.canPrev}
            onClick={() => scrollByDir("prev")}
            className={cn(
              "surface-glass absolute start-2 top-[34%] z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-navy-900 shadow-card ring-1 ring-inset ring-black/10 transition-all duration-fast md:grid",
              state.canPrev
                ? "hover:bg-yellow-400 hover:text-navy-900"
                : "pointer-events-none opacity-0",
            )}
          >
            <IconChevronRight size={22} />
          </button>
          <button
            type="button"
            aria-label="المزيد من المنتجات"
            disabled={!state.canNext}
            onClick={() => scrollByDir("next")}
            className={cn(
              "surface-glass absolute end-2 top-[34%] z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-navy-900 shadow-card ring-1 ring-inset ring-black/10 transition-all duration-fast md:grid",
              state.canNext
                ? "hover:bg-yellow-400 hover:text-navy-900"
                : "pointer-events-none opacity-0",
            )}
          >
            <IconChevronLeft size={22} />
          </button>

          {/* شريط تقدم رفيع يوضح إن في منتجات تانية بالسحب/التمرير */}
          <div aria-hidden className="mt-2 flex items-center justify-center">
            <div className="relative h-1 w-32 overflow-hidden rounded-full bg-neutral-200 md:w-44">
              <div
                className="absolute inset-y-0 rounded-full bg-navy-900 transition-[inset-inline-start] duration-150"
                style={{
                  width: `${Math.max(20, state.ratio * 100)}%`,
                  insetInlineStart: `${state.progress * (100 - Math.max(20, state.ratio * 100))}%`,
                }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

