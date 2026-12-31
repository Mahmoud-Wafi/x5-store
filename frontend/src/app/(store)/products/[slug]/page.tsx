import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { JsonLd, breadcrumbLd } from "@/components/seo/JsonLd";
import { PageEnter } from "@/components/motion";
import { ProductGallery } from "@/components/store/ProductGallery";
import { ProductRail, ProductRailSkeleton } from "@/components/store/ProductGrid";
import { RecentlyViewed } from "@/components/store/RecentlyViewed";
import { PurchasePanel } from "@/components/store/PurchasePanel";
import { Breadcrumbs, Container, Section, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { SITE_URL, getCollections, getFacets, getProducts, waLink } from "@/lib/data";
import type { ProductDetail } from "@/types";

type Props = { params: { slug: string } };
const getProduct = (slug: string) => api<ProductDetail>(`/api/products/${slug}`).catch(() => null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct(params.slug);
  if (!p) return {};
  const desc = (p.description || `${p.name_ar} من Arabia Store. توصيل لكل المحافظات والدفع عند الاستلام.`).slice(0, 160);
  return {
    title: `${p.name_ar} | Arabia Store`, description: desc,
    alternates: { canonical: `${SITE_URL}/products/${p.slug}` },
    openGraph: { title: p.name_ar, description: desc, type: "website", locale: "ar_EG", images: p.images[0] ? [{ url: p.images[0].url_800, width: p.images[0].width || undefined, height: p.images[0].height || undefined }] : undefined },
  };
}

async function Related({ collection, exclude }: { collection: string; exclude: number }) {
  const r = await getProducts(`collection=${collection}&page_size=9`);
  const items = r.results.filter((x) => x.id !== exclude).slice(0, 8);
  if (!items.length) return null;
  return <Section title="شبيه بيه" tone="muted"><ProductRail products={items} /></Section>;
}

const Chevron = () => <svg className="shrink-0 transition-transform duration-fast group-open:rotate-180" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>;

export default async function ProductPage({ params }: Props) {
  const [p, facets, cols] = await Promise.all([getProduct(params.slug), getFacets(), getCollections()]);
  if (!p) notFound();
  const col = cols.find((c) => c.slug === p.collection);
  const inStock = p.variants.some((v) => v.available > 0);
  // JSON-LD للعرض فقط: السعر هنا هو اللي السيرفر بيرجّعه
  const price = p.sale_price && Number(p.sale_price) < Number(p.base_price) ? p.sale_price : p.base_price;
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name_ar, description: p.description || undefined,
    image: p.images.map((i) => i.url_1600 || i.url), sku: p.variants[0]?.sku, url: `${SITE_URL}/products/${p.slug}`,
    brand: { "@type": "Brand", name: "Arabia Store" },
    offers: { "@type": "Offer", priceCurrency: "EGP", price, availability: `https://schema.org/${inStock ? "InStock" : "OutOfStock"}`, url: `${SITE_URL}/products/${p.slug}` },
  };
  return (
    <>
      <JsonLd data={ld} />
      <JsonLd data={breadcrumbLd([{ name: "الرئيسية", url: SITE_URL }, ...(col ? [{ name: col.name_ar, url: `${SITE_URL}/collections/${col.slug}` }] : []), { name: p.name_ar, url: `${SITE_URL}/products/${p.slug}` }])} />
      <PageEnter>
        <Container className="py-6 pb-24 md:py-10 md:pb-10">
          <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, ...(col ? [{ label: col.name_ar, href: `/collections/${col.slug}` }] : []), { label: p.name_ar }]} />
          <div className="grid gap-8 md:grid-cols-[1.05fr_1fr] md:gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
            <ProductGallery images={p.images} name={p.name_ar} />
            <div className="min-w-0">
              <h1 className="mb-4 text-3xl md:text-4xl">{p.name_ar}</h1>
              <PurchasePanel product={p} sizeRows={facets.sizes} />
              <div className="mt-8 border-t border-line">
                {p.description && (
                  <details className="group border-b border-line" open>
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between py-3 text-lg font-bold [&::-webkit-details-marker]:hidden">تفاصيل المنتج<Chevron /></summary>
                    <p className="whitespace-pre-line pb-4 text-ink-muted">{p.description}</p>
                  </details>
                )}
                <details className="group border-b border-line">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between py-3 text-lg font-bold [&::-webkit-details-marker]:hidden">المقاسات<Chevron /></summary>
                  <p className="pb-4 text-ink-muted">مش متأكد من مقاسك؟ شوف <Link href="/size-guide" className="font-bold text-navy-900 underline underline-offset-4">دليل المقاسات</Link> أو كلمنا على <a href={waLink(`أهلاً Arabia Store، عايز مساعدة في مقاس: ${p.name_ar}`)} target="_blank" rel="noopener" className="font-bold text-navy-900 underline underline-offset-4">واتساب</a>.</p>
                </details>
                <details className="group border-b border-line">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between py-3 text-lg font-bold [&::-webkit-details-marker]:hidden">التوصيل والاستبدال<Chevron /></summary>
                  <p className="pb-4 text-ink-muted">التفاصيل في صفحة <Link href="/shipping" className="font-bold text-navy-900 underline underline-offset-4">الشحن والتوصيل</Link> وصفحة <Link href="/returns" className="font-bold text-navy-900 underline underline-offset-4">الاستبدال والاسترجاع</Link>.</p>
                </details>
              </div>
            </div>
          </div>
        </Container>
      </PageEnter>
      <Suspense fallback={<Section><Skeleton className="mb-8 h-8 w-48" /><ProductRailSkeleton /></Section>}>
        <Related collection={p.collection} exclude={p.id} />
      </Suspense>
      <RecentlyViewed currentSlug={p.slug} />
    </>
  );
}
