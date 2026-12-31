import type { Metadata } from "next";
import { PolicyPage } from "@/components/store/Prose";
import { SizeRows } from "@/components/store/SizeGuideContent";
import { getFacets } from "@/lib/data";

export const metadata: Metadata = { title: "دليل المقاسات | Arabia Store", description: "المقاسات المتاحة في المتجر وإزاي تختار مقاسك." };

export default async function SizeGuide() {
  const facets = await getFacets();
  return (
    <PolicyPage title="دليل المقاسات" intro="المقاسات المتاحة حاليًا في المتجر.">
      <SizeRows sizes={facets.sizes} />
      <section><h2>إزاي تختار مقاسك؟</h2><ul><li>قيس محيط الصدر والوسط بشريط قياس على الجسم مباشرة.</li><li>لو بين مقاسين، اختار الأكبر للقطع الواسعة والأصغر للضيقة.</li><li>لو محتاج مساعدة، كلمنا على واتساب.</li></ul></section>
    </PolicyPage>
  );
}
