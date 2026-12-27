import Link from "next/link";
import { Picture, Price, Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ProductListItem } from "@/types";

/** كارت المنتج: بورتريه 3/4 بزوايا حادة، بدون ظل. الاسم والسعر تحت الصورة بخط صغير. الهوفر على الماوس بس (.card-hover). */
export function ProductCard({ p, priority, sizes = "(min-width:1024px) 25vw, 50vw", className }: {
  p: ProductListItem; priority?: boolean; sizes?: string; className?: string;
}) {
  return (
    <Link href={`/products/${p.slug}`} className={cn("card-hover group block", className)}>
      <div className="relative aspect-[3/4] overflow-hidden bg-surface-sunken">
        {p.cover ? (
          <Picture image={p.cover} alt={p.name_ar} sizes={sizes} priority={priority}
            className="card-img h-full w-full object-cover transition-transform duration-500 ease-out" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-neutral-100">
            <span className="font-display text-6xl font-black text-navy-600/15">X5</span>
          </div>
        )}
        {p.badges.length > 0 && (
          <span className="absolute start-0 top-3 bg-yellow-400 px-2.5 py-1 text-xs font-bold text-navy-900">{p.badges[0]}</span>
        )}
      </div>
      <div className="pt-2.5">
        <h3 className="line-clamp-1 text-[0.9375rem] font-normal text-ink">{p.name_ar}</h3>
        <Price base={p.base_price} sale={p.sale_price} size="sm" className="mt-0.5" showBadge={false} />
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[3/4]" />
      <Skeleton className="mt-3 h-4 w-3/4" />
      <Skeleton className="mt-2 h-4 w-1/3" />
    </div>
  );
}
