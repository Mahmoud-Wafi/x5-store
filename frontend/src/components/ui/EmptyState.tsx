import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function EmptyState({ icon, title, description, action, className }: {
  icon?: ReactNode; title: string; description?: string; action?: ReactNode; className?: string;
}) {
  return (
    <div className={cn("mx-auto flex max-w-sm flex-col items-center px-4 py-14 text-center", className)}>
      {icon && <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-yellow-100 text-navy-600">{icon}</div>}
      <h3 className="mb-1">{title}</h3>
      {description && <p className="mb-5 text-ink-muted">{description}</p>}
      {action}
    </div>
  );
}
