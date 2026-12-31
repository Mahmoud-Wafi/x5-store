import { Stagger, StaggerItem } from "@/components/motion";
import { cn } from "@/lib/cn";
import type { ProductListItem } from "@/types";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";
import { RailScroller } from "./RailScroller";

export function ProductGrid({
  products,
  className,
  priorityCount = 4,
  immediate = true,
}: {
  products: ProductListItem[];
  className?: string;
  priorityCount?: number;
  immediate?: boolean;
}) {
  return (
    <Stagger immediate={immediate} className={cn("grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-4 lg:grid-cols-4 lg:gap-x-5", className)}>
      {products.map((p, i) => (
        <StaggerItem key={p.id} index={i}><ProductCard p={p} priority={i < priorityCount} /></StaggerItem>
      ))}
    </Stagger>
  );
}

export function ProductGridSkeleton({ n = 8, className }: { n?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-4 lg:grid-cols-4 lg:gap-x-5", className)} aria-busy aria-label="جاري التحميل">
      {Array.from({ length: n }, (_, i) => <ProductCardSkeleton key={i} />)}
    </div>
  );
}

/** ريل أفقي بسناب وأزرار تنقّل + مؤشر تقدم. الكروت بعرض ثابت عشان مفيش قفزة. */
export function ProductRail({ products }: { products: ProductListItem[] }) {
  return (
    <RailScroller>
      <Stagger className="flex gap-3 md:gap-4">
        {products.map((p, i) => (
          <StaggerItem key={p.id} index={i} className="w-[46vw] max-w-[17rem] shrink-0 snap-start md:w-[calc(25%-0.75rem)] md:max-w-none">
            <ProductCard p={p} sizes="(min-width:1024px) 22vw, 46vw" />
          </StaggerItem>
        ))}
      </Stagger>
    </RailScroller>
  );
}

export function ProductRailSkeleton() {
  return (
    <div className="-mx-[var(--gutter)] flex gap-3 overflow-hidden px-[var(--gutter)] md:mx-0 md:gap-5 md:px-0" aria-busy aria-label="جاري التحميل">
      {Array.from({ length: 5 }, (_, i) => <div key={i} className="w-[44vw] max-w-[16rem] shrink-0 md:w-[calc(25%-1rem)]"><ProductCardSkeleton /></div>)}
    </div>
  );
}
