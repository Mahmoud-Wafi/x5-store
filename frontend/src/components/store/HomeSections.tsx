import Link from "next/link";
import { Reveal } from "@/components/motion";
import { Container, IconCash, IconReturn, IconTruck, IconWhatsapp, Section, Skeleton } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { api } from "@/lib/api";
import { BRAND } from "@/lib/brand";
import { getCollections, getProducts } from "@/lib/data";
import type { Banner } from "@/types";
import { HeroCarousel } from "./HeroCarousel";
import { ProductRail, ProductRailSkeleton } from "./ProductGrid";

export async function Hero() {
  const banners = await api<Banner[]>("/api/banners", { revalidate: 60 }).catch(() => []);
  return <HeroCarousel banners={banners} />;
}
export const HeroSkeleton = () => <div className="h-[34rem] bg-navy-900 md:h-[40rem]" aria-hidden />;

export function TrustStrip() {
  const items = [
    { Icon: IconTruck, t: "توصيل لكل المحافظات", d: "السعر حسب المحافظة" },
    { Icon: IconCash, t: "الدفع عند الاستلام", d: "أو إنستا باي وفودافون كاش" },
    { Icon: IconReturn, t: "استبدال سهل", d: "كلمنا على واتساب" },
    { Icon: IconWhatsapp, t: "كلمنا على واتساب", d: BRAND.phoneLocal },
  ];
  return (
    <div className="border-b border-line">
      <Container>
        <ul className="grid grid-cols-2 divide-line md:grid-cols-4 md:divide-x md:divide-x-reverse">
          {items.map(({ Icon, t, d }) => (
            <li key={t} className="flex items-center gap-3 px-1 py-5 md:justify-center md:px-4">
              <Icon size={22} className="shrink-0 text-navy-900" />
              <div><div className="text-sm font-medium leading-tight">{t}</div><div className="num text-caption text-ink-muted">{d}</div></div>
            </li>
          ))}
        </ul>
      </Container>
    </div>
  );
}

/** تلات بورتريهات طويلة جنب بعض: العلامة المميزة للموقع. الاسم على الصورة، من غير جراديانت تقيل. */
export async function CollectionCards() {
  const cols = (await getCollections()).slice(0, 3);
  if (!cols.length) return null;
  return (
    <section aria-label="الأقسام" className="grid grid-cols-1 gap-0.5 sm:grid-cols-3">
      {cols.map((c, i) => (
        <Reveal key={c.id} delay={i * 0.06}>
          <Link href={`/collections/${c.slug}`} className="card-hover group relative block aspect-[4/5] overflow-hidden bg-navy-900 sm:aspect-[3/4]">
            {c.hero_image
              ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.hero_image} alt="" loading="lazy" decoding="async" className="card-img absolute inset-0 h-full w-full object-cover object-[50%_25%] transition-transform duration-700 ease-out" />
              : <div className="absolute inset-0 bg-[linear-gradient(160deg,theme(colors.navy.600),theme(colors.navy.900))]" />}
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 md:p-7">
              <span className="font-display text-2xl font-black text-white md:text-3xl">{c.name_ar}</span>
              <span className="border-b border-white pb-0.5 text-sm text-white">تسوّق</span>
            </div>
          </Link>
        </Reveal>
      ))}
    </section>
  );
}
export const CollectionCardsSkeleton = () => (
  <div className="grid grid-cols-1 gap-0.5 sm:grid-cols-3">{[0, 1, 2].map((k) => <Skeleton key={k} className="aspect-[4/5] sm:aspect-[3/4]" />)}</div>
);

function SeeAll({ href }: { href: string }) {
  return <Link href={href} className="border-b border-ink pb-0.5 text-sm font-medium hover:border-yellow-400">عرض الكل</Link>;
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
    <section className="on-dark -mb-[var(--section-y)] bg-navy-900 py-section text-white">
      <Container narrow>
        <Reveal>
          <p className="max-w-2xl font-display text-display-sm font-black !text-white">لبس بسيط، مقاسات مظبوطة، وسعر مفهوم.</p>
          <p className="mt-4 max-w-prose text-lg text-navy-100">قطع تتلبس كل يوم من غير تعقيد. الدفع عند الاستلام، والاستبدال سهل لو المقاس مش مظبوط.</p>
          <Link href="/size-guide" className="mt-7 inline-flex h-12 items-center bg-yellow-400 px-8 font-medium text-navy-900 transition-colors hover:bg-yellow-300">دليل المقاسات</Link>
        </Reveal>
      </Container>
    </section>
  );
}
