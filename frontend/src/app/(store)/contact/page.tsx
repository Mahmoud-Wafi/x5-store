import type { Metadata } from "next";
import { PolicyPage } from "@/components/store/Prose";
import { IconWhatsapp } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { BRAND, FULL_ADDRESS } from "@/lib/brand";
import { waLink } from "@/lib/data";

export const metadata: Metadata = { title: "تواصل معنا | Arabia Store", description: "كلمنا على واتساب لأي استفسار عن الطلبات أو المقاسات." };

export default function Contact() {
  return (
    <PolicyPage title="تواصل معنا" intro="أسرع طريقة تكلمنا بيها هي واتساب.">
      <a href={waLink("أهلاً Arabia Store، عندي استفسار")} target="_blank" rel="noopener" className={buttonClasses({ size: "lg" })}><IconWhatsapp size={20} /> ابدأ محادثة على واتساب</a>
      <section><h2>بياناتنا</h2><p>العنوان: {FULL_ADDRESS}</p><p>واتساب وتليفون: <span dir="ltr" className="inline-block">{BRAND.phoneLocal}</span></p></section>
      <section><h2>ممكن نساعدك في</h2><ul><li>متابعة الطلب (ابعتلنا رقم الطلب).</li><li>اختيار المقاس.</li><li>الاستبدال والاسترجاع.</li><li>مشاكل الدفع ورفع صورة التحويل.</li></ul></section>
    </PolicyPage>
  );
}
