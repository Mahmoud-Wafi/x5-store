import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage } from "@/components/store/Prose";
import { IconWhatsapp } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { BRAND, FULL_ADDRESS } from "@/lib/brand";
import { waLink } from "@/lib/data";

export const metadata: Metadata = {
  title: "من نحن | Arabia Store",
  description: `Arabia Store براند ملابس من ${BRAND.governorate}. بنوصّل لكل محافظات مصر وبنرد عليك على واتساب.`,
};

export default function About() {
  return (
    <PolicyPage title="من نحن" intro="Arabia Store براند ملابس مصري، موجودين في الإسكندرية وبنوصّل لحد بيتك.">
      <section>
        <h2>إحنا مين</h2>
        <p>Arabia Store مكان بتلاقي فيه ملابس للكبار والأطفال بتتلبس كل يوم. بنختار القطع بنفسنا وبنعرضها بصورها الحقيقية، عشان اللي بتشوفه هو اللي بيوصلك.</p>
      </section>
      <section>
        <h2>إزاي بنشتغل</h2>
        <ul>
          <li>اطلب من الموقع في دقايق، واختار مقاسك ولونك.</li>
          <li>بنوصّل لكل محافظات مصر.</li>
          <li>الدفع عند الاستلام، أو إنستا باي أو فودافون كاش.</li>
          <li>أي سؤال عن مقاس أو طلب؟ كلمنا على واتساب وهنرد عليك.</li>
        </ul>
      </section>
      <section>
        <h2>فين مكاننا</h2>
        <p>{FULL_ADDRESS}.</p>
        <p dir="ltr" className="text-start">{BRAND.phoneLocal}</p>
      </section>
      <div className="flex flex-wrap gap-3">
        <a href={waLink("أهلاً Arabia Store، عندي استفسار")} target="_blank" rel="noopener" className={buttonClasses({ size: "lg" })}><IconWhatsapp size={20} /> كلمنا على واتساب</a>
        <Link href="/collections" className={buttonClasses({ size: "lg", variant: "secondary" })}>تسوّق الأقسام</Link>
      </div>
    </PolicyPage>
  );
}
