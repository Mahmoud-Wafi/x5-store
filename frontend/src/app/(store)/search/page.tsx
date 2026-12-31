import type { Metadata } from "next";
import Link from "next/link";
import { Container, IconChevronLeft } from "@/components/ui";
import { Listing } from "@/components/store/Listing";
import { SearchPageBar } from "@/components/store/SearchPageBar";
import { getFacets, getProducts, searchCatalog } from "@/lib/data";

export const metadata: Metadata = { title: "البحث | Arabia Store", robots: { index: false } };

export default async function Search({ searchParams }: { searchParams: Record<string, string> }) {
  const q = (searchParams.q || "").trim();
  const [data, facets, unified] = await Promise.all([
    getProducts(new URLSearchParams(searchParams).toString()),
    getFacets(),
    q ? searchCatalog(q, 1) : Promise.resolve({ query: "", collections: [], products: [], count: 0 }),
  ]);

  const title = q
    ? `نتائج البحث عن «${q}»`
    : searchParams.on_sale
      ? "عروض وتخفيضات"
      : searchParams.sort === "new"
        ? "وصل حديثًا"
        : "ابحث في Arabia Store";

  return (
    <>
      <section className="on-dark relative overflow-hidden bg-navy-900 py-10 text-white md:py-14">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-55" />
        <div aria-hidden className="pointer-events-none absolute -top-20 end-1/4 h-60 w-60 rounded-full bg-transparent blur-3xl" />
        <Container className="relative space-y-6 text-center">
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-black !text-white md:text-4xl">{title}</h1>
            <p className="num text-sm text-navy-100">
              {q
                ? `${data.count} منتج${unified.collections.length ? ` · ${unified.collections.length} قسم مطابق` : ""}`
                : "اكتب اسم منتج أو كوليكشن عشان توصله بسرعة"}
            </p>
          </div>
          <SearchPageBar initial={q} />
        </Container>
      </section>

      {unified.collections.length > 0 && (
        <section aria-label="الأقسام المطابقة" className="border-b border-line bg-surface-muted/70 py-8">
          <Container>
            <div className="mb-4 flex items-center gap-2.5">
              <span aria-hidden className="h-5 w-1 rounded-full bg-navy-900" />
              <h2 className="font-display text-xl font-black">الأقسام المطابقة</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {unified.collections.map((c) => (
                <Link
                  key={c.id}
                  href={`/collections/${c.slug}`}
                  className="card-hover group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-line bg-surface p-3 shadow-xs transition-all hover:border-navy-900 hover:shadow-card"
                >
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-navy-900">
                    {c.hero_image
                      ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.hero_image} alt="" className="card-img h-full w-full object-cover transition-transform duration-500" />
                      : <div className="grid h-full w-full place-items-center font-display text-lg font-black text-accent-300">AS</div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-lg font-black text-navy-900">{c.name_ar}</div>
                    <div className="num text-caption text-ink-muted">{c.product_count} منتج</div>
                  </div>
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-muted text-navy-900 transition-colors group-hover:bg-navy-900 group-hover:text-white">
                    <IconChevronLeft size={18} />
                  </span>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}

      <Listing data={data} facets={facets} searchParams={searchParams} basePath="/search" />
    </>
  );
}
