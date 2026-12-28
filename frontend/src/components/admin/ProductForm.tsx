"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { send, useAdminData } from "@/hooks/useAdmin";
import { Picture } from "@/components/ui/Picture";
import { useToast } from "@/components/ui";
import { Btn, Err, Field, fromLocalInput, inp, toLocalInput } from "./ui";

type Row = { color: number; size: number; stock_qty: number; cost_price: string };

export function ProductForm({ id }: { id?: string }) {
  const router = useRouter();
  const colls = useAdminData<any[]>("/admin/api/collections/");
  const colors = useAdminData<any[]>("/admin/api/colors/");
  const sizes = useAdminData<any[]>("/admin/api/sizes/");
  const prod = useAdminData<any>(id ? `/admin/api/products/${id}/` : null);
  const [f, setF] = useState<any>({ name_ar: "", description: "", collection: "", category: "", gender: "unisex",
    base_price: "", sale_price: "", sale_start: "", sale_end: "", is_active: true });
  const [rows, setRows] = useState<Row[]>([]);
  const [err, setErr] = useState("");
  const toast = useToast();
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!prod.data) return;
    const p = prod.data;
    setF({ ...p, sale_price: p.sale_price ?? "", sale_start: toLocalInput(p.sale_start), sale_end: toLocalInput(p.sale_end) });
  }, [prod.data]);

  async function save() {
    setErr("");
    const body: any = { ...f, collection: Number(f.collection), sale_price: f.sale_price || null,
      sale_start: fromLocalInput(f.sale_start), sale_end: fromLocalInput(f.sale_end) };
    delete body.variants; delete body.images; delete body.created_at;
    if (rows.length) body.variants_input = rows.map((r) => ({ ...r, color: Number(r.color), size: Number(r.size) }));
    try {
      const saved: any = id ? await send(`/admin/api/products/${id}/`, "PATCH", body) : await send("/admin/api/products/", "POST", body);
      if (!id) { toast.success("اتضاف المنتج"); router.replace(`/admin/products/${saved.id}`); } else { setMsg("اتحفظ ✓"); toast.success("اتحفظ المنتج"); setRows([]); prod.reload(); }
    } catch (e: any) { setErr(e.message); toast.error(e.message); }
  }
  async function upload(files: FileList | null) {
    if (!files || !id) return;
    const fd = new FormData();
    Array.from(files).forEach((x) => fd.append("images", x));
    try { await api(`/admin/api/products/${id}/images/`, { method: "POST", body: fd }); prod.reload(); toast.success("اترفعت الصور"); } catch (e: any) { setErr(e.message); toast.error(e.message); }
  }
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  return (
    <div className="max-w-3xl space-y-4">
      <Err msg={err} />
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="الاسم"><input className={inp} value={f.name_ar} onChange={set("name_ar")} /></Field>
        <Field label="الكوليكشن">
          <select className={inp} value={f.collection} onChange={set("collection")}><option value="">—</option>
            {colls.data?.map((c) => <option key={c.id} value={c.id}>{c.name_ar}</option>)}</select></Field>
        <Field label="السعر الأصلي"><input className={inp} type="number" value={f.base_price} onChange={set("base_price")} /></Field>
        <Field label="النوع"><select className={inp} value={f.gender} onChange={set("gender")}><option value="men">رجالي</option><option value="kids">أطفال</option><option value="unisex">يونيسكس</option></select></Field>
        <Field label="سعر مخفض ظاهر (اختياري)"><input className={inp} type="number" value={f.sale_price} onChange={set("sale_price")} /></Field>
        <div className="grid gap-2 sm:grid-cols-2">
          <Field label="من"><input className={inp} type="datetime-local" value={f.sale_start} onChange={set("sale_start")} /></Field>
          <Field label="إلى"><input className={inp} type="datetime-local" value={f.sale_end} onChange={set("sale_end")} /></Field>
        </div>
      </div>
      <Field label="الوصف"><textarea className={inp} rows={3} value={f.description} onChange={set("description")} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_active} onChange={set("is_active")} /> ظاهر في المتجر</label>

      <div className="rounded-xs border border-line p-3">
        <h2 className="mb-2 font-bold">المقاسات والألوان (Variants)</h2>
        {prod.data?.variants?.length > 0 && (
          <ul className="mb-3 divide-y divide-line text-sm">{prod.data.variants.map((v: any) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2"><span>{v.color_name} / {v.size_label}</span><span dir="ltr" className="text-ink-muted">{v.sku}</span><span>مخزون {v.stock_qty} · متاح {v.available}</span></li>))}</ul>)}
        <p className="mb-2 text-xs text-ink-muted">{id ? "الكمية الابتدائية للـvariant الجديد بس. أي تعديل بعد كده من صفحة المخزون." : "الكمية الابتدائية لكل variant."}</p>
        {rows.map((r, i) => (
          <div key={i} className="mb-3 grid grid-cols-2 gap-2 rounded-xs border border-line p-2 sm:grid-cols-5 sm:border-0 sm:p-0">
            <select className={inp} value={r.color} onChange={(e) => setRows(rows.map((x, k) => k === i ? { ...x, color: Number(e.target.value) } : x))}><option value={0}>لون</option>{colors.data?.map((c) => <option key={c.id} value={c.id}>{c.name_ar}</option>)}</select>
            <select className={inp} value={r.size} onChange={(e) => setRows(rows.map((x, k) => k === i ? { ...x, size: Number(e.target.value) } : x))}><option value={0}>مقاس</option>{sizes.data?.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
            <input className={inp} type="number" placeholder="كمية" value={r.stock_qty} onChange={(e) => setRows(rows.map((x, k) => k === i ? { ...x, stock_qty: Number(e.target.value) } : x))} />
            <input className={inp} type="number" placeholder="التكلفة" value={r.cost_price} onChange={(e) => setRows(rows.map((x, k) => k === i ? { ...x, cost_price: e.target.value } : x))} />
            <Btn kind="danger" className="col-span-2 sm:col-span-1" onClick={() => setRows(rows.filter((_, k) => k !== i))}>حذف</Btn>
          </div>))}
        <Btn kind="ghost" onClick={() => setRows([...rows, { color: 0, size: 0, stock_qty: 0, cost_price: "0" }])}>+ variant</Btn>
      </div>

      {id && (
        <div className="rounded-xs border border-line p-3">
          <h2 className="mb-2 font-bold">الصور (بتتحوّل webp تلقائي)</h2>
          <div className="mb-2 flex flex-wrap gap-2">{prod.data?.images?.map((im: any) => (
            <div key={im.id} className="relative">
              <Picture image={im} sizes="80px" className="h-24 w-20 rounded object-cover" />
              <button className="absolute left-0 top-0 bg-red-600 px-1 text-white" onClick={() => send(`/admin/api/images/${im.id}/`, "DELETE").then(prod.reload)}>✕</button>
            </div>))}</div>
          <input type="file" accept="image/*" multiple className="block w-full max-w-full text-sm file:me-3 file:rounded-xs file:border-0 file:bg-neutral-100 file:px-3 file:py-2" onChange={(e) => upload(e.target.files)} />
        </div>)}
      <div className="flex items-center gap-3"><Btn onClick={save}>حفظ</Btn><span className="text-sm">{msg}</span></div>
    </div>
  );
}
