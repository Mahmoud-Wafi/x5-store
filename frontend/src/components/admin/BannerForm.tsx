"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { send, useAdminData } from "@/hooks/useAdmin";
import { useToast } from "@/components/ui";
import { Btn, Err, Field, fromLocalInput, inp, toLocalInput } from "./ui";

const SOURCES = [["new", "وصل حديثًا (أوتوماتيك)"], ["sale", "عليه خصم (أوتوماتيك)"], ["best", "الأكثر مبيعًا (أوتوماتيك)"], ["collection", "كوليكشن (أوتوماتيك)"], ["manual", "منتجات بإيدي"]];

export function BannerForm({ id }: { id?: string }) {
  const router = useRouter();
  const colls = useAdminData<any[]>("/admin/api/collections/");
  const prods = useAdminData<any>("/admin/api/products/?page_size=200");
  const ex = useAdminData<any>(id ? `/admin/api/banners/${id}/` : null);
  const [f, setF] = useState<any>({ title: "", subtitle: "", cta_text: "تسوق الآن", cta_link: "/", image: "", source: "new", collection: "",
    products: [], max_products: 6, sort: 0, is_active: true, start_at: "", end_at: "", autoplay_seconds: 5 });
  const [err, setErr] = useState("");
  const toast = useToast();
  useEffect(() => { if (ex.data) setF({ ...ex.data, collection: ex.data.collection ?? "", start_at: toLocalInput(ex.data.start_at), end_at: toLocalInput(ex.data.end_at) }); }, [ex.data]);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function save() {
    const body = { ...f, collection: f.collection || null, start_at: fromLocalInput(f.start_at), end_at: fromLocalInput(f.end_at) };
    try {
      if (id) await send(`/admin/api/banners/${id}/`, "PATCH", body); else await send("/admin/api/banners/", "POST", body);
      toast.success("اتحفظ البانر");
      router.push("/admin/banners");
    } catch (e: any) { setErr(e.message); toast.error(e.message); }
  }
  async function uploadBg(file?: File) {
    if (!file) return;
    const fd = new FormData(); fd.append("image", file);
    try { const r: any = await api("/admin/api/banners/upload/", { method: "POST", body: fd }); setF({ ...f, image: r.url }); toast.success("اترفعت الصورة"); } catch (e: any) { setErr(e.message); toast.error(e.message); }
  }
  return (
    <div className="max-w-2xl space-y-3">
      <Err msg={err} />
      <Field label="العنوان"><input className={inp} value={f.title} onChange={set("title")} /></Field>
      <Field label="سطر تحته"><input className={inp} value={f.subtitle} onChange={set("subtitle")} /></Field>
      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="نص الزرار"><input className={inp} value={f.cta_text} onChange={set("cta_text")} /></Field>
        <Field label="لينك الزرار"><input className={inp} value={f.cta_link} onChange={set("cta_link")} dir="ltr" /></Field>
      </div>
      <Field label="مصدر المنتجات"><select className={inp} value={f.source} onChange={set("source")}>{SOURCES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      {f.source === "collection" && <Field label="الكوليكشن"><select className={inp} value={f.collection} onChange={set("collection")}><option value="">—</option>{colls.data?.map((c) => <option key={c.id} value={c.id}>{c.name_ar}</option>)}</select></Field>}
      {f.source === "manual" && <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">{prods.data?.results.map((p: any) => (
        <label key={p.id} className="flex items-center gap-1 rounded border px-2 py-1 text-sm"><input type="checkbox" checked={f.products.includes(p.id)} onChange={() => setF({ ...f, products: f.products.includes(p.id) ? f.products.filter((x: number) => x !== p.id) : [...f.products, p.id] })} />{p.name_ar}</label>))}</div>}
      <div className="grid gap-2 sm:grid-cols-3">
        <Field label="أقصى عدد منتجات"><input className={inp} type="number" value={f.max_products} onChange={set("max_products")} /></Field>
        <Field label="ثواني التبديل"><input className={inp} type="number" min={2} value={f.autoplay_seconds} onChange={set("autoplay_seconds")} /></Field>
        <Field label="الترتيب"><input className={inp} type="number" value={f.sort} onChange={set("sort")} /></Field>
        <Field label="يبدأ"><input className={inp} type="datetime-local" value={f.start_at} onChange={set("start_at")} /></Field>
        <Field label="ينتهي"><input className={inp} type="datetime-local" value={f.end_at} onChange={set("end_at")} /></Field>
      </div>
      <Field label="خلفية (اختياري)">
        <div className="space-y-2">
          {f.image && (
            <div className="relative overflow-hidden rounded-xs border border-line bg-surface-sunken">
              {/* معاينة الخلفية: الرابط جاي مطلق من السيرفر */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.image} alt="معاينة الخلفية" className="aspect-[16/6] w-full object-cover" />
              <Btn kind="danger" className="absolute end-2 top-2 !min-h-8 !px-3" onClick={() => setF({ ...f, image: "" })}>إزالة</Btn>
            </div>
          )}
          <input type="file" accept="image/*" className="block w-full max-w-full text-sm file:me-3 file:rounded-xs file:border-0 file:bg-neutral-100 file:px-3 file:py-2" onChange={(e) => uploadBg(e.target.files?.[0])} />
        </div>
      </Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_active} onChange={set("is_active")} /> شغّال</label>
      <p className="text-xs text-ink-muted">السلايد الأوتوماتيك بيختفي لوحده لو مفيش منتجات متاحة فيه، والمنتج اللي مخزونه خلص مبيظهرش.</p>
      <Btn onClick={save}>حفظ</Btn>
    </div>
  );
}
