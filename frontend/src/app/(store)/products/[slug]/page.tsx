import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageEnter } from "@/components/motion";
import { ProductGallery } from "@/components/store/ProductGallery";
import { ProductRail, ProductRailSkeleton } from "@/components/store/ProductGrid";
import { PurchasePanel } from "@/components/store/PurchasePanel";
import { Breadcrumbs, Container, Section, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import { SITE_URL, getCollections, getFacets, getProducts } from "@/lib/data";
import type { ProductDetail } from "@/types";

type Props = { params: { slug: string } };
const getProduct = (slug: string) => api<ProductDetail>(`/api/products/${slug}`).catch(() => null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct(params.slug);
  if (!p) return {};
  const desc = (p.description || `${p.name_ar} من X5. توصيل لكل المحافظات والدفع عند الاستلام.`).slice(0, 160);
  return {
    title: `${p.name_ar} | X5`, description: desc,
    alternates: { canonical: `${SITE_URL}/products/${p.slug}` },
    openGraph: { title: p.name_ar, description: desc, type: "website", locale: "ar_EG", images: p.images[0] ? [{ url: p.images[0].url_800, width: p.images[0].width || undefined, height: p.images[0].height || undefined }] : undefined },
  };
}

async function Related({ collection, exclude }: { collection: string; exclude: number }) {
  const r = await getProducts(`collection=${collection}&page_size=9`);
  const items = r.results.filter((x) => x.id !== exclude).slice(0, 8);
  if (!items.length) return null;
  return <Section title="ممكن يعجبك كمان" tone="muted"><ProductRail products={items} /></Section>;
}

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
    brand: { "@type": "Brand", name: "X5" },
    offers: { "@type": "Offer", priceCurrency: "EGP", price, availability: `https://schema.org/${inStock ? "InStock" : "OutOfStock"}`, url: `${SITE_URL}/products/${p.slug}` },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <PageEnter>
        <Container className="py-6 md:py-10">
          <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, ...(col ? [{ label: col.name_ar, href: `/collections/${col.slug}` }] : []), { label: p.name_ar }]} />
          <div className="grid gap-8 md:grid-cols-[1.1fr_1fr] md:gap-12">
            <ProductGallery images={p.images} name={p.name_ar} />
            <div className="min-w-0">
              <h1 className="mb-4 text-3xl md:text-4xl">{p.name_ar}</h1>
              <PurchasePanel product={p} sizeRows={facets.sizes} />
              {p.description && (
                <section className="mt-8 border-t border-line pt-6">
                  <h2 className="mb-2 text-xl">تفاصيل المنتج</h2>
                  <p className="whitespace-pre-line text-ink-muted">{p.description}</p>
                </section>
              )}
            </div>
          </div>
        </Container>
      </PageEnter>
      <Suspense fallback={<Section><Skeleton className="mb-8 h-8 w-48" /><ProductRailSkeleton /></Section>}>
        <Related collection={p.collection} exclude={p.id} />
      </Suspense>
    </>
  );
}
