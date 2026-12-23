"use client";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/store/cart";
import type { ProductDetail } from "@/types";

export function AddToCart({ product }: { product: ProductDetail }) {
  const add = useCart((s) => s.add);
  const [vid, setVid] = useState<number | null>(null);
  const v = product.variants.find((x) => x.id === vid);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {product.variants.map((x) => (
          <button key={x.id} disabled={x.available < 1} onClick={() => setVid(x.id)}
            className={`rounded border px-3 py-1 text-sm ${vid === x.id ? "border-brand-navy bg-brand-navy text-white" : ""} ${x.available < 1 ? "opacity-30" : ""}`}>
            {x.color.name_ar} / {x.size.label}
          </button>
        ))}
      </div>
      <Button disabled={!v} onClick={() => v && add({ variant_id: v.id, qty: 1, name: product.name_ar, label: `${v.color.name_ar} / ${v.size.label}` })}>
        أضف للسلة
      </Button>
    </div>
  );
}
