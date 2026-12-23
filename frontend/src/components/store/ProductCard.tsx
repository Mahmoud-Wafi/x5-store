import Link from "next/link";
import { egp } from "@/lib/format";
import type { ProductListItem } from "@/types";
import { PromoBadge } from "./PromoBadge";

export function ProductCard({ p }: { p: ProductListItem }) {
  const onSale = p.sale_price && Number(p.sale_price) < Number(p.base_price);
  return (
    <Link href={`/products/${p.slug}`} className="group block rounded-xl border border-gray-200 bg-white p-3">
      {/* بلاطة بديلة لحد ما الصورة تتحط */}
      <div className="relative mb-3 grid aspect-[3/4] place-items-center overflow-hidden rounded-lg bg-gray-50">
        {p.cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.cover.url} alt={p.cover.alt || p.name_ar} width={p.cover.width} height={p.cover.height}
               loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <span className="font-display text-7xl font-black text-brand-navy/10">X5</span>
        )}
        <div className="absolute right-2 top-2 flex gap-1">{p.badges.map((b) => <PromoBadge key={b} text={b} />)}</div>
      </div>
      <h3 className="line-clamp-1 text-sm font-bold text-brand-ink">{p.name_ar}</h3>
      <div className="mt-1 flex items-baseline gap-2">
        <span className="font-bold text-brand-navy">{egp(onSale ? p.sale_price! : p.base_price)}</span>
        {onSale && <span className="text-xs text-gray-400 line-through">{egp(p.base_price)}</span>}
      </div>
    </Link>
  );
}
