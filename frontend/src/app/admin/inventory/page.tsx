"use client";
import { useState } from "react";
import { Badge, Btn, Err, Title, inp } from "@/components/admin/ui";
import { send, useAdminData } from "@/hooks/useAdmin";

export default function Inventory() {
  const [q, setQ] = useState("");
  const [low, setLow] = useState(false);
  const list = useAdminData<any[]>(`/admin/api/inventory?q=${encodeURIComponent(q)}${low ? "&low=1" : ""}`);
  const [err, setErr] = useState("");
  const [hist, setHist] = useState<number | null>(null);
  const moves = useAdminData<any[]>(hist ? `/admin/api/variants/${hist}/movements` : null);

  async function adjust(v: any) {
    const raw = prompt(`تعديل مخزون ${v.product_name} ${v.color_name}/${v.size_label}\nاكتب + أو - (مثلاً 5 أو -2)`);
    if (!raw) return;
    const note = prompt("ملاحظة (اختياري)") ?? "";
    try { await send(`/admin/api/variants/${v.id}/stock`, "POST", { delta: Number(raw), note }); list.reload(); setErr(""); }
    catch (e: any) { setErr(e.message); }
  }
  return (
    <div>
      <Title>المخزون</Title>
      <div className="mb-3 flex items-center gap-3">
        <input placeholder="بحث بالاسم أو SKU" value={q} onChange={(e) => setQ(e.target.value)} className={inp + " max-w-xs"} />
        <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={low} onChange={(e) => setLow(e.target.checked)} /> منخفض بس</label>
      </div>
      <Err msg={err || list.error} />
      <table className="w-full text-sm">
        <thead><tr className="text-right text-gray-500"><th>المنتج</th><th>لون/مقاس</th><th>SKU</th><th>المخزون</th><th>محجوز</th><th>المتاح</th><th /></tr></thead>
        <tbody>{list.data?.map((v) => (
          <tr key={v.id} className="border-t">
            <td className="py-2">{v.product_name}</td><td>{v.color_name} / {v.size_label}</td><td dir="ltr">{v.sku}</td>
            <td>{v.stock_qty}</td><td>{v.reserved_qty}</td>
            <td>{v.available <= v.low_stock_threshold ? <Badge tone={v.available <= 0 ? "red" : "yellow"}>{v.available}</Badge> : v.available}</td>
            <td className="space-x-2 space-x-reverse"><Btn kind="ghost" onClick={() => adjust(v)}>تعديل</Btn><Btn kind="ghost" onClick={() => setHist(v.id)}>سجل</Btn></td>
          </tr>))}</tbody>
      </table>
      {hist && moves.data && (
        <div className="fixed inset-y-0 left-0 w-80 overflow-y-auto bg-white p-4 shadow-xl">
          <div className="mb-2 flex justify-between"><b>سجل الحركة</b><button onClick={() => setHist(null)}>✕</button></div>
          {moves.data.map((m, i) => (
            <div key={i} className="border-t py-1 text-xs"><b dir="ltr">{m.delta > 0 ? "+" : ""}{m.delta}</b> · {m.reason}{m.note && ` · ${m.note}`}<div className="text-gray-500">{m.by} — {new Date(m.at).toLocaleString("ar-EG")}</div></div>))}
        </div>
      )}
    </div>
  );
}
