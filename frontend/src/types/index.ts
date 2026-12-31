export type Color = { id: number; name_ar: string; slug: string; hex: string };
export type Size = { id: number; label: string; kind: "adult" | "kids"; sort: number };
export type Img = {
  url: string; url_400: string; url_800: string; url_1600: string;
  alt: string; width: number; height: number; variant_id: number | null;
};

export type Variant = {
  id: number; sku: string; color: Color; size: Size;
  price_override: string | null; available: number;
};

export type ProductListItem = {
  id: number; slug: string; name_ar: string; base_price: string; sale_price: string | null;
  cover: Img | null; hover?: Img | null; colors?: { slug: string; name_ar: string; hex: string }[]; badges: string[];
};

export type ProductDetail = ProductListItem & {
  description: string; collection: string; category: string; gender: string;
  variants: Variant[]; images: Img[]; sale_start: string | null; sale_end: string | null;
};

export type Collection = { id: number; slug: string; name_ar: string; name_en: string; kind: string; hero_image: string };
export type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export type PricedLine = {
  variant_id: number; qty: number; unit_price: string; original_unit_price: string;
  discount_amount: string; is_gift: boolean; line_total: string;
  available?: number; // المتاح فعليًا في المخزون (من الباك)
};
export type CartPrice = {
  subtotal: string; discount_total: string; applied: string[]; warnings: string[]; lines: PricedLine[];
  // بترجع لما نبعت governorate. null = المحافظة مش متاحة. كلها محسوبة في السيرفر.
  shipping?: string | null; total?: string | null; deposit_amount?: string | null; amount_due_on_delivery?: string | null;
};

export type Banner = {
  id: number; title: string; subtitle: string; cta_text: string; cta_link: string;
  image: string; autoplay_seconds: number; products: ProductListItem[];
};
export type ActivePromotion = {
  id: number; name: string; type: string; value: string; end_at: string; text: string;
  href?: string; scope_label?: string;
};
export type CollectionDetail = Collection & { active_promotions: ActivePromotion[] };
export type SearchCollection = Collection & { product_count: number };
export type SearchResponse = {
  query: string; collections: SearchCollection[]; products: ProductListItem[]; count: number;
};
