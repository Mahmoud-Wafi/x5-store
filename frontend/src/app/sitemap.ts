import type { MetadataRoute } from "next";
import { api } from "@/lib/api";
import { SITE_URL, getCollections } from "@/lib/data";
import type { Paginated, ProductListItem } from "@/types";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cols = await getCollections();
  // كل المنتجات (صفحات 48) بحد أقصى 20 صفحة
  const products: ProductListItem[] = [];
  for (let page = 1; page <= 20; page++) {
    const r = await api<Paginated<ProductListItem>>(`/api/products?page_size=48&page=${page}`).catch(() => null);
    if (!r) break;
    products.push(...r.results);
    if (!r.next) break;
  }
  const statics = ["", "/collections", "/shipping", "/returns", "/size-guide", "/contact", "/about"].map((p) => ({ url: `${SITE_URL}${p}` }));
  return [
    ...statics,
    ...cols.map((c) => ({ url: `${SITE_URL}/collections/${c.slug}` })),
    ...products.map((p) => ({ url: `${SITE_URL}/products/${p.slug}` })),
  ];
}
