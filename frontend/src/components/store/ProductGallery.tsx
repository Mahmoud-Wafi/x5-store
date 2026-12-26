"use client";
import { AnimatePresence, motion } from "framer-motion";
import { forwardRef, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconButton, IconChevronLeft, IconChevronRight, IconClose, IconZoom, Picture } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dur, ease } from "@/lib/motion";
import type { Img } from "@/types";

function Lightbox({ images, index, onIndex, onClose }: { images: Img[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const [zoom, setZoom] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const n = images.length;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // RTL: السهم الشمال = التالي
      if (e.key === "ArrowLeft") { setZoom(false); onIndex((index + 1) % n); }
      if (e.key === "ArrowRight") { setZoom(false); onIndex((index - 1 + n) % n); }
    };
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = ""; prev?.focus?.(); };
  }, [index, n, onIndex, onClose]);
  const im = images[index];
  return createPortal(
    <motion.div role="dialog" aria-modal="true" aria-label="معرض الصور" className="fixed inset-0 z-sheet flex flex-col bg-navy-900/95"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: dur.base }}>
      <div className="flex items-center justify-between p-3">
        <span className="num text-sm text-white/80">{index + 1} / {n}</span>
        <IconButton ref={closeRef} aria-label="إغلاق" variant="ghost" className="!text-white hover:!bg-white/10" onClick={onClose}><IconClose /></IconButton>
      </div>
      <div className="relative min-h-0 flex-1 overflow-hidden" onClick={onClose}>
        <motion.img key={im.url_1600} src={im.url_1600 || im.url} alt={im.alt} draggable={false}
          onClick={(e) => { e.stopPropagation(); setZoom((z) => !z); }}
          animate={{ scale: zoom ? 2 : 1 }} drag={zoom} dragElastic={0.1} dragMomentum={false}
          transition={{ duration: dur.base, ease: ease.out }}
          className={cn("absolute inset-0 m-auto max-h-full max-w-full object-contain", zoom ? "cursor-zoom-out" : "cursor-zoom-in")} />
        {n > 1 && (
          <>
            <button aria-label="السابق" className="absolute end-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white" onClick={(e) => { e.stopPropagation(); setZoom(false); onIndex((index - 1 + n) % n); }}><IconChevronRight /></button>
            <button aria-label="التالي" className="absolute start-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white" onClick={(e) => { e.stopPropagation(); setZoom(false); onIndex((index + 1) % n); }}><IconChevronLeft /></button>
          </>
        )}
      </div>
    </motion.div>,
    document.body,
  );
}

/** معرض: صورة رئيسية (سحب للتبديل، كليك للتكبير) + صور مصغّرة. الإطار محجوز بـaspect-ratio. */
export const ProductGallery = forwardRef<HTMLDivElement, { images: Img[]; name: string }>(function ProductGallery({ images, name }, ref) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const n = images.length;
  if (!n) {
    return (
      <div ref={ref} className="grid aspect-[3/4] place-items-center rounded-lg bg-gradient-to-br from-neutral-100 to-neutral-200">
        <span className="font-display text-9xl font-black text-navy-600/15">X5</span>
      </div>
    );
  }
  const go = (d: number) => setI((x) => (x + d + n) % n);
  return (
    <div className="flex flex-col md:grid md:grid-cols-[5rem_1fr] md:gap-4">
      {n > 1 && (
        <ul className="hide-scrollbar order-2 mt-3 flex gap-2 overflow-x-auto md:order-none md:mt-0 md:max-h-[40rem] md:flex-col md:overflow-y-auto" aria-label="صور المنتج">
          {images.map((im, k) => (
            <li key={k} className="shrink-0">
              <button type="button" onClick={() => setI(k)} aria-label={`صورة ${k + 1}`} aria-current={k === i}
                className={cn("block overflow-hidden rounded-md border-2 transition-[border-color,opacity]", k === i ? "border-navy-600" : "border-transparent opacity-70 hover:opacity-100")}>
                <Picture image={im} alt="" sizes="80px" className="aspect-[3/4] w-14 object-cover md:w-20" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div ref={ref} data-fly-source className="relative overflow-hidden rounded-lg bg-surface-sunken">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: dur.base }}
            drag={n > 1 ? "x" : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
            onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 60) go(info.offset.x > 0 ? 1 : -1); }}
            className="touch-pan-y">
            <Picture image={images[i]} alt={images[i].alt || name} priority={i === 0} sizes="(min-width:768px) 45vw, 100vw" draggable={false}
              className="aspect-[3/4] w-full object-cover" />
          </motion.div>
        </AnimatePresence>
        <button type="button" onClick={() => setOpen(true)} aria-label="تكبير الصورة"
          className="absolute bottom-3 start-3 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-navy-600 shadow-sm backdrop-blur hover:bg-white"><IconZoom size={20} /></button>
        {n > 1 && <span className="num absolute bottom-3 end-3 rounded-full bg-navy-900/60 px-2.5 py-1 text-caption text-white">{i + 1} / {n}</span>}
      </div>
      <AnimatePresence>{open && <Lightbox images={images} index={i} onIndex={setI} onClose={() => setOpen(false)} />}</AnimatePresence>
    </div>
  );
});
