import Link from "next/link";
import { QuickAdd } from "@/components/store/QuickAdd";
import { WishlistButton } from "@/components/store/WishlistButton";
import { Picture, Price, Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ProductListItem } from "@/types";

/** كارت المنتج: بورتريه 3/4 بزوايا حادة، بدون ظل. الاسم والسعر تحت الصورة بخط صغير. الهوفر على الماوس بس (.card-hover). */
export function ProductCard({ p, priority, sizes = "(min-width:1024px) 25vw, 50vw", className }: {
  p: ProductListItem; priority?: boolean; sizes?: string; className?: string;
}) {
  const colors = p.colors ?? [];
  const href = `/products/${p.slug}`;
  return (
    <div className={cn("group/card card-hover group", className)}>
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-surface-sunken ring-1 ring-inset ring-line/80 transition-shadow duration-base ease-out md:group-hover/card:shadow-card">
        {/* رابط الصورة مخفي عن قارئ الشاشة والكيبورد: رابط الاسم تحته هو الأساسي */}
        <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0 block">
          {p.cover ? (
            <Picture image={p.cover} alt="" sizes={sizes} priority={priority}
              className="card-img h-full w-full object-cover transition-transform duration-500 ease-out" />
          ) : (
            <div className="hero-grid-pattern grid h-full w-full place-items-center bg-neutral-100">
              <span className="font-display text-5xl font-black text-navy-600/20">X5</span>
            </div>
          )}
          {/* الصورة التانية على الماوس بس (الموبايل مفيش hover) */}
          {p.hover && <Picture image={p.hover} alt="" sizes={sizes} className="absolute inset-0 hidden h-full w-full object-cover opacity-0 transition-opacity duration-base ease-out md:block md:group-hover:opacity-100 motion-reduce:transition-none" />}
        </Link>
        {p.badges.length > 0 && (
          <span className="pointer-events-none absolute start-2.5 top-2.5 rounded-full bg-yellow-400 px-2.5 py-1 text-[11px] font-black text-navy-900 shadow-xs ring-1 ring-inset ring-yellow-500/30">
            <span dir={/^-\d+%$/.test(p.badges[0]) ? "ltr" : "rtl"} className="inline-block">{p.badges[0]}</span>
          </span>
        )}
        <WishlistButton product={p} className="absolute end-2.5 top-2.5 z-10" />
        <QuickAdd p={p} />
      </div>
      <Link href={href} className="block px-0.5 pt-3">
        <h3 className="line-clamp-1 text-[0.9375rem] font-semibold text-ink transition-colors group-hover/card:text-navy-600">{p.name_ar}</h3>
        <Price base={p.base_price} sale={p.sale_price} size="sm" className="mt-0.5" showBadge={false} />
        {colors.length > 1 && (
          <ul aria-label="الألوان المتاحة" className="mt-2 flex items-center gap-1.5">
            {colors.slice(0, 5).map((c) => (
              <li key={c.slug}><span className="block h-3.5 w-3.5 rounded-full border border-white shadow-xs ring-1 ring-black/15" style={{ background: c.hex }} title={c.name_ar} /><span className="sr-only">{c.name_ar}</span></li>))}
            {colors.length > 5 && <li className="num text-caption text-ink-muted">+{colors.length - 5}</li>}
          </ul>)}
      </Link>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[3/4] rounded-xl" />
      <Skeleton className="mt-3 h-4 w-3/4 rounded-full" />
      <Skeleton className="mt-2 h-4 w-1/3 rounded-full" />
    </div>
  );
}
