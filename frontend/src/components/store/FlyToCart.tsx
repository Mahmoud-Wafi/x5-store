"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import { createPortal } from "react-dom";
import { dur, ease } from "@/lib/motion";

type Fly = { id: number; src: string; from: DOMRect; to: DOMRect };

/** صورة المنتج بتطير لأيقونة السلة (FLIP: من مستطيل المصدر لمستطيل الهدف). بتتلغي مع reduced-motion (MotionConfig). */
export function useFlyToCart() {
  const [fly, setFly] = useState<Fly | null>(null);
  const start = (src: string) => {
    const from = document.querySelector<HTMLElement>("[data-fly-source]")?.getBoundingClientRect();
    const to = document.querySelector<HTMLElement>("[data-cart-target]")?.getBoundingClientRect();
    if (!from || !to || !src) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setFly({ id: Date.now(), src, from, to });
  };
  const node = fly && typeof document !== "undefined" ? createPortal(
    <motion.img key={fly.id} src={fly.src} alt="" aria-hidden
      className="pointer-events-none fixed z-toast rounded-lg object-cover shadow-md"
      style={{ left: fly.from.left, top: fly.from.top, width: fly.from.width, height: fly.from.height, transformOrigin: "center" }}
      initial={{ x: 0, y: 0, scale: 1, opacity: 0.95 }}
      animate={{
        x: fly.to.left + fly.to.width / 2 - (fly.from.left + fly.from.width / 2),
        y: fly.to.top + fly.to.height / 2 - (fly.from.top + fly.from.height / 2),
        scale: 0.08, opacity: 0.4,
      }}
      transition={{ duration: 0.7, ease: ease.inOut }}
      onAnimationComplete={() => setFly(null)} />,
    document.body) : null;
  return { start, node };
}
export const FLY_MS = dur.hero;
