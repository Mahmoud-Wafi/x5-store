import Link from "next/link";
import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { IconChevronRight } from "./icons";

export function Container({ children, className, as: As = "div", narrow }: { children: ReactNode; className?: string; as?: ElementType; narrow?: boolean }) {
  return <As className={cn("mx-auto w-full px-[var(--gutter)]", narrow ? "max-w-narrow" : "max-w-shell", className)}>{children}</As>;
}

/** قسم بإيقاع رأسي ثابت: 56px موبايل / 96px ديسكتوب */
export function Section({ children, className, title, subtitle, action, tone = "plain", id }: {
  children: ReactNode; className?: string; title?: string; subtitle?: string; action?: ReactNode; tone?: "plain" | "muted" | "navy"; id?: string;
}) {
  return (
    <section id={id} className={cn("py-section", tone === "muted" && "bg-surface-muted", tone === "navy" && "on-dark bg-navy-600 text-white", className)}>
      <Container>
        {(title || action) && (
          <header className="mb-6 flex items-end justify-between gap-4 md:mb-8">
            <div>
              {title && <h2 className={cn("text-xl md:text-2xl", tone === "navy" && "!text-white")}>{title}</h2>}
              {subtitle && <p className={cn("mt-1 text-ink-muted", tone === "navy" && "!text-navy-100")}>{subtitle}</p>}
            </div>
            {action}
          </header>
        )}
        {children}
      </Container>
    </section>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="مسار الصفحة" className="mb-3">
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-ink-muted">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <IconChevronRight size={14} className="rotate-180 text-neutral-400" />}
            {it.href ? <Link href={it.href} className="inline-flex min-h-11 items-center hover:text-ink hover:underline">{it.label}</Link>
              : <span aria-current="page" className="font-medium text-ink">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
