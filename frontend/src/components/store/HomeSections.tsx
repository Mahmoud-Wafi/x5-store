import Link from "next/link";
import { Reveal } from "@/components/motion";
import { Container, IconCash, IconChevronLeft, IconReturn, IconTruck, IconWhatsapp, Section, Skeleton } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { api } from "@/lib/api";
import { BRAND } from "@/lib/brand";
import { getActivePromotions, getCollections, getProducts } from "@/lib/data";
import { dateAr } from "@/lib/format";
import type { Banner } from "@/types";
import { HeroCarousel } from "./HeroCarousel";
import { ProductRail, ProductRailSkeleton } from "./ProductGrid";

export async function Hero() {
  const banners = await api<Banner[]>("/api/banners", { revalidate: 60 }).catch(() => []);
  return <HeroCarousel banners={banners} />;
}
export const HeroSkeleton = () => <div className="h-[34rem] w-full bg-navy-900 sm:h-[38rem] md:h-[42rem] lg:h-[45rem]" aria-hidden />;

/** بانر عروض ديناميكي في الرئيسية: بيظهر لوحده لو فيه خصم شغّال ويختفي لما يخلص. */
export async function PromoBanner() {
  const promos = await getActivePromotions();
  if (!promos.length) return null;
  return (
    <section aria-label="العروض والخصومات الحالية" className="py-6 md:py-8">
      <Container>
        <div className={promos.length > 1 ? "grid gap-4 md:grid-cols-2" : ""}>
          {promos.map((p) => (
            <div
              key={p.id}
              className="promo-surface relative overflow-hidden rounded-2xl p-6 text-navy-900 shadow-card ring-1 ring-inset ring-yellow-500/35 md:px-10 md:py-8"
            >
              <div aria-hidden className="pointer-events-none absolute -end-10 -top-10 h-44 w-44 rounded-full bg-white/30 blur-2xl" />
              <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {p.text && p.text !== p.name && (
                      <span
                        dir={p.type === "percentage" ? "ltr" : "rtl"}
                        className="rounded-full bg-navy-900 px-3 py-1 text-sm font-black text-white shadow-xs"
                      >
                        {p.text}
                      </span>
                    )}
                    <span className="rounded-full bg-white/75 px-3 py-1 text-caption font-bold text-navy-900 backdrop-blur-sm">
                      {p.scope_label ? `على ${p.scope_label} · ` : ""}لحد {dateAr(p.end_at)}
                    </span>
                  </div>
                  <h2 className="mt-3 font-display text-2xl font-black text-navy-900 md:text-4xl">
                    {p.name}
                  </h2>
                </div>
                <Link
                  href={p.href || "/search?on_sale=1"}
                  className="inline-flex h-12 w-fit shrink-0 items-center gap-2 rounded-full bg-navy-900 px-7 text-sm font-bold text-white shadow-md transition-all duration-fast hover:bg-navy-800 hover:shadow-lift active:scale-[0.98]"
                >
                  <span>تسوّق العرض</span>
                  <IconChevronLeft size={16} />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function TrustStrip() {
  const items = [
    { Icon: IconTruck, t: "توصيل لكل المحافظات", d: "السعر حسب المحافظة" },
    { Icon: IconCash, t: "الدفع عند الاستلام", d: "أو إنستا باي وفودافون كاش" },
    { Icon: IconReturn, t: "استبدال سهل", d: "كلمنا على واتساب" },
    { Icon: IconWhatsapp, t: "كلمنا على واتساب", d: BRAND.phoneLocal },
  ];
  return (
    <div className="border-b border-line bg-surface-muted/70">
      <Container>
        <ul className="grid grid-cols-1 gap-3 py-5 sm:grid-cols-2 lg:grid-cols-4 md:gap-4 md:py-6">
          {items.map(({ Icon, t, d }) => (
            <li key={t} className="flex items-center gap-3 rounded-xl bg-surface p-3.5 shadow-xs ring-1 ring-inset ring-line/80 md:justify-center">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-yellow-100 text-navy-900">
                <Icon size={20} />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold leading-tight text-ink">{t}</div>
                <div className="num text-caption text-ink-muted">{d}</div>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </div>
  );
}

/** تلات بورتريهات طويلة جنب بعض: العلامة المميزة للموقع. */
export async function CollectionCards() {
  const cols = (await getCollections()).slice(0, 3);
  if (!cols.length) return null;
  return (
    <section aria-label="الأقسام" className="py-6 md:py-8">
      <Container>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">
          {cols.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.06}>
              <Link href={`/collections/${c.slug}`} className="card-hover group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-navy-900 shadow-card sm:aspect-[3/4]">
                {c.hero_image
                  ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.hero_image} alt="" loading="lazy" decoding="async" className="card-img absolute inset-0 h-full w-full object-cover object-[50%_25%] transition-transform duration-700 ease-out" />
                  : <div className="absolute inset-0 bg-[linear-gradient(160deg,theme(colors.navy.600),theme(colors.navy.900))]" />}
                <div className="absolute inset-0 bg-gradient-to-t from-navy-900/80 via-navy-900/15 to-transparent" />
                <span aria-hidden className="num absolute start-5 top-5 rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-md ring-1 ring-inset ring-white/20">0{i + 1}</span>
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 md:p-6">
                  <span className="font-display text-2xl font-black text-white md:text-3xl">{c.name_ar}</span>
                  <span className="inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-white px-4 text-sm font-bold text-navy-900 transition-colors group-hover:bg-yellow-400">
                    <span>تسوّق</span>
                    <IconChevronLeft size={16} />
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
export const CollectionCardsSkeleton = () => (
  <Container className="py-6 md:py-8">
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:gap-4">{[0, 1, 2].map((k) => <Skeleton key={k} className="aspect-[4/5] rounded-2xl sm:aspect-[3/4]" />)}</div>
  </Container>
);

function SeeAll({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-sm font-bold text-navy-900 transition-colors hover:border-navy-900 hover:bg-navy-900 hover:text-white">
      <span>عرض الكل</span>
      <IconChevronLeft size={15} />
    </Link>
  );
}

export async function RailSection({ title, subtitle, query, href, tone }: { title: string; subtitle?: string; query: string; href: string; tone?: "muted" }) {
  const r = await getProducts(query);
  if (!r.results.length) return null;
  return (
    <Section title={title} subtitle={subtitle} action={<SeeAll href={href} />} tone={tone}>
      <ProductRail products={r.results} />
    </Section>
  );
}
export const RailSkeleton = () => (
  <Section><Skeleton className="mb-8 h-8 w-56" /><ProductRailSkeleton /></Section>
);

export async function KidsSection() {
  const [cols, r] = await Promise.all([getCollections(), getProducts("gender=kids&page_size=4")]);
  const kids = cols.find((c) => c.kind === "kids");
  if (!r.results.length) return null;
  return (
    <Section title="ركن الأطفال" subtitle="ألوان وخامات مريحة للصغيرين" action={<SeeAll href={kids ? `/collections/${kids.slug}` : "/search?gender=kids"} />}>
      <ProductRail products={r.results} />
    </Section>
  );
}

export function EditorialBand() {
  return (
    <section className="on-dark relative -mb-[var(--section-y)] overflow-hidden bg-navy-900 py-section text-white">
      <div aria-hidden className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-50" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 end-10 h-72 w-72 rounded-full bg-yellow-400/20 blur-3xl" />
      <Container narrow className="relative">
        <Reveal>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-caption font-bold text-yellow-300 ring-1 ring-inset ring-white/15">
            <span className="h-1.5 w-1.5 rounded-full bg-yellow-400" aria-hidden />
            هوية X5
          </span>
          <p className="mt-4 max-w-2xl font-display text-display-sm font-black leading-[1.15] !text-white">لبس بسيط، مقاسات مظبوطة، وسعر مفهوم.</p>
          <p className="mt-4 max-w-prose text-lg text-navy-100">قطع تتلبس كل يوم من غير تعقيد. الدفع عند الاستلام، والاستبدال سهل لو المقاس مش مظبوط.</p>
          <Link href="/size-guide" className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-yellow-400 px-8 font-bold text-navy-900 shadow-md transition-all hover:bg-yellow-300 hover:shadow-lift active:scale-[0.98]">
            <span>دليل المقاسات</span>
            <IconChevronLeft size={18} />
          </Link>
        </Reveal>
      </Container>
    </section>
  );
}
