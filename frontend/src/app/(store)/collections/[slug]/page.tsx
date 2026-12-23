import { notFound } from "next/navigation";
import { ProductCard } from "@/components/store/ProductCard";
import { api } from "@/lib/api";
import type { CollectionDetail, Paginated, ProductListItem } from "@/types";

export default async function CollectionPage({
  params, searchParams,
}: { params: { slug: string }; searchParams: Record<string, string> }) {
  const qs = new URLSearchParams({ ...searchParams, collection: params.slug }).toString();
  const [c, products] = await Promise.all([
    api<CollectionDetail>(`/api/collections/${params.slug}`).catch(() => null),
    api<Paginated<ProductListItem>>(`/api/products?${qs}`),
  ]);
  if (!c) notFound();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl text-brand-navy">{c.name_ar}</h1>
      {/* البانر بيتكتب من الداتا ويختفي لوحده لما العرض يخلص */}
      {c.active_promotions.map((p) => (
        <div key={p.id} className="rounded-xl bg-brand-yellow px-4 py-3 font-bold text-brand-navy">
          {p.text} — لحد {new Date(p.end_at).toLocaleDateString("ar-EG", { day: "numeric", month: "long" })}
        </div>
      ))}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.results.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
    </div>
  );
}
