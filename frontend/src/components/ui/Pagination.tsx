import Link from "next/link";
import { cn } from "@/lib/cn";
import { IconChevronLeft, IconChevronRight } from "./icons";

/** يولّد أرقام الصفحات مع نقاط اختصار (...) عند كثرة الصفحات */
function pageNumbers(current: number, totalPages: number): (number | "...")[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const out: (number | "...")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) out.push("...");
  for (let i = start; i <= end; i++) out.push(i);
  if (end < totalPages - 1) out.push("...");
  out.push(totalPages);
  return out;
}

const navBtnBase =
  "inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-3.5 text-sm font-bold transition-[background-color,border-color,color,box-shadow] duration-fast";
const numBtnBase =
  "num inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-2.5 text-sm font-bold transition-[background-color,border-color,color,box-shadow] duration-fast";

/** ترقيم بالروابط (SSR / SEO) لصفحات المتجر مثل الأقسام والبحث. */
export function Pagination({
  page,
  hasNext,
  hasPrev,
  hrefFor,
  total,
  pageSize = 24,
  className,
}: {
  page: number;
  hasNext: boolean;
  hasPrev: boolean;
  hrefFor: (p: number) => string;
  total?: number;
  pageSize?: number;
  className?: string;
}) {
  if (!hasNext && !hasPrev && (!total || total <= pageSize)) return null;
  const totalPages = total ? Math.max(1, Math.ceil(total / pageSize)) : hasNext ? page + 1 : page;
  if (totalPages <= 1 && !hasNext && !hasPrev) return null;
  const nums = total ? pageNumbers(page, totalPages) : [];
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = total ? Math.min(total, page * pageSize) : 0;

  return (
    <nav aria-label="التنقل بين الصفحات" className={cn("mt-12 flex flex-col items-center gap-3", className)}>
      {total !== undefined && total > 0 && (
        <p className="num text-caption text-ink-muted">
          عرض <b className="text-ink">{from}–{to}</b> من <b className="text-ink">{total}</b>
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        {hasPrev ? (
          <Link
            rel="prev"
            href={hrefFor(page - 1)}
            className={cn(navBtnBase, "gap-1 border-line-strong bg-surface text-navy-900 shadow-xs hover:border-navy-900 hover:bg-navy-900 hover:text-white")}
          >
            <IconChevronRight size={16} />
            <span>السابق</span>
          </Link>
        ) : (
          <span className={cn(navBtnBase, "gap-1 border-line bg-surface-muted text-neutral-300")} aria-disabled>
            <IconChevronRight size={16} />
            <span>السابق</span>
          </span>
        )}

        {nums.length > 0 ? (
          <div className="flex items-center gap-1">
            {nums.map((n, i) =>
              n === "..." ? (
                <span key={`e-${i}`} className="px-1.5 text-sm text-ink-muted" aria-hidden>
                  …
                </span>
              ) : n === page ? (
                <span
                  key={n}
                  aria-current="page"
                  className={cn(numBtnBase, "border-navy-900 bg-navy-900 text-yellow-400 shadow-xs")}
                >
                  {n}
                </span>
              ) : (
                <Link
                  key={n}
                  href={hrefFor(n)}
                  className={cn(numBtnBase, "border-line bg-surface text-ink hover:border-navy-900 hover:bg-navy-50")}
                >
                  {n}
                </Link>
              ),
            )}
          </div>
        ) : (
          <span className="num rounded-full bg-surface-muted px-4 py-2 text-sm font-medium text-ink-muted ring-1 ring-inset ring-line" aria-current="page">
            صفحة {page}
          </span>
        )}

        {hasNext ? (
          <Link
            rel="next"
            href={hrefFor(page + 1)}
            className={cn(navBtnBase, "gap-1 border-line-strong bg-surface text-navy-900 shadow-xs hover:border-navy-900 hover:bg-navy-900 hover:text-white")}
          >
            <span>التالي</span>
            <IconChevronLeft size={16} />
          </Link>
        ) : (
          <span className={cn(navBtnBase, "gap-1 border-line bg-surface-muted text-neutral-300")} aria-disabled>
            <span>التالي</span>
            <IconChevronLeft size={16} />
          </span>
        )}
      </div>
    </nav>
  );
}

/** ترقيم بالأزرار (Client) للوحة التحكم وصفحات حسابي والمفضلة. */
export function PaginationBar({
  page,
  total,
  pageSize,
  onChange,
  hasNext,
  hasPrev,
  className,
}: {
  page: number;
  total?: number;
  pageSize: number;
  onChange: (p: number) => void;
  hasNext?: boolean;
  hasPrev?: boolean;
  className?: string;
}) {
  const totalPages = total !== undefined ? Math.max(1, Math.ceil(total / pageSize)) : hasNext ? page + 1 : page;
  const canPrev = hasPrev ?? page > 1;
  const canNext = hasNext ?? page < totalPages;
  if (!canPrev && !canNext && totalPages <= 1) return null;

  const nums = total !== undefined ? pageNumbers(page, totalPages) : [];
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = total ? Math.min(total, page * pageSize) : 0;

  return (
    <nav aria-label="التنقل بين الصفحات" className={cn("mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row", className)}>
      {total !== undefined && total > 0 ? (
        <p className="num text-caption text-ink-muted">
          عرض <b className="text-ink">{from}–{to}</b> من <b className="text-ink">{total}</b>
        </p>
      ) : (
        <span />
      )}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onChange(page - 1)}
          className={cn(
            navBtnBase,
            "gap-1",
            canPrev
              ? "border-line-strong bg-surface text-navy-900 shadow-xs hover:border-navy-900 hover:bg-navy-900 hover:text-white"
              : "cursor-not-allowed border-line bg-surface-muted text-neutral-300",
          )}
        >
          <IconChevronRight size={16} />
          <span>السابق</span>
        </button>

        {nums.length > 0 ? (
          <div className="flex items-center gap-1">
            {nums.map((n, i) =>
              n === "..." ? (
                <span key={`e-${i}`} className="px-1.5 text-sm text-ink-muted" aria-hidden>
                  …
                </span>
              ) : n === page ? (
                <span
                  key={n}
                  aria-current="page"
                  className={cn(numBtnBase, "border-navy-900 bg-navy-900 text-yellow-400 shadow-xs")}
                >
                  {n}
                </span>
              ) : (
                <button
                  key={n}
                  type="button"
                  onClick={() => onChange(n)}
                  className={cn(numBtnBase, "border-line bg-surface text-ink hover:border-navy-900 hover:bg-navy-50")}
                >
                  {n}
                </button>
              ),
            )}
          </div>
        ) : (
          <span className="num rounded-full bg-surface-muted px-4 py-2 text-sm font-medium text-ink-muted ring-1 ring-inset ring-line" aria-current="page">
            صفحة {page}
          </span>
        )}

        <button
          type="button"
          disabled={!canNext}
          onClick={() => onChange(page + 1)}
          className={cn(
            navBtnBase,
            "gap-1",
            canNext
              ? "border-line-strong bg-surface text-navy-900 shadow-xs hover:border-navy-900 hover:bg-navy-900 hover:text-white"
              : "cursor-not-allowed border-line bg-surface-muted text-neutral-300",
          )}
        >
          <span>التالي</span>
          <IconChevronLeft size={16} />
        </button>
      </div>
    </nav>
  );
}
