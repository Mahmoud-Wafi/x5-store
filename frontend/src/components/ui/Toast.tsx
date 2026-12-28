"use client";
import { AnimatePresence, motion } from "framer-motion";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { dur, ease } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { IconAlert, IconCheck, IconClose, IconInfo } from "./icons";

type Tone = "success" | "error" | "info";
type T = { id: number; tone: Tone; message: string };
type Api = { show: (message: string, tone?: Tone) => void; success: (m: string) => void; error: (m: string) => void; info: (m: string) => void };

const Ctx = createContext<Api | null>(null);

export function useToast(): Api {
  const c = useContext(Ctx);
  if (!c) throw new Error("useToast must be used inside <ToastProvider>");
  return c;
}

const tone = {
  success: { cls: "border-success/25 border-s-4 border-s-success", icon: <IconCheck size={18} className="text-success" /> },
  error: { cls: "border-danger/25 border-s-4 border-s-danger", icon: <IconAlert size={18} className="text-danger" /> },
  info: { cls: "border-info/25 border-s-4 border-s-info", icon: <IconInfo size={18} className="text-info" /> },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<T[]>([]);
  const seq = useRef(0);
  const dismiss = useCallback((id: number) => setItems((l) => l.filter((x) => x.id !== id)), []);
  const show = useCallback((message: string, t: Tone = "info") => {
    const id = ++seq.current;
    setItems((l) => [...l.slice(-2), { id, tone: t, message }]);
    setTimeout(() => dismiss(id), t === "error" ? 6000 : 3500);
  }, [dismiss]);
  const api = useMemo<Api>(() => ({ show, success: (m) => show(m, "success"), error: (m) => show(m, "error"), info: (m) => show(m, "info") }), [show]);

  return (
    <Ctx.Provider value={api}>
      {children}
      {/* فوق شريط التابات في الموبايل */}
      <div aria-live="polite" aria-atomic="false"
           className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--tabbar-h,0px)+1rem)] z-toast flex flex-col items-center gap-2 px-4 max-md:bottom-[calc(4rem+1rem+env(safe-area-inset-bottom))]">
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div key={t.id} layout role={t.tone === "error" ? "alert" : "status"}
              initial={{ opacity: 0, y: 16, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}
              transition={{ duration: dur.base, ease: ease.out }}
              className={cn("pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-lg border bg-surface/95 px-4 py-3 text-sm font-medium shadow-lift backdrop-blur-md", tone[t.tone].cls)}>
              {tone[t.tone].icon}
              <span className="flex-1">{t.message}</span>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="إغلاق الإشعار" className="rounded-xs p-1 text-neutral-500 hover:text-ink"><IconClose size={14} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
