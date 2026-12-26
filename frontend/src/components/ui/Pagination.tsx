import Link from "next/link";
import { cn } from "@/lib/cn";
import { IconChevronLeft, IconChevronRight } from "./icons";

/** مبني على next/previous بتوع DRF: بيحتاج رقم الصفحة الحالي وهل في تالي/سابق. */
export function Pagination({ page, hasNext, hasPrev, hrefFor, total, pageSize }: {
  page: number; hasNext: boolean; hasPrev: boolean; hrefFor: (p: number) => string; total?: number; pageSize?: number;
}) {
  if (!hasNext && !hasPrev) return null;
  const pages = total && pageSize ? Math.ceil(total / pageSize) : null;
  const item = "grid h-11 min-w-11 place-items-center rounded-md border px-3 text-sm font-bold transition-colors";
  return (
    <nav aria-label="التنقل بين الصفحات" className="mt-10 flex items-center justify-center gap-3">
      {hasPrev
        ? <Link rel="prev" href={hrefFor(page - 1)} className={cn(item, "gap-1.5 border-line-strong hover:border-navy-600")}><IconChevronRight size={16} /> السابق</Link>
        : <span className={cn(item, "border-line text-neutral-300")} aria-disabled><IconChevronRight size={16} /></span>}
      <span className="num text-sm text-ink-muted" aria-current="page">صفحة {page}{pages ? ` من ${pages}` : ""}</span>
      {hasNext
        ? <Link rel="next" href={hrefFor(page + 1)} className={cn(item, "gap-1.5 border-line-strong hover:border-navy-600")}>التالي <IconChevronLeft size={16} /></Link>
        : <span className={cn(item, "border-line text-neutral-300")} aria-disabled><IconChevronLeft size={16} /></span>}
    </nav>
  );
}
