import Link from "next/link";
import { Badge, Picture, Price, Skeleton } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ProductListItem } from "@/types";

/** كارت المنتج. الصورة محجوزة بـaspect-ratio 3/4 (مفيش layout shift). الهوفر على الأجهزة اللي بتدعمه بس (.card-hover). */
export function ProductCard({ p, priority, sizes = "(min-width:1024px) 25vw, 50vw", className }: {
  p: ProductListItem; priority?: boolean; sizes?: string; className?: string;
}) {
  return (
    <Link href={`/products/${p.slug}`} className={cn("card-hover group block rounded-lg", className)}>
      <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-surface-sunken card-frame shadow-sm transition-shadow duration-200 ease-out">
        {p.cover ? (
          <Picture image={p.cover} alt={p.name_ar} sizes={sizes} priority={priority}
            className="card-img h-full w-full object-cover transition-transform duration-200 ease-out" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-neutral-100 to-neutral-200">
            <span className="font-display text-6xl font-black text-navy-600/15">X5</span>
          </div>
        )}
        {p.badges.length > 0 && (
          <div className="absolute end-2 top-2 flex flex-col items-end gap-1">
            {p.badges.slice(0, 2).map((b) => <Badge key={b} tone="brand" className="shadow-sm">{b}</Badge>)}
          </div>
        )}
      </div>
      <div className="px-0.5 pt-3">
        <h3 className="line-clamp-1 text-sm font-bold text-ink">{p.name_ar}</h3>
        <Price base={p.base_price} sale={p.sale_price} size="sm" className="mt-1" showBadge={false} />
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[3/4] rounded-lg" />
      <Skeleton className="mt-3 h-4 w-3/4" />
      <Skeleton className="mt-2 h-4 w-1/3" />
    </div>
  );
}
