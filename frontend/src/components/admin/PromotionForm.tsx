"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { send, useAdminData } from "@/hooks/useAdmin";
import { egp } from "@/lib/format";
import { Btn, Err, Field, fromLocalInput, inp, toLocalInput } from "./ui";

const TYPES = [["percentage", "نسبة %"], ["fixed_amount", "مبلغ ثابت"], ["bundle", "باندل (7 بسعر 2)"], ["buy_x_get_y", "اشتري X وخد Y"]];
const SCOPES = [["store", "كل المتجر"], ["collection", "كوليكشن"], ["product", "منتجات"]];
const blank = { name: "", slug: "", type: "percentage", value: "", scope: "store", scope_ids: [] as number[], min_subtotal: "",
  coupon_code: "", start_at: "", end_at: "", max_discount_amount: "", max_uses: "", max_uses_per_customer: "", priority: 0,
  stackable: false, buy_qty: "", get_qty: "", bundle_qty: "", bundle_pay: "", max_bundles_per_order: 5, is_active: true };

const clean = (f: any) => {
  const o: any = { ...f, start_at: fromLocalInput(f.start_at), end_at: fromLocalInput(f.end_at) };
  for (const k of ["value", "min_subtotal", "coupon_code", "max_discount_amount", "max_uses", "max_uses_per_customer", "buy_qty", "get_qty", "bundle_qty", "bundle_pay"])
    if (o[k] === "") o[k] = k === "value" ? 0 : null;
  return o;
};

