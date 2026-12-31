import { Container, EmptyState, IconSearch, Pagination } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import Link from "next/link";
import type { Facets } from "@/lib/data";
import type { Paginated, ProductListItem } from "@/types";
import { FilterButton, FilterSidebar, SortSelect } from "./FilterPanel";
import { ProductGrid } from "./ProductGrid";
import { QuickChips } from "./QuickChips";

/** عرض نتائج مشترك بين صفحة القسم والبحث بترقيم كامل (SEO + URL). */
export function Listing({ data, facets, searchParams, basePath }: {
  data: Paginated<ProductListItem>; facets: Facets; searchParams: Record<string, string>; basePath: string;
}) {
  const page = Math.max(1, Number(searchParams.page) || 1);
  const pageSize = Math.min(48, Math.max(1, Number(searchParams.page_size) || 10));
  const hrefFor = (p: number) => {
    const q = new URLSearchParams(searchParams);
    p > 1 ? q.set("page", String(p)) : q.delete("page");
    return `${basePath}${q.size ? `?${q}` : ""}`;
  };
  const listKey = `${basePath}?${new URLSearchParams(searchParams).toString()}`;
  return (
    <Container className="py-8 md:py-12">
      <QuickChips facets={facets} searchParams={searchParams} basePath={basePath} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="num text-sm text-ink-muted" aria-live="polite">{data.count} منتج</p>
        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end"><SortSelect /><FilterButton facets={facets} /></div>
      </div>
      <div className="lg:grid lg:grid-cols-[16rem_1fr] lg:gap-10">
        <FilterSidebar facets={facets} />
        <div className="min-w-0">
          {data.results.length ? (
            <>
              <ProductGrid key={listKey} products={data.results} immediate className="lg:grid-cols-3 xl:grid-cols-4" />
              <Pagination
                page={page}
                hasNext={!!data.next}
                hasPrev={!!data.previous}
                hrefFor={hrefFor}
                total={data.count}
                pageSize={pageSize}
              />
            </>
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
