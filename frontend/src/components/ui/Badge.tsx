import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const tones = {
  neutral: "bg-neutral-100 text-neutral-700 ring-1 ring-inset ring-neutral-200/80",
  brand: "bg-yellow-400 text-navy-900 ring-1 ring-inset ring-yellow-500/30",
  navy: "bg-navy-900 text-white",
  success: "bg-success-bg text-success-fg ring-1 ring-inset ring-success/20",
  warning: "bg-warning-bg text-warning-fg ring-1 ring-inset ring-warning/20",
  danger: "bg-danger-bg text-danger-fg ring-1 ring-inset ring-danger/20",
  info: "bg-info-bg text-info-fg ring-1 ring-inset ring-info/20",
};
export type BadgeTone = keyof typeof tones;

export function Badge({ tone = "neutral", children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-caption font-bold", tones[tone], className)}>{children}</span>;
}
