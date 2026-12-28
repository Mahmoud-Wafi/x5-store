import { Suspense } from "react";
import { PageEnter } from "@/components/motion";
import { CollectionCards, CollectionCardsSkeleton, EditorialBand, Hero, HeroSkeleton, KidsSection, PromoBanner, RailSection, RailSkeleton, TrustStrip } from "@/components/store/HomeSections";

export default function Home() {
  return (
    <PageEnter>
      <Suspense fallback={<HeroSkeleton />}><Hero /></Suspense>
      <TrustStrip />
      <Suspense fallback={null}><PromoBanner /></Suspense>
      <Suspense fallback={<CollectionCardsSkeleton />}><CollectionCards /></Suspense>
      <Suspense fallback={<RailSkeleton />}>
        <RailSection title="وصل حديثًا" subtitle="أحدث القطع في المتجر" query="sort=new&page_size=10" href="/search?sort=new" />
      </Suspense>
      <Suspense fallback={<RailSkeleton />}>
        <RailSection title="عروض وتخفيضات" query="on_sale=1&page_size=10" href="/search?on_sale=1" />
      </Suspense>
      <Suspense fallback={<RailSkeleton />}><KidsSection /></Suspense>
      <EditorialBand />
    </PageEnter>
  );
}
