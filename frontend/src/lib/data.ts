import { BRAND } from "@/lib/brand";
import { api } from "@/lib/api";
import type { ActivePromotion, Collection, Paginated, ProductListItem, SearchResponse } from "@/types";

export type Facets = {
  sizes: { size__label: string; size__kind: "adult" | "kids"; size__sort: number; n: number }[];
  colors: { color__slug: string; color__name_ar: string; color__hex: string; n: number }[];
  price: { min: string | null; max: string | null };
};
export type ShippingRate = { governorate: string; price: string };

/** أدوات جلب للـRSC. السيرفر بس هو اللي بيحسب الفلوس، هنا قراءة فقط. */
export const getCollections = () => api<Collection[] | Paginated<Collection>>("/api/collections").then((r) => (Array.isArray(r) ? r : r.results)).catch(() => [] as Collection[]);
export const getActivePromotions = () => api<ActivePromotion[]>("/api/promotions", { revalidate: 60 }).catch(() => [] as ActivePromotion[]);
export const getFacets = (collection = "") => api<Facets>(`/api/filters${collection ? `?collection=${encodeURIComponent(collection)}` : ""}`).catch(() => ({ sizes: [], colors: [], price: { min: null, max: null } }) as Facets);
export const getShippingRates = () => api<ShippingRate[]>("/api/shipping-rates").catch(() => [] as ShippingRate[]);
export const getProducts = (qs: string) =>
  api<Paginated<ProductListItem>>(`/api/products?${qs}`).catch(() => ({ count: 0, next: null, previous: null, results: [] }) as Paginated<ProductListItem>);
export const searchCatalog = (q: string, pageSize = 8) =>
  api<SearchResponse>(`/api/search?q=${encodeURIComponent(q)}&page_size=${pageSize}`, { revalidate: false }).catch(
    () => ({ query: q, collections: [], products: [], count: 0 }) as SearchResponse,
  );

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP || BRAND.phoneIntl;
export const waLink = (text = "") => `https://wa.me/${WHATSAPP}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
