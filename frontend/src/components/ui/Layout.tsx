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
    <section id={id} className={cn("py-section", tone === "muted" && "bg-surface-muted border-y border-line/70", tone === "navy" && "on-dark bg-navy-900 text-white", className)}>
      <Container>
        {(title || action) && (
          <header className="mb-7 flex flex-wrap items-end justify-between gap-4 md:mb-9">
            <div className="min-w-0">
              {title && (
                <div className="flex items-center gap-2.5">
                  <span aria-hidden className={cn("h-6 w-1 rounded-full", tone === "navy" ? "bg-yellow-400" : "bg-yellow-400")} />
                  <h2 className={cn("font-display text-2xl font-black md:text-3xl", tone === "navy" && "!text-white")}>{title}</h2>
                </div>
              )}
              {subtitle && <p className={cn("mt-1.5 ps-3.5 text-sm text-ink-muted md:text-base", tone === "navy" && "!text-navy-100")}>{subtitle}</p>}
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
