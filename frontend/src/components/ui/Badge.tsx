import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const tones = {
  neutral: "bg-surface-muted text-neutral-700 ring-1 ring-inset ring-line",
  brand: "bg-accent-50 text-accent-700 ring-1 ring-inset ring-accent-200",
  navy: "bg-navy-900 text-white",
  success: "bg-success-bg text-success-fg ring-1 ring-inset ring-success/20",
  warning: "bg-warning-bg text-warning-fg ring-1 ring-inset ring-warning/20",
  danger: "bg-danger-bg text-danger-fg ring-1 ring-inset ring-danger/20",
  info: "bg-info-bg text-info-fg ring-1 ring-inset ring-info/20",
};
export type BadgeTone = keyof typeof tones;

export function Badge({ tone = "neutral", children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-xs px-2 py-0.5 text-caption font-bold", tones[tone], className)}>{children}</span>;
}
