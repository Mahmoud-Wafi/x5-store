import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Badge, Breadcrumbs, Container } from "@/components/ui";
import { Listing } from "@/components/store/Listing";
import { api } from "@/lib/api";
import { SITE_URL, getFacets, getProducts } from "@/lib/data";
import { dateAr } from "@/lib/format";
import type { CollectionDetail } from "@/types";

type Props = { params: { slug: string }; searchParams: Record<string, string> };
const getCollection = (slug: string) => api<CollectionDetail>(`/api/collections/${slug}`).catch(() => null);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCollection(params.slug);
  if (!c) return {};
  return {
    title: `${c.name_ar} | Arabia Store`, description: `تسوّق ${c.name_ar} من Arabia Store. توصيل لكل المحافظات والدفع عند الاستلام.`,
    alternates: { canonical: `${SITE_URL}/collections/${c.slug}` },
    openGraph: { title: c.name_ar, images: c.hero_image ? [c.hero_image] : undefined, locale: "ar_EG" },
  };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const qs = new URLSearchParams({ ...searchParams, collection: params.slug }).toString();
  const [c, data, facets] = await Promise.all([getCollection(params.slug), getProducts(qs), getFacets(params.slug)]);
  if (!c) notFound();
  return (
    <>
      <header className="border-b border-line">
        <Container className="pb-6 pt-6 md:pb-8 md:pt-8">
          <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, { label: c.name_ar }]} />
          <h1 className="text-3xl md:text-4xl">{c.name_ar}</h1>
          {/* البانر بيتكتب من الداتا ويختفي لوحده لما العرض يخلص */}
          {c.active_promotions.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {c.active_promotions.map((p) => (
                <Badge key={p.id} tone="brand" className="!px-3 !py-1.5 !text-sm">{p.text} · لحد {dateAr(p.end_at)}</Badge>
              ))}
            </div>
          )}
        </Container>
      </header>
      <Listing data={data} facets={facets} searchParams={searchParams} basePath={`/collections/${c.slug}`} />
    </>
  );
}
