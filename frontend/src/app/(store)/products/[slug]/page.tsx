import { notFound } from "next/navigation";
import { AddToCart } from "@/components/store/AddToCart";
import { api } from "@/lib/api";
import { egp } from "@/lib/format";
import type { ProductDetail } from "@/types";

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await api<ProductDetail>(`/api/products/${params.slug}`).catch(() => null);
  if (!p) notFound();
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="grid aspect-[3/4] place-items-center rounded-xl bg-gray-50">
        <span className="font-display text-9xl font-black text-brand-navy/10">X5</span>
      </div>
      <div className="space-y-4">
        <h1 className="text-2xl text-brand-navy">{p.name_ar}</h1>
        <p className="text-xl font-bold">{egp(p.sale_price ?? p.base_price)}</p>
        <p className="text-gray-600">{p.description}</p>
        <AddToCart product={p} />
      </div>
    </div>
  );
}
