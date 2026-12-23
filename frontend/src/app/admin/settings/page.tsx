"use client";
import { useEffect, useState } from "react";
import { Btn, Err, Field, Title, inp } from "@/components/admin/ui";
import { send, useAdminData } from "@/hooks/useAdmin";

const FIELDS: [string, string, string][] = [
  ["deposit_min", "أقل عربون (ج.م)", "number"], ["deposit_percent", "نسبة العربون %", "number"],
  ["pending_expiry_hours", "تقفيل الأوردر المعلّق بعد (ساعات)", "number"],
  ["pending_reminder_hours_before", "تذكير قبل التقفيل بـ (ساعات)", "number"],
  ["max_cart_discount_percent", "سقف الخصم العام على السلة %", "number"], ["max_bundles_per_order", "أقصى باندلات في الأوردر", "number"],
];

export default function Settings() {
  const s = useAdminData<any>("/admin/api/settings");
  const rates = useAdminData<any[]>("/admin/api/shipping-rates/");
  const [f, setF] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [nr, setNr] = useState({ governorate: "", price: "" });
  useEffect(() => { if (s.data) setF(s.data); }, [s.data]);

  async function save() {
    try { await send("/admin/api/settings", "PUT", f); setMsg("اتحفظ ✓"); } catch (e: any) { setMsg(e.message); }
  }
  return (
    <div className="max-w-xl space-y-6">
      <Title>الإعدادات</Title>
      {f && (
        <div className="space-y-3">
          {FIELDS.map(([k, label, type]) => <Field key={k} label={label}><input type={type} value={f[k]} onChange={(e) => setF({ ...f, [k]: Number(e.target.value) })} className={inp} /></Field>)}
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.reject_below_cost} onChange={(e) => setF({ ...f, reject_below_cost: e.target.checked })} /> ارفض العرض لو هيوصل تحت التكلفة (بدل ما يتقص)</label>
          <Btn onClick={save}>حفظ</Btn> <span className="text-sm">{msg}</span>
        </div>)}
      <div>
        <h2 className="mb-2 font-bold">الشحن حسب المحافظة</h2>
        <Err msg={rates.error} />
        {rates.data?.map((r) => (
          <div key={r.id} className="flex items-center gap-2 border-t py-1 text-sm">
            <span className="flex-1">{r.governorate}</span>
            <input defaultValue={r.price} className={inp + " w-24"} onBlur={(e) => send(`/admin/api/shipping-rates/${r.id}/`, "PATCH", { price: e.target.value }).then(rates.reload)} />
            <button className="text-red-600" onClick={() => send(`/admin/api/shipping-rates/${r.id}/`, "DELETE").then(rates.reload)}>حذف</button>
          </div>))}
        <div className="mt-2 flex gap-2">
          <input placeholder="محافظة" value={nr.governorate} onChange={(e) => setNr({ ...nr, governorate: e.target.value })} className={inp} />
          <input placeholder="السعر" value={nr.price} onChange={(e) => setNr({ ...nr, price: e.target.value })} className={inp + " w-24"} />
          <Btn onClick={() => send("/admin/api/shipping-rates/", "POST", nr).then(() => { setNr({ governorate: "", price: "" }); rates.reload(); })}>إضافة</Btn>
        </div>
      </div>
    </div>
  );
}