const makePromoSlug = (name: string) => {
  const suffix = Date.now().toString(36);
  const maxBase = Math.max(0, 50 - suffix.length - 1);
  const base = (name || "")
    .trim()
    .replace(new RegExp("[^\\p{L}\\p{N}\\s_-]+", "gu"), "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxBase)
    .replace(/-+$/, "");
  return `${base || "promo"}-${suffix}`;
};

export function PromotionForm({ id }: { id?: string }) {
  const router = useRouter();
  const colls = useAdminData<any[]>("/admin/api/collections/");
  const prods = useAdminData<any>("/admin/api/products/?page_size=200");
  const existing = useAdminData<any>(id ? `/admin/api/promotions/${id}/` : null);
  const [f, setF] = useState<any>(blank);
  const [err, setErr] = useState("");
  const [prev, setPrev] = useState<any>(null);

  useEffect(() => {
    if (existing.data) { const e = existing.data; setF({ ...blank, ...Object.fromEntries(Object.entries(e).map(([k, v]) => [k, v ?? ""])), start_at: toLocalInput(e.start_at), end_at: toLocalInput(e.end_at) }); }
  }, [existing.data]);

  // معاينة حيّة: نفس دالة الحساب بتاعة السيرفر (debounced)
  useEffect(() => {
    if (!f.start_at || !f.end_at) return;
    const t = setTimeout(() => send("/admin/api/promotions/preview/", "POST", clean(f)).then(setPrev).catch(() => setPrev(null)), 400);
    return () => clearTimeout(t);
  }, [f]);

  async function save() {
    setErr("");
    const body = clean(f);
    if (!body.slug) body.slug = makePromoSlug(f.name);
    try {
      if (id) await send(`/admin/api/promotions/${id}/`, "PATCH", body); else await send("/admin/api/promotions/", "POST", body);
      router.push("/admin/promotions");
    } catch (e: any) { setErr(e.message); }
  }
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const ids: number[] = f.scope_ids || [];
  const toggle = (n: number) => setF({ ...f, scope_ids: ids.includes(n) ? ids.filter((x) => x !== n) : [...ids, n] });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-3">
        <Err msg={err} />
        <Field label="اسم العرض"><input className={inp} value={f.name} onChange={set("name")} placeholder="خصم الشتاء 70%" /></Field>
        <Field label="النوع"><select className={inp} value={f.type} onChange={set("type")}>{TYPES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        {(f.type === "percentage" || f.type === "fixed_amount") && <Field label={f.type === "percentage" ? "النسبة %" : "المبلغ (ج.م)"}><input className={inp} type="number" value={f.value} onChange={set("value")} /></Field>}
        {f.type === "bundle" && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Field label="العميل بياخد كام قطعة"><input className={inp} type="number" value={f.bundle_qty} onChange={set("bundle_qty")} /></Field>
            <Field label="بيدفع تمن كام"><input className={inp} type="number" value={f.bundle_pay} onChange={set("bundle_pay")} /></Field>
            {f.bundle_qty && f.bundle_pay && <p className="text-sm text-ink-muted sm:col-span-2">{f.bundle_qty} قطع بسعر {f.bundle_pay} (بيدفع أعلى {f.bundle_pay} والباقي ببلاش)</p>}
          </div>)}
        {f.type === "buy_x_get_y" && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Field label="اشتري (X)"><input className={inp} type="number" value={f.buy_qty} onChange={set("buy_qty")} /></Field>
            <Field label="وخد (Y) ببلاش"><input className={inp} type="number" value={f.get_qty} onChange={set("get_qty")} /></Field>
          </div>)}
        <Field label="النطاق"><select className={inp} value={f.scope} onChange={(e) => setF({ ...f, scope: e.target.value, scope_ids: [] })}>{SCOPES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        {f.scope === "collection" && <div className="flex flex-wrap gap-2">{colls.data?.map((c) => <label key={c.id} className="flex items-center gap-1 rounded border px-2 py-1 text-sm"><input type="checkbox" checked={ids.includes(c.id)} onChange={() => toggle(c.id)} />{c.name_ar}</label>)}</div>}
        {f.scope === "product" && <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto">{prods.data?.results.map((p: any) => <label key={p.id} className="flex items-center gap-1 rounded border px-2 py-1 text-sm"><input type="checkbox" checked={ids.includes(p.id)} onChange={() => toggle(p.id)} />{p.name_ar}</label>)}</div>}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Field label="من"><input className={inp} type="datetime-local" value={f.start_at} onChange={set("start_at")} /></Field>
          <Field label="إلى"><input className={inp} type="datetime-local" value={f.end_at} onChange={set("end_at")} /></Field>
          <Field label="أقل مبلغ للسلة"><input className={inp} type="number" value={f.min_subtotal} onChange={set("min_subtotal")} /></Field>
          <Field label="كود كوبون (اختياري)"><input className={inp} value={f.coupon_code ?? ""} onChange={set("coupon_code")} dir="ltr" /></Field>
          <Field label="سقف الخصم (ج.م)"><input className={inp} type="number" value={f.max_discount_amount} onChange={set("max_discount_amount")} /></Field>
          <Field label="أقصى استخدامات"><input className={inp} type="number" value={f.max_uses} onChange={set("max_uses")} /></Field>
          <Field label="للعميل الواحد"><input className={inp} type="number" value={f.max_uses_per_customer} onChange={set("max_uses_per_customer")} /></Field>
          <Field label="الأولوية (الأكبر يتقدم)"><input className={inp} type="number" value={f.priority} onChange={set("priority")} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.stackable} onChange={set("stackable")} /> يتجمع مع عروض تانية</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.is_active} onChange={set("is_active")} /> شغّال</label>
        <Btn onClick={save}>حفظ</Btn>
      </div>

      <aside className="space-y-3 rounded-xs border bg-surface-sunken p-3 lg:sticky lg:top-4 lg:self-start">
        <h2 className="font-bold">معاينة</h2>
        {!prev && <p className="text-sm text-ink-muted">املا التواريخ والنوع عشان تظهر المعاينة.</p>}
        {prev?.products.map((p: any, i: number) => (
          <div key={i} className="rounded-xs bg-white p-3 text-sm">
            <div className="mb-1 flex items-center justify-between"><b>{p.name}</b><span className="rounded-xs bg-yellow-400 px-2 text-xs font-bold text-navy-900">{p.badge}</span></div>
            <span className="text-neutral-500 line-through">{egp(p.old_price)}</span> <b className="text-navy-900">{egp(p.new_price)}</b>
            {p.free_qty > 0 && <div className="text-xs text-ink-muted">{p.qty - p.free_qty} مدفوع + {p.free_qty} ببلاش</div>}
          </div>))}
        {prev && <p className="rounded bg-navy-900 p-2 text-sm text-white">{prev.headline}</p>}
        {prev?.warnings.map((w: string, i: number) => <p key={i} className="rounded bg-red-50 p-2 text-xs text-red-700">⚠ {w}</p>)}
      </aside>
    </div>
  );
}
