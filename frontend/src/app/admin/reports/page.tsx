"use client";
import { useState } from "react";
import { Err, STATUS_AR, Title, inp } from "@/components/admin/ui";
import { useAdminData } from "@/hooks/useAdmin";
import { egp } from "@/lib/format";

export default function Reports() {
  const [days, setDays] = useState(30);
  const r = useAdminData<any>(`/admin/api/reports/summary?days=${days}`);
  const d = r.data;
  const max = Math.max(1, ...(d?.daily.map((x: any) => Number(x.revenue)) ?? [1]));
  return (
    <div className="space-y-6">
      <Title right={<select value={days} onChange={(e) => setDays(Number(e.target.value))} className={inp + " w-32"}>{[7, 30, 90].map((n) => <option key={n} value={n}>آخر {n} يوم</option>)}</select>}>التقارير</Title>
      <Err msg={r.error} />
      {d && (<>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[["الأوردرات", d.orders], ["المبيعات", egp(d.revenue)], ["الخصومات", egp(d.discounts)], ["مدفوعات معلّقة", d.pending_payments], ["مخزون منخفض", d.low_stock]].map(([t, v]) => (
            <div key={String(t)} className="rounded-xs border border-line bg-surface p-4"><div className="text-xs text-ink-muted">{t}</div><div className="mt-1 text-2xl font-bold">{v}</div></div>))}
        </div>
        <div>
          <h2 className="mb-2 font-bold">المبيعات اليومية</h2>
          <div className="flex h-40 items-end gap-1">{d.daily.map((x: any) => (
            <div key={x.day} title={`${x.day}: ${egp(x.revenue)} (${x.orders})`} className="min-w-0 flex-1 bg-navy-900" style={{ height: `${(Number(x.revenue) / max) * 100}%` }} />))}</div>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <div><h2 className="mb-2 font-bold">حسب الحالة</h2>{Object.entries(d.by_status).map(([k, v]: any) => <div key={k} className="flex justify-between border-t py-1 text-sm"><span>{STATUS_AR[k]}</span><b>{v}</b></div>)}</div>
          <div><h2 className="mb-2 font-bold">الأكثر مبيعًا</h2>{d.top_products.map((p: any) => <div key={p.name} className="flex justify-between border-t py-1 text-sm"><span>{p.name}</span><b>{p.qty}</b></div>)}</div>
          <div><h2 className="mb-2 font-bold">أداء العروض</h2>{d.promotions.map((p: any) => <div key={p.name} className="flex justify-between border-t py-1 text-sm"><span>{p.name} ({p.uses})</span><b>-{egp(p.discount)}</b></div>)}{!d.promotions.length && <p className="text-sm text-ink-muted">مفيش استخدام لسه</p>}</div>
        </div>
      </>)}
    </div>
  );
}
