import Link from "next/link";
import { HeroCarousel } from "@/components/store/HeroCarousel";
import { ProductCard } from "@/components/store/ProductCard";
import { api } from "@/lib/api";
import type { Banner, Collection, Paginated, ProductListItem } from "@/types";

export default async function Home({ searchParams }: { searchParams: Record<string, string> }) {
  const qs = new URLSearchParams(searchParams).toString();
  const [collections, products, banners] = await Promise.all([
    api<Collection[]>("/api/collections"),
    api<Paginated<ProductListItem>>(`/api/products?${qs}`),
    api<Banner[]>("/api/banners", { revalidate: 60 }).catch(() => []),
  ]);
  return (
    <div className="space-y-6">
      <HeroCarousel banners={banners} />
      <div className="flex gap-2 overflow-x-auto">
        {collections.map((c) => (
          <Link key={c.id} href={`/collections/${c.slug}`}
                className="whitespace-nowrap rounded-full bg-brand-navy px-4 py-2 text-sm text-white">
            {c.name_ar}
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.results.map((p) => <ProductCard key={p.id} p={p} />)}
      </div>
    </div>
  );
}
