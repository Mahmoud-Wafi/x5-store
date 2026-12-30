import Link from "next/link";
import { Reveal } from "@/components/motion";
import { Container, IconCash, IconChevronLeft, IconReturn, IconTruck, IconWhatsapp, Section, Skeleton } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { api } from "@/lib/api";
import { BRAND } from "@/lib/brand";
import { getActivePromotions, getCollections, getProducts, waLink } from "@/lib/data";
import { dateAr } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Banner } from "@/types";
import { Countdown } from "./Countdown";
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
  const twoCol = promos.length > 1;
  return (
    <section aria-label="العروض والخصومات الحالية" className="py-7 md:py-10">
      <Container>
        <div className={cn("grid grid-cols-1 gap-4 md:gap-5", twoCol && "md:grid-cols-2")}>
          {promos.map((p) => (
            <Link
              key={p.id}
              href={p.href || "/search?on_sale=1"}
              className={cn(
                "group relative flex flex-col justify-between gap-5 overflow-hidden rounded-2xl border border-[#D9AA2B]/45 bg-gradient-to-br from-[#F9DC7F] via-[#F2C443] to-[#E5B432] p-6 text-[#222338] shadow-xs ring-1 ring-inset ring-white/45 transition-all duration-base hover:-translate-y-0.5 hover:shadow-card sm:p-7",
                !twoCol && "md:flex-row md:items-center md:px-10 md:py-8",
              )}
            >
              {/* لمعة خفيفة وهندسة بسيطة للخلفية بدون ضوضاء بصرية */}
              <div aria-hidden className="pointer-events-none absolute -end-12 -top-12 h-44 w-44 rounded-full bg-white/30 blur-2xl transition-transform duration-500 group-hover:scale-110" />
              <div aria-hidden className="pointer-events-none absolute -bottom-14 start-12 h-36 w-36 rounded-full bg-[#222338]/[0.06] blur-xl" />

              <div className="relative min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {p.text && p.text !== p.name && (
                    <span className="inline-flex items-center rounded-full bg-[#222338] px-3.5 py-1 text-xs font-black text-[#F2C443] shadow-xs sm:text-sm">
                      <span dir={p.type === "percentage" ? "ltr" : "rtl"} className="inline-block">{p.text}</span>
                    </span>
                  )}
                  <span className="num inline-flex items-center rounded-full bg-white/80 px-3 py-1 text-[12px] font-bold text-[#222338] backdrop-blur-sm">
                    {p.scope_label ? `على ${p.scope_label} · ` : ""}لحد {dateAr(p.end_at)}
                  </span>
                  <Countdown endAt={p.end_at} className="bg-[#222338]/12 text-[#222338]" />
                </div>

                <h2 className="mt-3.5 font-display text-2xl font-black leading-snug text-[#222338] md:text-3xl">
                  {p.name}
                </h2>
              </div>

              <div className="relative flex shrink-0 items-center">
                <span className="inline-flex h-11 items-center gap-2 rounded-full bg-[#222338] px-6 text-sm font-bold text-white shadow-sm transition-all duration-fast group-hover:bg-[#191A2B] group-hover:shadow-md">
                  <span>تسوّق العرض</span>
                  <IconChevronLeft size={16} className="transition-transform duration-fast group-hover:-translate-x-1" />
                </span>
              </div>
            </Link>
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
    { Icon: IconWhatsapp, t: "كلمنا على واتساب", d: BRAND.phoneLocal, href: waLink("أهلاً X5، محتاج مساعدة") },
  ];
  const cardCls =
    "group flex h-full items-center gap-3 rounded-xl border border-line/90 bg-white px-3.5 py-3 shadow-xs transition-all duration-base hover:-translate-y-0.5 hover:border-[#222338]/25 hover:shadow-sm sm:px-4 sm:py-3.5";
  return (
    <section aria-label="مميزات المتجر" className="border-b border-line bg-[#FAF9F6]">
      <Container>
        <ul className="grid grid-cols-2 gap-2.5 py-4 sm:gap-3.5 sm:py-5 lg:grid-cols-4 md:gap-4">
          {items.map(({ Icon, t, d, href }) => {
            const inner = (
              <>
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#222338]/[0.06] text-[#222338] transition-colors duration-fast group-hover:bg-[#F2C443] sm:h-10 sm:w-10">
                  <Icon size={19} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold leading-snug text-[#222338] sm:text-sm">{t}</div>
                  <div className="num truncate text-[11px] text-ink-muted sm:text-caption">{d}</div>
                </div>
                {href && <IconChevronLeft size={15} className="hidden shrink-0 text-ink-muted transition-transform group-hover:-translate-x-0.5 group-hover:text-[#222338] sm:block" />}
              </>
            );
            return (
              <li key={t}>
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className={cardCls}>
                    {inner}
                  </a>
                ) : (
                  <div className={cardCls}>{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/** تلات بورتريهات تحريرية للأقسام الرئيسية: الصورة 100% والعنوان والزرار فوقها مباشرة. */
export async function CollectionCards() {
  const cols = (await getCollections()).slice(0, 3);
  if (!cols.length) return null;
  const oddOnTablet = cols.length === 3;
  return (
    <section aria-label="الأقسام" className="py-6 md:py-9">
      <Container>
        <div className="mb-5 flex items-end justify-between gap-4 md:mb-7">
          <div>
            <div className="flex items-center gap-2.5">
              <span aria-hidden className="h-6 w-1 rounded-full bg-[#F2C443]" />
              <h2 className="font-display text-2xl font-black text-[#222338] md:text-3xl">تصفّح الأقسام</h2>
            </div>
            <p className="mt-1 ps-3.5 text-sm text-ink-muted">اختيارات موسمية بخامات مريحة وقصّات عملية</p>
          </div>
          <SeeAll href="/collections" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {cols.map((c, i) => (
            <Reveal
              key={c.id}
              delay={i * 0.06}
              className={cn(oddOnTablet && i === 2 && "sm:col-span-2 lg:col-span-1")}
            >
              <Link
                href={`/collections/${c.slug}`}
                className={cn(
                  "card-hover group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-[#222338] shadow-xs ring-1 ring-inset ring-black/10 transition-shadow duration-base hover:shadow-card",
                  oddOnTablet && i === 2 ? "sm:aspect-[16/10] lg:aspect-[3/4]" : "sm:aspect-[3/4]",
                )}
              >
                {c.hero_image ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={c.hero_image}
                    alt={c.name_ar}
                    loading="lazy"
                    decoding="async"
                    className="card-img absolute inset-0 h-full w-full object-cover object-[50%_20%] transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />
                ) : (
                  <div className="absolute inset-0 bg-[linear-gradient(160deg,#464763,#222338)]" />
                )}

                {/* تدرج داكن سفلي ناعم لوضوح النص */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#222338]/92 via-[#222338]/30 to-black/10 transition-opacity duration-base group-hover:opacity-95" />

                {/* رقم القسم الزجاجي */}
                <span
                  aria-hidden
                  className="num absolute start-4 top-4 rounded-full border border-white/25 bg-[#222338]/45 px-3 py-1 text-xs font-bold text-white backdrop-blur-md sm:start-5 sm:top-5"
                >
                  0{i + 1}
                </span>

                {/* العنوان والزرار فوق الصورة مباشرة */}
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 sm:p-6 md:p-7">
                  <div className="min-w-0">
                    {c.name_en && (
                      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-widest text-[#F2C443]/95">
                        {c.name_en}
                      </span>
                    )}
                    <h3 className="font-display text-2xl font-black text-white md:text-3xl">{c.name_ar}</h3>
                  </div>
                  <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-4 text-sm font-bold text-[#222338] shadow-xs backdrop-blur-sm transition-all duration-fast group-hover:bg-[#F2C443] group-hover:text-[#222338]">
                    <span>تسوّق</span>
                    <IconChevronLeft size={16} className="transition-transform duration-fast group-hover:-translate-x-0.5" />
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
  <Container className="py-6 md:py-9">
    <Skeleton className="mb-6 h-8 w-44" />
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
      {[0, 1, 2].map((k) => (
        <Skeleton key={k} className={cn("aspect-[4/5] rounded-2xl sm:aspect-[3/4]", k === 2 && "sm:col-span-2 sm:aspect-[16/10] lg:col-span-1 lg:aspect-[3/4]")} />
      ))}
    </div>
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
