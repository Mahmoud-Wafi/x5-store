import type { Metadata } from "next";
import { PolicyPage } from "@/components/store/Prose";
import { getShippingRates } from "@/lib/data";
import { egp } from "@/lib/format";

export const metadata: Metadata = { title: "الشحن والتوصيل | Arabia Store", description: "أسعار الشحن لكل محافظات مصر ومدة التوصيل." };

export default async function Shipping() {
  const rates = await getShippingRates();
  return (
    <PolicyPage title="الشحن والتوصيل" intro="بنوصّل لمحافظات مصر. سعر الشحن بيختلف حسب المحافظة وبيظهر قبل ما تأكد الطلب.">
      <section>
        <h2>أسعار الشحن</h2>
        {rates.length ? (
          <div className="overflow-hidden rounded-md border border-line">
            <table className="w-full text-sm">
              <thead className="bg-surface-muted"><tr><th scope="col" className="px-4 py-2.5 text-start font-medium text-ink-muted">المحافظة</th><th scope="col" className="px-4 py-2.5 text-start font-medium text-ink-muted">سعر الشحن</th></tr></thead>
              <tbody>{rates.map((r) => <tr key={r.governorate} className="border-t border-line"><th scope="row" className="px-4 py-2.5 text-start font-bold">{r.governorate}</th><td className="price px-4 py-2.5">{Number(r.price) === 0 ? "مجاني" : egp(r.price)}</td></tr>)}</tbody>
            </table>
          </div>
        ) : <p>الأسعار هتتضاف قريبًا.</p>}
      </section>
      {/* TODO صاحب البراند: حدّد مدة التوصيل الفعلية */}
      <section><h2>مدة التوصيل</h2><p>بنأكد معاك ميعاد التوصيل على واتساب بعد تأكيد الطلب.</p></section>
      <section><h2>الدفع</h2><ul><li>الدفع عند الاستلام.</li><li>إنستا باي أو فودافون كاش، مع رفع صورة التحويل من صفحة الطلب.</li><li>أول طلب بيحتاج عربون بسيط لتأكيد الحجز، وبيتخصم من الفاتورة.</li></ul></section>
    </PolicyPage>
  );
}
