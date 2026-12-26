import { PageEnter } from "@/components/motion";
import { Container, EmptyState, IconSearch, Pagination } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import Link from "next/link";
import type { Facets } from "@/lib/data";
import type { Paginated, ProductListItem } from "@/types";
import { FilterButton, FilterSidebar, SortSelect } from "./FilterPanel";
import { ProductGrid } from "./ProductGrid";

const PAGE_SIZE = 24;

/** عرض نتائج مشترك بين صفحة القسم والبحث. الترقيم من next/previous بتوع DRF. */
export function Listing({ data, facets, searchParams, basePath }: {
  data: Paginated<ProductListItem>; facets: Facets; searchParams: Record<string, string>; basePath: string;
}) {
  const page = Math.max(1, Number(searchParams.page) || 1);
  const hrefFor = (p: number) => {
    const q = new URLSearchParams(searchParams); p > 1 ? q.set("page", String(p)) : q.delete("page");
    return `${basePath}${q.size ? `?${q}` : ""}`;
  };
  return (
    <Container className="py-8 md:py-12">
      <div className="mb-6 flex items-center justify-between gap-3">
        <p className="num text-sm text-ink-muted" aria-live="polite">{data.count} منتج</p>
        <div className="flex items-center gap-2"><SortSelect /><FilterButton facets={facets} /></div>
      </div>
      <div className="md:grid md:grid-cols-[15rem_1fr] md:gap-10">
        <FilterSidebar facets={facets} />
        <div className="min-w-0">
          {data.results.length ? (
            <PageEnter key={page + JSON.stringify(searchParams)}>
              <ProductGrid products={data.results} className="lg:grid-cols-3 xl:grid-cols-4" />
              <Pagination page={page} hasNext={!!data.next} hasPrev={!!data.previous} hrefFor={hrefFor} total={data.count} pageSize={PAGE_SIZE} />
            </PageEnter>
          ) : (
            <EmptyState icon={<IconSearch size={28} />} title="مفيش منتجات مطابقة"
              description="جرّب تشيل بعض الفلاتر أو تغيّر البحث."
              action={<Link href={basePath} className={buttonClasses({ variant: "secondary" })}>مسح الفلاتر</Link>} />
          )}
        </div>
      </div>
    </Container>
  );
}
