import Link from "next/link";
import { Reveal } from "@/components/motion";
import { Container, IconCash, IconReturn, IconShield, IconTruck, Section, Skeleton } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { api } from "@/lib/api";
import { getCollections, getProducts } from "@/lib/data";
import type { Banner } from "@/types";
import { HeroCarousel } from "./HeroCarousel";
import { ProductRail, ProductRailSkeleton } from "./ProductGrid";

export async function Hero() {
  const banners = await api<Banner[]>("/api/banners", { revalidate: 60 }).catch(() => []);
  return <HeroCarousel banners={banners} />;
}
export const HeroSkeleton = () => <div className="min-h-[34rem] bg-navy-600 md:min-h-[32rem]" aria-hidden />;

export function TrustStrip() {
  const items = [
    { Icon: IconTruck, t: "توصيل لكل المحافظات", d: "من 2 لـ5 أيام عمل" },
    { Icon: IconCash, t: "الدفع عند الاستلام", d: "أو إنستا باي وفودافون كاش" },
    { Icon: IconReturn, t: "استبدال سهل", d: "في خلال 14 يوم" },
    { Icon: IconShield, t: "جودة مضمونة", d: "خامات بنختارها بنفسنا" },
  ];
  return (
    <div className="border-b border-line bg-surface-muted">
      <Container>
        <ul className="grid grid-cols-2 gap-y-4 py-5 md:grid-cols-4">
          {items.map(({ Icon, t, d }) => (
            <li key={t} className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-yellow-100 text-navy-600"><Icon size={22} /></span>
              <div><div className="text-sm font-bold leading-tight">{t}</div><div className="text-caption text-ink-muted">{d}</div></div>
            </li>
          ))}
        </ul>
      </Container>
    </div>
  );
}

export async function CollectionCards() {
  const cols = await getCollections();
  if (!cols.length) return null;
  return (
    <Section title="تسوّق حسب القسم">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
        {cols.slice(0, 4).map((c, i) => (
          <Reveal key={c.id} delay={i * 0.04}>
            <Link href={`/collections/${c.slug}`} className="card-hover group relative block aspect-[4/5] overflow-hidden rounded-lg bg-navy-600 shadow-sm">
              {c.hero_image
                ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.hero_image} alt="" loading="lazy" decoding="async" className="card-img absolute inset-0 h-full w-full object-cover transition-transform duration-200 ease-out" />
                : <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_80%_0%,theme(colors.navy.400),transparent),linear-gradient(160deg,theme(colors.navy.600),theme(colors.navy.800))]" />}
              <div className="absolute inset-0 bg-gradient-to-t from-navy-900/80 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4"><span className="font-display text-2xl text-white">{c.name_ar}</span><span className="mt-1 block text-sm text-yellow-300">تسوّق الآن ←</span></div>
            </Link>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
export const CollectionCardsSkeleton = () => (
  <Section><Skeleton className="mb-8 h-8 w-48" /><div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">{[0, 1, 2, 3].map((k) => <Skeleton key={k} className="aspect-[4/5] rounded-lg" />)}</div></Section>
);

function SeeAll({ href }: { href: string }) {
  return <Link href={href} className={buttonClasses({ variant: "ghost", size: "sm" })}>عرض الكل</Link>;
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
    <Section tone="muted" title="ركن الأطفال" subtitle="ألوان وخامات مريحة للصغيرين" action={<SeeAll href={kids ? `/collections/${kids.slug}` : "/search?gender=kids"} />}>
      <ProductRail products={r.results} />
    </Section>
  );
}

export function EditorialBand() {
  return (
    <section className="on-dark relative overflow-hidden bg-navy-600 py-section text-white">
      <div aria-hidden className="absolute -start-24 -top-24 h-72 w-72 rounded-full bg-yellow-400/20 blur-3xl" />
      <Container narrow className="relative text-center">
        <Reveal>
          <p className="font-display text-display-sm !text-white">لبس بسيط، مقاسات مظبوطة، وسعر مفهوم.</p>
          <p className="mx-auto mt-4 max-w-prose text-lg text-navy-100">بنصمم قطع تتلبس كل يوم من غير تعقيد. الدفع عند الاستلام، والاستبدال سهل لو المقاس مش مظبوط.</p>
          <Link href="/size-guide" className={buttonClasses({ size: "lg", className: "mt-7" })}>دليل المقاسات</Link>
        </Reveal>
      </Container>
    </section>
  );
}
