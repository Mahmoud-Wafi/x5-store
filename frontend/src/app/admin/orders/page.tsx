"use client";
import { useState } from "react";
import { Badge, Btn, Err, ResponsiveTable, STATUS_AR, Title, inp, useDialogs } from "@/components/admin/ui";
import { Sheet, useToast } from "@/components/ui";
import { send, useAdminData } from "@/hooks/useAdmin";
import { egp } from "@/lib/format";

const NEXT: Record<string, string[]> = {
  pending: ["paid", "cancelled"], paid: ["ready", "cancelled"], ready: ["shipped", "cancelled"],
  shipped: ["delivered", "returned", "cancelled"], delivered: [], cancelled: [], returned: [],
};

function Detail({ d, onMove, err }: { d: any; onMove: (to: string) => void; err: string }) {
  const a = d.address || {};
  return (
    <div className="space-y-3 text-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">أوردر #{d.number}</h2><Badge>{STATUS_AR[d.status]}</Badge>
      </div>
      <div className="rounded-xs bg-surface-sunken p-3">
        <div className="mb-1 text-xs text-ink-muted">صاحب الحساب</div>
        <p dir="ltr" className="text-start">{d.phone}</p>
        {(a.recipient_name || a.recipient_phone) && (
          <>
            <div className="mb-1 mt-3 text-xs text-ink-muted">المستلم</div>
            <p>{a.recipient_name || "—"} {a.recipient_phone && <span dir="ltr" className="ms-2 inline-block">{a.recipient_phone}</span>}</p>
          </>
        )}
        <div className="mb-1 mt-3 text-xs text-ink-muted">العنوان</div>
        <p>{[a.governorate, a.city, a.area, a.street, a.building && `عمارة ${a.building}`, a.landmark && `بجوار ${a.landmark}`].filter(Boolean).join(" - ")}</p>
        {a.notes && <p className="mt-1 text-ink-muted">ملاحظات: {a.notes}</p>}
      </div>
      <table className="w-full"><tbody>{d.items.map((i: any, n: number) => (
        <tr key={n} className="border-t border-line"><td className="py-1.5">{i.name} ({i.variant}){i.is_gift && " 🎁"}</td><td>×{i.qty}</td>
          <td className="text-end">{i.is_gift ? "ببلاش" : egp(i.unit_price)}{i.promotion && <span className="me-1 text-xs text-ink-muted"> ({i.promotion})</span>}</td></tr>))}</tbody></table>
      <div>المجموع {egp(d.subtotal)} · الخصم {egp(d.discount_total)} · الشحن {egp(d.shipping)}</div>
      <div className="font-bold">الإجمالي {egp(d.total)} · العربون {egp(d.deposit_amount)} · عند الاستلام {egp(d.amount_due_on_delivery)}</div>
      {d.tracking_no && <div>تتبع: {d.tracking_no}</div>}
      <div className="flex flex-wrap gap-2">
        {NEXT[d.status].map((to) => <Btn key={to} kind={to === "cancelled" ? "danger" : "primary"} onClick={() => onMove(to)}>← {STATUS_AR[to]}</Btn>)}
      </div>
      <Err msg={err} />
      <ol className="space-y-1 border-t border-line pt-2 text-xs text-ink-muted">{d.events.map((e: any, n: number) => (
        <li key={n}>{new Date(e.at).toLocaleString("ar-EG")} — {STATUS_AR[e.to]} ({e.actor}){e.note && ` · ${e.note}`}</li>))}</ol>
    </div>
  );
}

export default function Orders() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const list = useAdminData<any[]>(`/admin/api/orders?status=${status}&q=${encodeURIComponent(q)}`);
  const [open, setOpen] = useState<number | null>(null);
  const det = useAdminData<any>(open ? `/admin/api/orders/${open}` : null);
  const [err, setErr] = useState("");
  const toast = useToast();
  const { confirm } = useDialogs();

  async function move(id: number, to: string) {
    if (to === "cancelled" && !(await confirm({ title: "إلغاء الأوردر؟", message: "المخزون المحجوز هيرجع، والعميل هيتبلّغ.", confirmLabel: "إلغاء الأوردر", danger: true }))) return;
    setErr("");
    try { await send(`/admin/api/orders/${id}/status`, "POST", { to }); toast.success(`الحالة بقت: ${STATUS_AR[to]}`); list.reload(); det.reload(); }
    catch (e: any) { setErr(e.message); toast.error(e.message); }
  }
  return (
    <div>
      <Title>الطلبات</Title>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select aria-label="الحالة" value={status} onChange={(e) => setStatus(e.target.value)} className={inp + " w-full sm:w-44"}>
          <option value="">كل الحالات</option>
          {Object.entries(STATUS_AR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input aria-label="بحث" placeholder="بحث بالموبايل" value={q} onChange={(e) => setQ(e.target.value)} className={inp + " w-full sm:w-64"} dir="ltr" />
      </div>
      <Err msg={list.error} />
      <div className={"grid gap-6 " + (open ? "lg:grid-cols-[1fr_26rem]" : "")}>
        <ResponsiveTable rows={list.data} rowKey={(o) => o.id} selectedKey={open} onRowClick={(o) => setOpen(o.id)} empty="مفيش أوردرات"
          columns={[
            { key: "number", label: "#" }, { key: "status", label: "الحالة", render: (o) => <Badge>{STATUS_AR[o.status]}</Badge> },
            { key: "total", label: "الإجمالي", render: (o) => egp(o.total) }, { key: "phone", label: "الموبايل", render: (o) => <span dir="ltr">{o.phone}</span> },
          ]} />
        {/* ديسكتوب: التفاصيل جنب الجدول. موبايل: Sheet */}
        <div className="hidden lg:block">{det.data && <div className="rounded-xs border border-line p-4"><Detail d={det.data} onMove={(to) => move(det.data.id, to)} err={err} /></div>}</div>
      </div>
      <div className="lg:hidden">
        <Sheet open={!!open && !!det.data} onClose={() => setOpen(null)} title={`أوردر #${det.data?.number ?? ""}`}>
          {det.data && <Detail d={det.data} onMove={(to) => move(det.data.id, to)} err={err} />}
        </Sheet>
      </div>
    </div>
  );
}
