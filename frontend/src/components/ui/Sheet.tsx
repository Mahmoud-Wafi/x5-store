"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { dur, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { IconButton } from "./Button";
import { IconClose } from "./icons";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

function useIsDesktop() {
  // بنقرأها وقت الفتح بس، فمفيش hydration mismatch
  return () => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches;
}

/**
 * Bottom sheet على الموبايل، وpanel جانبي من 768px.
 * في RTL الجنب "النهاية" هو الشمال فبينزلق من x:-100%.
 * قفل سكرول + حبس فوكس + Escape + رجوع الفوكس للزرار اللي فتحه.
 */
export function Sheet({ open, onClose, title, children, footer, side = "end", className }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; side?: "start" | "end"; className?: string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (!open) return;
    trigger.current = document.activeElement as HTMLElement | null;
    const { overflow, paddingRight } = document.body.style;
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (sbw > 0) document.body.style.paddingRight = `${sbw}px`;
    const t = setTimeout(() => (panel.current?.querySelector<HTMLElement>("[data-autofocus]") ?? panel.current?.querySelector<HTMLElement>(FOCUSABLE) ?? panel.current)?.focus(), 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
      if (e.key !== "Tab" || !panel.current) return;
      const els = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!els.length) { e.preventDefault(); return; }
      const first = els[0], last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      trigger.current?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  const desktop = open ? isDesktop() : false;
  const offX = side === "end" ? "-100%" : "100%";
  const initial = desktop ? { x: offX } : { y: "100%" };
  const sideCls = desktop ? (side === "end" ? "left-0" : "right-0") : "";

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-sheet" role="presentation">
          <motion.div className="absolute inset-0 bg-navy-900/50 backdrop-blur-[2px]" onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: dur.base, ease: ease.out }} />
          <motion.div ref={panel} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
            initial={initial} animate={{ x: 0, y: 0 }} exit={initial} transition={spring}
            className={cn(
              "absolute flex flex-col bg-surface shadow-lift outline-none",
              "inset-x-0 bottom-0 max-h-[88dvh] rounded-t-2xl",
              "md:inset-x-auto md:inset-y-0 md:bottom-auto md:max-h-none md:w-[27rem] md:rounded-none",
              sideCls, className,
            )}>
            <div aria-hidden className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-neutral-200 md:hidden" />
            <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
              <h2 id={titleId} className="font-display text-lg font-bold">{title}</h2>
              <IconButton aria-label="إغلاق" size="sm" onClick={onClose} className="rounded-full"><IconClose size={20} /></IconButton>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>
            {footer && <footer className="safe-bottom border-t border-line bg-surface-muted/60 px-5 py-3.5">{footer}</footer>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
