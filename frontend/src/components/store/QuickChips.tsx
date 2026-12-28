import Link from "next/link";
import { cn } from "@/lib/cn";
import type { Facets } from "@/lib/data";

/** فلاتر سريعة كروابط (الحالة كلها في الـURL). */
export function QuickChips({ facets, searchParams, basePath }: { facets: Facets; searchParams: Record<string, string>; basePath: string }) {
  const href = (patch: Record<string, string | null>) => {
    const q = new URLSearchParams(searchParams); q.delete("page");
    Object.entries(patch).forEach(([k, v]) => (v === null ? q.delete(k) : q.set(k, v)));
    return `${basePath}${q.size ? `?${q}` : ""}`;
  };
  const sizes = Array.from(new Set(facets.sizes.filter((s) => s.size__kind === "adult").map((s) => s.size__label))).slice(0, 5);
  const chips: { label: string; on: boolean; to: string }[] = [
    { label: "وصل حديثًا", on: searchParams.sort === "new", to: href({ sort: searchParams.sort === "new" ? null : "new" }) },
    { label: "عروض", on: searchParams.on_sale === "1", to: href({ on_sale: searchParams.on_sale === "1" ? null : "1" }) },
    { label: "الأقل سعرًا", on: searchParams.sort === "price_asc", to: href({ sort: searchParams.sort === "price_asc" ? null : "price_asc" }) },
    ...sizes.map((s) => ({ label: `مقاس ${s}`, on: searchParams.size === s, to: href({ size: searchParams.size === s ? null : s }) })),
  ];
  return (
    <nav aria-label="فلاتر سريعة" className="hide-scrollbar -mx-[var(--gutter)] mb-6 flex gap-2 overflow-x-auto px-[var(--gutter)] pb-1 md:mx-0 md:px-0">
      {chips.map((c) => (
        <Link key={c.label} href={c.to} aria-current={c.on ? "true" : undefined} scroll={false}
          className={cn("inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 text-sm font-medium shadow-xs transition-[background-color,border-color,color,box-shadow] duration-fast",
            c.on ? "border-navy-900 bg-navy-900 font-bold text-white shadow-sm" : "border-line-strong bg-surface text-ink hover:border-navy-900 hover:bg-neutral-50")}>{c.label}</Link>))}
    </nav>
  );
}
