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
    title: `${c.name_ar} | X5`, description: `تسوّق ${c.name_ar} من X5. توصيل لكل المحافظات والدفع عند الاستلام.`,
    alternates: { canonical: `${SITE_URL}/collections/${c.slug}` },
    openGraph: { title: c.name_ar, images: c.hero_image ? [c.hero_image] : undefined, locale: "ar_EG" },
  };
}

export default async function CollectionPage({ params, searchParams }: Props) {
  const qs = new URLSearchParams({ ...searchParams, collection: params.slug }).toString();
  const [c, data, facets] = await Promise.all([getCollection(params.slug), getProducts(qs), getFacets()]);
  if (!c) notFound();
  return (
    <>
      <header className="relative isolate overflow-hidden bg-navy-600 text-white">
        {c.hero_image
          ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.hero_image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-50" />
          : <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60%_90%_at_90%_0%,theme(colors.navy.400),transparent)]" />}
        <Container className="on-dark py-10 md:py-16">
          <div className="[&_*]:!text-navy-100 [&_[aria-current]]:!text-white">
            <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, { label: c.name_ar }]} />
          </div>
          <h1 className="!text-white text-display-sm md:text-display">{c.name_ar}</h1>
          {/* البانر بيتكتب من الداتا ويختفي لوحده لما العرض يخلص */}
          <div className="mt-4 flex flex-wrap gap-2">
            {c.active_promotions.map((p) => (
              <Badge key={p.id} tone="brand" className="!px-3 !py-1.5 !text-sm">{p.text} · لحد {dateAr(p.end_at)}</Badge>
            ))}
          </div>
        </Container>
      </header>
      <Listing data={data} facets={facets} searchParams={searchParams} basePath={`/collections/${c.slug}`} />
    </>
  );
}
