import type { Metadata } from "next";
import { PolicyPage } from "@/components/store/Prose";

export const metadata: Metadata = { title: "الاستبدال والاسترجاع | Arabia Store", description: "سياسة الاستبدال والاسترجاع في Arabia Store." };

export default function Returns() {
  return (
    <PolicyPage title="الاستبدال والاسترجاع" intro="لو المقاس مش مظبوط أو في عيب في القطعة، إحنا هنا نساعدك.">
      {/* TODO صاحب البراند: اكتب مدة وشروط الاستبدال والاسترجاع الفعلية */}
      <section><h2>الاستبدال والاسترجاع</h2><p>لو في مشكلة في المقاس أو القطعة، كلمنا وهنوضحلك الشروط والمدة المتاحة لطلبك.</p></section>
      <section><h2>إزاي تطلب؟</h2><ul><li>كلمنا على واتساب ومعاك رقم الطلب.</li><li>ابعتلنا صورة القطعة لو في عيب.</li><li>هنرتب معاك الخطوات بعد كده.</li></ul></section>
    </PolicyPage>
  );
}
