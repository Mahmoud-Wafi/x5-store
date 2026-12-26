/** مفردات الحركة المشتركة. أي حركة في الموقع بتاخد قيمها من هنا. (موثقة في DESIGN.md) */
import type { Transition, Variants } from "framer-motion";

export const ease = {
  out: [0.22, 1, 0.36, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
};
export const dur = { fast: 0.16, base: 0.24, slow: 0.4, hero: 0.7 };
export const spring = { type: "spring", stiffness: 380, damping: 34, mass: 0.9 } as const satisfies Transition;
export const STAGGER = 0.04; // 40ms بين العناصر
export const STAGGER_MAX = 12; // بعد 12 عنصر مفيش تأخير زيادة عشان الجريد الطويل ميزحفش

export const pageEnter: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: dur.base, ease: ease.out } },
};
export const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: STAGGER, delayChildren: 0.02 } },
};
export const item: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: dur.base, ease: ease.out } },
};
export const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: dur.base } },
};
/** تأخير كل عنصر حسب ترتيبه، بحد أقصى */
export const delayFor = (i: number) => Math.min(i, STAGGER_MAX) * STAGGER;
