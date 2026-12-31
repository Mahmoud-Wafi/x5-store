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
export const HeroSkeleton = () => <div className="h-[30rem] w-full bg-navy-900 sm:h-[34rem] md:h-[38rem] lg:h-[40rem]" aria-hidden />;

/** العروض الشغّالة: قسم واحد متماسك، كل عرض صف بترتيب ثابت: الفايدة، التفاصيل، الإجراء. كل الأرقام من الباك. */
export async function PromoBanner() {
  const promos = await getActivePromotions();
  if (!promos.length) return null;
  return (
    <section aria-labelledby="promos-h" className="pt-8 md:pt-12">
      <Container>
        <h2 id="promos-h" className="mb-4 font-display text-xl font-bold text-navy-900 md:text-2xl">العروض الحالية</h2>
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
          {promos.map((p) => (
            <li key={p.id}>
              <Link
                href={p.href || "/search?on_sale=1"}
                className="group grid gap-3 p-4 transition-colors hover:bg-surface-muted/60 md:grid-cols-[13rem_1fr_auto] md:items-center md:gap-6 md:p-5"
              >
                {/* الفايدة */}
                <div className="flex items-center rounded-md bg-navy-900 px-4 py-3 text-white md:min-h-[4.5rem]">
                  <span dir={p.type === "percentage" ? "ltr" : "rtl"} className="num font-display text-lg font-bold leading-snug md:text-xl">
                    {p.text && p.text !== p.name ? p.text : "عرض"}
                  </span>
                </div>
                {/* التفاصيل */}
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-navy-900 md:text-lg">{p.name}</h3>
                  <p className="num mt-1 text-sm text-ink-muted">
                    {p.scope_label ? `على ${p.scope_label} · ` : ""}لحد {dateAr(p.end_at)}
                  </p>
                  <Countdown endAt={p.end_at} className="mt-2" />
                </div>
                {/* الإجراء */}
                <span className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-navy-900 px-5 text-sm font-bold text-navy-900 transition-colors group-hover:bg-navy-900 group-hover:text-white">
                  <span>تسوّق العرض</span>
                  <IconChevronLeft size={16} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

export function TrustStrip() {
  const items = [
    { Icon: IconTruck, t: "توصيل لكل المحافظات", d: "السعر حسب المحافظة" },
    { Icon: IconCash, t: "الدفع عند الاستلام", d: "أو إنستا باي وفودافون كاش" },
    { Icon: IconReturn, t: "استبدال سهل", d: "كلمنا على واتساب" },
    { Icon: IconWhatsapp, t: "واتساب", d: BRAND.phoneLocal, href: waLink("أهلاً Arabia Store، محتاج مساعدة") },
  ];
  return (
    <section aria-label="مميزات المتجر" className="border-b border-line bg-white">
      <Container>
        <ul className="grid grid-cols-2 divide-line lg:grid-cols-4 lg:divide-x lg:divide-x-reverse">
          {items.map(({ Icon, t, d, href }) => {
            const inner = (
              <>
                <Icon size={20} className="shrink-0 text-accent-500" />
                <div className="min-w-0">
                  <div className="text-[13px] font-bold leading-snug text-navy-900 sm:text-sm">{t}</div>
                  <div className="num truncate text-[11px] text-ink-muted sm:text-caption">{d}</div>
                </div>
              </>
            );
            const cls = "flex h-full min-h-14 items-center gap-2.5 px-1 py-3 sm:gap-3 lg:px-6";
            return (
              <li key={t} className="border-b border-line even:border-s [&:nth-last-child(-n+2)]:border-b-0 lg:border-b-0 lg:even:border-s-0">
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className={cn(cls, "transition-colors hover:bg-surface-muted/60")}>{inner}</a>
                ) : (
                  <div className={cls}>{inner}</div>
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
            <div className="flex items-center">
              <h2 className="font-display text-2xl font-black text-navy-900 md:text-3xl">تصفّح الأقسام</h2>
            </div>
            <p className="mt-1 text-sm text-ink-muted">اختيارات موسمية بخامات مريحة وقصّات عملية</p>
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
                  "card-hover group relative block aspect-[4/5] overflow-hidden rounded-lg bg-navy-900",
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
                    className="card-img absolute inset-0 h-full w-full object-cover object-[50%_20%] transition-transform duration-700 ease-out"
                  />
                ) : (
                  <div className="absolute inset-0 bg-navy-800" />
                )}

                {/* تدرج داكن سفلي ناعم لوضوح النص */}
                <div className="absolute inset-0 bg-gradient-to-t from-navy-900/85 via-navy-900/35 to-transparent" />

                {/* العنوان والزرار فوق الصورة مباشرة */}
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 sm:p-6 md:p-7">
                  <div className="min-w-0">
                    <h3 className="font-display text-2xl font-black text-white md:text-3xl">{c.name_ar}</h3>
                  </div>
                  <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md bg-white px-4 text-sm font-bold text-navy-900 transition-colors duration-fast group-hover:bg-surface-muted">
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
        <Skeleton key={k} className={cn("aspect-[4/5] rounded-lg sm:aspect-[3/4]", k === 2 && "sm:col-span-2 sm:aspect-[16/10] lg:col-span-1 lg:aspect-[3/4]")} />
      ))}
    </div>
  </Container>
);

function SeeAll({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-line-control bg-white px-4 text-sm font-bold text-navy-900 transition-colors hover:border-navy-900 hover:bg-navy-900 hover:text-white">
      <span>عرض الكل</span>
      <IconChevronLeft size={15} />
    </Link>
  );
}

export async function RailSection({ title, subtitle, query, href, tone, minItems = 1 }: { title: string; subtitle?: string; query: string; href: string; tone?: "muted"; minItems?: number }) {
  const r = await getProducts(query);
  if (r.results.length < minItems) return null;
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
          <p className="max-w-2xl font-display text-display-sm font-bold leading-[1.2] !text-white">لبس بسيط، مقاسات مظبوطة، وسعر مفهوم.</p>
          <p className="mt-4 max-w-prose text-lg text-navy-100">قطع تتلبس كل يوم من غير تعقيد. الدفع عند الاستلام، والاستبدال سهل لو المقاس مش مظبوط.</p>
          <Link href="/size-guide" className="mt-8 inline-flex h-12 items-center gap-2 rounded-md bg-white px-8 font-bold text-navy-900 transition-colors hover:bg-surface-muted">
            <span>دليل المقاسات</span>
            <IconChevronLeft size={18} />
          </Link>
        </Reveal>
      </Container>
    </section>
  );
}
