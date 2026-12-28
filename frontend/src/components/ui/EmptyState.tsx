import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({ icon, title, description, action, className }: {
  icon?: ReactNode; title: string; description?: string; action?: ReactNode; className?: string;
}) {
  return (
    <div className={cn("mx-auto flex max-w-md flex-col items-center rounded-xl border border-dashed border-line-strong bg-surface-muted/70 px-6 py-14 text-center", className)}>
      {icon && <div className="mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-yellow-100 text-navy-900 shadow-xs ring-8 ring-yellow-50">{icon}</div>}
      <h3 className="mb-1.5 font-display text-xl font-bold">{title}</h3>
      {description && <p className="mb-6 max-w-xs text-sm text-ink-muted">{description}</p>}
      {action}
    </div>
  );
}
