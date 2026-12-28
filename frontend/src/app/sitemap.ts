import type { MetadataRoute } from "next";
import { api } from "@/lib/api";
import { SITE_URL, getCollections } from "@/lib/data";
import type { Paginated, ProductListItem } from "@/types";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cols, first] = await Promise.all([getCollections(), api<Paginated<ProductListItem>>("/api/products?page_size=48").catch(() => null)]);
  const statics = ["", "/collections", "/shipping", "/returns", "/size-guide", "/contact", "/about"].map((p) => ({ url: `${SITE_URL}${p}` }));
  return [
    ...statics,
    ...cols.map((c) => ({ url: `${SITE_URL}/collections/${c.slug}` })),
    ...(first?.results ?? []).map((p) => ({ url: `${SITE_URL}/products/${p.slug}` })),
  ];
}
