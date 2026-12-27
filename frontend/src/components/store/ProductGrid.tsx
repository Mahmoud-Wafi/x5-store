import { Stagger, StaggerItem } from "@/components/motion";
import { cn } from "@/lib/cn";
import type { ProductListItem } from "@/types";
import { ProductCard, ProductCardSkeleton } from "./ProductCard";

export function ProductGrid({ products, className, priorityCount = 4 }: { products: ProductListItem[]; className?: string; priorityCount?: number }) {
  return (
    <Stagger className={cn("grid grid-cols-2 gap-x-2 gap-y-8 md:grid-cols-3 md:gap-x-3 lg:grid-cols-4", className)}>
      {products.map((p, i) => (
        <StaggerItem key={p.id} index={i}><ProductCard p={p} priority={i < priorityCount} /></StaggerItem>
      ))}
    </Stagger>
  );
}

export function ProductGridSkeleton({ n = 8, className }: { n?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-x-2 gap-y-8 md:grid-cols-3 md:gap-x-3 lg:grid-cols-4", className)} aria-busy aria-label="جاري التحميل">
      {Array.from({ length: n }, (_, i) => <ProductCardSkeleton key={i} />)}
    </div>
  );
}

/** ريل أفقي بسناب. الكروت بعرض ثابت عشان مفيش قفزة. */
export function ProductRail({ products }: { products: ProductListItem[] }) {
  return (
    <Stagger className="hide-scrollbar -mx-[var(--gutter)] flex snap-x snap-mandatory gap-2 overflow-x-auto px-[var(--gutter)] pb-2 md:mx-0 md:gap-3 md:px-0">
      {products.map((p, i) => (
        <StaggerItem key={p.id} index={i} className="w-[44vw] max-w-[16rem] shrink-0 snap-start md:w-[calc(25%-1rem)]">
          <ProductCard p={p} sizes="(min-width:1024px) 22vw, 44vw" />
        </StaggerItem>
      ))}
    </Stagger>
  );
}

export function ProductRailSkeleton() {
  return (
    <div className="-mx-[var(--gutter)] flex gap-3 overflow-hidden px-[var(--gutter)] md:mx-0 md:gap-5 md:px-0" aria-busy aria-label="جاري التحميل">
      {Array.from({ length: 5 }, (_, i) => <div key={i} className="w-[44vw] max-w-[16rem] shrink-0 md:w-[calc(25%-1rem)]"><ProductCardSkeleton /></div>)}
    </div>
  );
}
