import Link from "next/link";
import { cn } from "@/lib/cn";
import { IconChevronLeft, IconChevronRight } from "./icons";

/** مبني على next/previous بتوع DRF: بيحتاج رقم الصفحة الحالي وهل في تالي/سابق. */
export function Pagination({ page, hasNext, hasPrev, hrefFor, total, pageSize }: {
  page: number; hasNext: boolean; hasPrev: boolean; hrefFor: (p: number) => string; total?: number; pageSize?: number;
}) {
  if (!hasNext && !hasPrev) return null;
  const pages = total && pageSize ? Math.ceil(total / pageSize) : null;
  const item = "grid h-11 min-w-11 place-items-center rounded-full border px-4 text-sm font-bold transition-[background-color,border-color,color,box-shadow] duration-fast";
  return (
    <nav aria-label="التنقل بين الصفحات" className="mt-12 flex items-center justify-center gap-3">
      {hasPrev
        ? <Link rel="prev" href={hrefFor(page - 1)} className={cn(item, "gap-1.5 border-line-strong bg-surface shadow-xs hover:border-navy-900 hover:bg-navy-900 hover:text-white")}><IconChevronRight size={16} /> السابق</Link>
        : <span className={cn(item, "border-line bg-surface-muted text-neutral-300")} aria-disabled><IconChevronRight size={16} /></span>}
      <span className="num rounded-full bg-surface-muted px-4 py-2 text-sm font-medium text-ink-muted ring-1 ring-inset ring-line" aria-current="page">صفحة {page}{pages ? ` من ${pages}` : ""}</span>
      {hasNext
        ? <Link rel="next" href={hrefFor(page + 1)} className={cn(item, "gap-1.5 border-line-strong bg-surface shadow-xs hover:border-navy-900 hover:bg-navy-900 hover:text-white")}>التالي <IconChevronLeft size={16} /></Link>
        : <span className={cn(item, "border-line bg-surface-muted text-neutral-300")} aria-disabled><IconChevronLeft size={16} /></span>}
    </nav>
  );
}
