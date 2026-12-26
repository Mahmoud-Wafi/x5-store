import { Footer } from "@/components/store/Footer";
import { Header } from "@/components/store/Header";
import { TabBar } from "@/components/store/TabBar";
import { getCollections } from "@/lib/data";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const collections = await getCollections();
  return (
    <>
      <Header collections={collections} />
      <main id="main" className="min-h-[60dvh]">{children}</main>
      <Footer collections={collections} />
      <TabBar />
    </>
  );
}
