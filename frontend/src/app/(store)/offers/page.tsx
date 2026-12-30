import type { Metadata } from "next";
import Link from "next/link";
import { Countdown } from "@/components/store/Countdown";
import { ProductGrid } from "@/components/store/ProductGrid";
import { Breadcrumbs, Container, EmptyState, IconChevronLeft } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { api } from "@/lib/api";
import { dateAr } from "@/lib/format";
import type { ProductListItem } from "@/types";

export const metadata: Metadata = {
  title: "العروض والتخفيضات | X5",
  description: "تصفّح جميع العروض والخصومات الحالية في متجر X5 — بتتطبق تلقائيًا في السلة.",
};

type OfferItem = {
  id: number;
  name: string;
  type: string;
  value: string;
  bundle_qty?: number | null;
  bundle_pay?: number | null;
  buy_qty?: number | null;
  get_qty?: number | null;
  min_subtotal?: string | null;
  end_at: string;
  text: string;
  href: string;
  scope_label: string;
  products: ProductListItem[];
};

export default async function OffersPage() {
  const offers = await api<OfferItem[]>("/api/offers", { revalidate: 60 }).catch(() => []);

  return (
    <>
      <section className="on-dark relative overflow-hidden bg-navy-900 py-10 text-white md:py-14">
        <div aria-hidden className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-55" />
        <div aria-hidden className="pointer-events-none absolute -top-20 start-1/4 h-60 w-60 rounded-full bg-yellow-400/20 blur-3xl" />
        <Container className="relative">
          <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, { label: "العروض" }]} />
          <h1 className="font-display text-3xl font-black !text-white md:text-5xl">العروض والتخفيضات الحالية</h1>
          <p className="mt-2 max-w-xl text-navy-100">جميع العروض بتتطبق تلقائيًا جوه السلة — مفيش كود مطلوب إلا لو العرض بكوبون.</p>
        </Container>
      </section>

      <Container className="space-y-12 py-10 md:py-14">
        {offers.length === 0 ? (
          <EmptyState
            title="مفيش عروض عامة شغالة دلوقتي"
            description="تابعنا قريبًا لعروض الموسم الجديدة أو تصفّح أحدث المنتجات."
            action={<Link href="/search?sort=new" className={buttonClasses()}>تصفّح وصل حديثًا</Link>}
          />
        ) : (
          offers.map((o) => (
            <section key={o.id} className="space-y-6">
              <div className="promo-surface relative overflow-hidden rounded-2xl p-6 text-navy-900 shadow-card md:p-8">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {o.text && o.text !== o.name && (
                        <span className="rounded-full bg-navy-900 px-3 py-1 text-sm font-black text-white">
                          <span dir={o.type === "percentage" ? "ltr" : "rtl"} className="inline-block">{o.text}</span>
                        </span>
                      )}
                      {o.scope_label && (
                        <span className="rounded-full bg-white/75 px-3 py-1 text-caption font-bold text-navy-900">
                          على {o.scope_label}
                        </span>
                      )}
                      <Countdown endAt={o.end_at} />
                    </div>
                    <h2 className="font-display text-2xl font-black text-navy-900 md:text-3xl">{o.name}</h2>
                    <p className="text-sm font-medium text-navy-900/80">
                      ساري حتى {dateAr(o.end_at, { day: "numeric", month: "long", year: "numeric" })}
                      {o.min_subtotal ? ` · حد أدنى للسلة ${o.min_subtotal} ج.م` : ""}
                    </p>
                  </div>
                  <Link
                    href={o.href || "/search?on_sale=1"}
                    className="inline-flex h-12 w-fit shrink-0 items-center gap-2 rounded-full bg-navy-900 px-6 text-sm font-bold text-white shadow-sm hover:bg-navy-800"
                  >
                    <span>تسوّق العرض</span>
                    <IconChevronLeft size={16} />
                  </Link>
                </div>
              </div>
              {o.products.length > 0 && <ProductGrid products={o.products} />}
            </section>
          ))
        )}
      </Container>
    </>
  );
}

