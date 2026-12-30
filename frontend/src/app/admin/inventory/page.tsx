"use client";
import { useState } from "react";
import { Badge, Btn, Err, ResponsiveTable, Title, inp, useDialogs } from "@/components/admin/ui";
import { PaginationBar, Sheet, useToast } from "@/components/ui";
import { send, useAdminData } from "@/hooks/useAdmin";

const PAGE_SIZE = 30;

export default function Inventory() {
  const [q, setQ] = useState("");
  const [low, setLow] = useState(false);
  const [page, setPage] = useState(1);
  const list = useAdminData<{ count: number; results: any[] }>(
    `/admin/api/inventory?q=${encodeURIComponent(q)}${low ? "&low=1" : ""}&page=${page}&page_size=${PAGE_SIZE}`,
  );
  const [hist, setHist] = useState<any | null>(null);
  const moves = useAdminData<any[]>(hist ? `/admin/api/variants/${hist.id}/movements` : null);
  const toast = useToast();
  const { prompt } = useDialogs();

  async function adjust(v: any) {
    const raw = await prompt({ title: `تعديل مخزون ${v.product_name}`, label: `${v.color_name} / ${v.size_label}: اكتب + أو − (مثلاً 5 أو -2)`, inputMode: "numeric", required: true, hint: `المخزون الحالي ${v.stock_qty}` });
    if (raw == null) return;
    const delta = Number(raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))));
    if (!Number.isInteger(delta) || delta === 0) { toast.error("اكتب رقم صحيح غير الصفر"); return; }
    const note = (await prompt({ title: "ملاحظة", label: "سبب التعديل (اختياري)", confirmLabel: "تخطّي / حفظ" })) ?? "";
    try { await send(`/admin/api/variants/${v.id}/stock`, "POST", { delta, note }); toast.success("اتعدّل المخزون"); list.reload(); }
    catch (e: any) { toast.error(e.message); }
  }
  return (
    <div>
      <Title>المخزون</Title>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input aria-label="بحث" placeholder="بحث بالاسم أو SKU" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className={inp + " max-w-xs"} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={low} onChange={(e) => { setLow(e.target.checked); setPage(1); }} /> منخفض بس</label>
      </div>
      <Err msg={list.error} />
      <ResponsiveTable rows={list.data?.results} rowKey={(v) => v.id}
        columns={[
          { key: "product_name", label: "المنتج" }, { key: "v", label: "لون/مقاس", render: (v) => `${v.color_name} / ${v.size_label}` },
          { key: "sku", label: "SKU", render: (v) => <span dir="ltr">{v.sku}</span> }, { key: "stock_qty", label: "المخزون" }, { key: "reserved_qty", label: "محجوز" },
          { key: "available", label: "المتاح", render: (v) => v.available <= v.low_stock_threshold ? <Badge tone={v.available <= 0 ? "red" : "yellow"}>{v.available}</Badge> : v.available },
        ]}
        actions={(v) => <><Btn kind="ghost" onClick={() => adjust(v)}>تعديل</Btn> <Btn kind="ghost" onClick={() => setHist(v)}>سجل</Btn></>} />
      <PaginationBar
        page={page}
        total={list.data?.count}
        pageSize={PAGE_SIZE}
        onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
      />
      <Sheet open={!!hist} onClose={() => setHist(null)} title={`سجل الحركة${hist ? ` — ${hist.product_name}` : ""}`}>
        {moves.data?.map((m, i) => (
          <div key={i} className="border-t border-line py-2 text-sm"><b dir="ltr">{m.delta > 0 ? "+" : ""}{m.delta}</b> · {m.reason}{m.note && ` · ${m.note}`}<div className="text-xs text-ink-muted">{m.by} — {new Date(m.at).toLocaleString("ar-EG")}</div></div>))}
        {moves.data?.length === 0 && <p className="text-ink-muted">مفيش حركات.</p>}
      </Sheet>
    </div>
  );
}
