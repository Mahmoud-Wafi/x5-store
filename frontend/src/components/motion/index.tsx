"use client";
import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { dur, ease, item, pageEnter, stagger } from "@/lib/motion";

/** دخول الصفحة: fade + طلوع قصير، 240ms. */
export function PageEnter({ children, className }: { children: ReactNode; className?: string }) {
  return <motion.div className={className} variants={pageEnter} initial="hidden" animate="show">{children}</motion.div>;
}

/** ظهور عند السكرول، بهامش كبير عشان يبدأ قبل ما العنصر يوصل الشاشة. */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }} transition={{ duration: dur.slow, ease: ease.out, delay }}>
      {children}
    </motion.div>
  );
}

/** جريد/ريل بـstagger 40ms (بحد أقصى 12 عنصر). كل ابن لازم يكون <StaggerItem>.
 * استخدم immediate في قوائم البحث/الأقسام/الترقيم عشان المنتجات الجديدة تظهر فوراً بدون whileInView stale state. */
export function Stagger({ children, className, as = "div", immediate = false }: { children: ReactNode; className?: string; as?: "div" | "ul"; immediate?: boolean }) {
  const C = as === "ul" ? motion.ul : motion.div;
  if (immediate) {
    return (
      <C className={className} variants={stagger} initial="hidden" animate="show">
        {children}
      </C>
    );
  }
  return (
    <C className={className} variants={stagger} initial="hidden" whileInView="show" viewport={{ once: true, amount: "some" }}>
      {children}
    </C>
  );
}
export function StaggerItem({ children, className, index = 0, as = "div" }: { children: ReactNode; className?: string; index?: number; as?: "div" | "li" }) {
  const C = as === "li" ? motion.li : motion.div;
  // staggerChildren من الأب بيدي 40ms لكل عنصر؛ بعد العنصر 12 بنرجّع التأخير الزيادة بالسالب فالسقف ثابت
  const overflow = Math.max(0, index - 12) * 0.04;
  return <C className={className} variants={item} transition={{ duration: dur.base, ease: ease.out, delay: -overflow }}>{children}</C>;
}
