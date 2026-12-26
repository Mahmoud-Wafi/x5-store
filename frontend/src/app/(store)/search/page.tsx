import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { Listing } from "@/components/store/Listing";
import { getFacets, getProducts } from "@/lib/data";

export const metadata: Metadata = { title: "البحث | X5", robots: { index: false } };

export default async function Search({ searchParams }: { searchParams: Record<string, string> }) {
  const [data, facets] = await Promise.all([getProducts(new URLSearchParams(searchParams).toString()), getFacets()]);
  const q = searchParams.q;
  return (
    <>
      <Container className="pt-8 md:pt-12"><h1>{q ? `نتائج البحث عن «${q}»` : searchParams.on_sale ? "عروض وتخفيضات" : searchParams.sort === "new" ? "وصل حديثًا" : "كل المنتجات"}</h1></Container>
      <Listing data={data} facets={facets} searchParams={searchParams} basePath="/search" />
    </>
  );
}
