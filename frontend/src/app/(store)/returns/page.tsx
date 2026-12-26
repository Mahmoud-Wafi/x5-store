import type { Metadata } from "next";
import { PolicyPage } from "@/components/store/Prose";

export const metadata: Metadata = { title: "الاستبدال والاسترجاع | X5", description: "سياسة الاستبدال والاسترجاع في X5." };

export default function Returns() {
  return (
    <PolicyPage title="الاستبدال والاسترجاع" intro="لو المقاس مش مظبوط أو في عيب في القطعة، إحنا هنا نساعدك.">
      <section><h2>الاستبدال</h2><p>تقدر تستبدل القطعة خلال 14 يوم من الاستلام، بشرط تكون بحالتها وبالتيكيت.</p></section>
      <section><h2>الاسترجاع</h2><p>في حالة وجود عيب تصنيع أو لو استلمت قطعة غير اللي طلبتها، هنسترجعها أو نبدلها من غير تكلفة عليك.</p></section>
      <section><h2>إزاي تطلب؟</h2><ul><li>كلمنا على واتساب ومعاك رقم الطلب.</li><li>ابعتلنا صورة القطعة لو في عيب.</li><li>هنرتب مع المندوب ميعاد الاستلام.</li></ul></section>
    </PolicyPage>
  );
}
