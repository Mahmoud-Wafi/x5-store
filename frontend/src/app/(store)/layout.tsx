import { Footer } from "@/components/store/Footer";
import { Header } from "@/components/store/Header";
import { TabBar } from "@/components/store/TabBar";
import { CartSync } from "@/components/store/CartSync";
import { WishlistSync } from "@/components/store/WishlistSync";
import { JsonLd } from "@/components/seo/JsonLd";
import { BRAND } from "@/lib/brand";
import { SITE_URL, getActivePromotions, getCollections, waLink } from "@/lib/data";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [collections, promotions] = await Promise.all([getCollections(), getActivePromotions()]);
  const org = {
    "@context": "https://schema.org", "@type": "ClothingStore", name: BRAND.name, url: SITE_URL, telephone: `+${BRAND.phoneIntl}`,
    address: { "@type": "PostalAddress", streetAddress: BRAND.addressLine, addressLocality: "أبو المطامير", addressRegion: BRAND.governorate, addressCountry: "EG" },
    contactPoint: { "@type": "ContactPoint", telephone: `+${BRAND.phoneIntl}`, contactType: "customer service", availableLanguage: "Arabic", url: waLink() },
  };
  return (
    <>
      <JsonLd data={org} />
      <Header collections={collections} promotions={promotions} />
      <main id="main" className="min-h-[60dvh]">{children}</main>
      <Footer collections={collections} />
      <TabBar />
      <WishlistSync />
      <CartSync />
    </>
  );
}
