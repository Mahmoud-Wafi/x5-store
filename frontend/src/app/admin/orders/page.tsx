"use client";
import { useState } from "react";
import { Badge, Btn, Err, STATUS_AR, Title, inp } from "@/components/admin/ui";
import { send, useAdminData } from "@/hooks/useAdmin";
import { egp } from "@/lib/format";

const NEXT: Record<string, string[]> = {
  pending: ["paid", "cancelled"], paid: ["ready", "cancelled"], ready: ["shipped", "cancelled"],
  shipped: ["delivered", "returned", "cancelled"], delivered: [], cancelled: [], returned: [],
};

export default function Orders() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const list = useAdminData<any[]>(`/admin/api/orders?status=${status}&q=${encodeURIComponent(q)}`);
  const [open, setOpen] = useState<number | null>(null);
  const det = useAdminData<any>(open ? `/admin/api/orders/${open}` : null);
  const [err, setErr] = useState("");

  async function move(id: number, to: string) {
    setErr("");
    try { await send(`/admin/api/orders/${id}/status`, "POST", { to }); list.reload(); det.reload(); }
    catch (e: any) { setErr(e.message); }
  }
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <Title>الطلبات</Title>
        <div className="mb-3 flex gap-2">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={inp + " w-40"}>
            <option value="">كل الحالات</option>
            {Object.entries(STATUS_AR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input placeholder="بحث بالموبايل" value={q} onChange={(e) => setQ(e.target.value)} className={inp} dir="ltr" />
        </div>
        <table className="w-full text-sm">
          <thead><tr className="text-right text-gray-500"><th>#</th><th>الحالة</th><th>الإجمالي</th><th>الموبايل</th></tr></thead>
          <tbody>{list.data?.map((o) => (
            <tr key={o.id} onClick={() => setOpen(o.id)} className={`cursor-pointer border-t hover:bg-gray-50 ${open === o.id ? "bg-brand-yellow/20" : ""}`}>
              <td className="py-2">{o.number}</td><td><Badge>{STATUS_AR[o.status]}</Badge></td><td>{egp(o.total)}</td><td dir="ltr">{o.phone}</td>
            </tr>))}</tbody>
        </table>
        <Err msg={list.error} />
      </div>
      <div>
        {det.data && (
          <div className="space-y-3 rounded border p-4 text-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">أوردر #{det.data.number}</h2><Badge>{STATUS_AR[det.data.status]}</Badge>
            </div>
            <p dir="ltr" className="text-right">{det.data.phone}</p>
            <p>{det.data.address.governorate} - {det.data.address.city} - {det.data.address.street}</p>
            <table className="w-full"><tbody>{det.data.items.map((i: any, n: number) => (
              <tr key={n} className="border-t"><td>{i.name} ({i.variant}){i.is_gift && " 🎁"}</td><td>×{i.qty}</td>
                <td>{i.is_gift ? "ببلاش" : egp(i.unit_price)}{i.promotion && <span className="mr-1 text-xs text-gray-500">({i.promotion})</span>}</td></tr>))}</tbody></table>
            <div>المجموع {egp(det.data.subtotal)} · الخصم {egp(det.data.discount_total)} · الشحن {egp(det.data.shipping)}</div>
            <div className="font-bold">الإجمالي {egp(det.data.total)} · العربون {egp(det.data.deposit_amount)} · عند الاستلام {egp(det.data.amount_due_on_delivery)}</div>
            {det.data.tracking_no && <div>تتبع: {det.data.tracking_no}</div>}
            <div className="flex flex-wrap gap-2">
              {NEXT[det.data.status].map((to: string) => (
                <Btn key={to} kind={to === "cancelled" ? "danger" : "primary"} onClick={() => move(det.data.id, to)}>→ {STATUS_AR[to]}</Btn>))}
            </div>
            <Err msg={err} />
            <ol className="space-y-1 border-t pt-2 text-xs text-gray-600">{det.data.events.map((e: any, n: number) => (
              <li key={n}>{new Date(e.at).toLocaleString("ar-EG")} — {STATUS_AR[e.to]} ({e.actor}){e.note && ` · ${e.note}`}</li>))}</ol>
          </div>
        )}
      </div>
    </div>
  );
}
