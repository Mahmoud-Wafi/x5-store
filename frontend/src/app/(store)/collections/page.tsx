import type { Metadata } from "next";
import { Container } from "@/components/ui";
import { CollectionCards } from "@/components/store/HomeSections";

export const metadata: Metadata = { title: "الأقسام | Arabia Store" };

export default function Collections() {
  return (
    <>
      <Container className="pb-6 pt-8 md:pt-12"><h1 className="text-3xl md:text-4xl">كل الأقسام</h1></Container>
      <CollectionCards />
    </>
  );
}
