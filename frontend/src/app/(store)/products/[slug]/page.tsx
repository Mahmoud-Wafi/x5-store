import { notFound } from "next/navigation";
import { AddToCart } from "@/components/store/AddToCart";
import { ProductGallery } from "@/components/store/ProductGallery";
import { api } from "@/lib/api";
import { egp } from "@/lib/format";
import type { ProductDetail } from "@/types";

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await api<ProductDetail>(`/api/products/${params.slug}`).catch(() => null);
  if (!p) notFound();
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <ProductGallery images={p.images} name={p.name_ar} />
      <div className="space-y-4">
        <h1 className="text-2xl text-brand-navy">{p.name_ar}</h1>
        <p className="text-xl font-bold">
          {egp(p.sale_price ?? p.base_price)}
          {p.sale_price && <span className="mr-2 text-sm font-normal text-gray-400 line-through">{egp(p.base_price)}</span>}
        </p>
        <p className="text-gray-600">{p.description}</p>
        <AddToCart product={p} />
      </div>
    </div>
  );
}
