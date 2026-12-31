"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { PageEnter } from "@/components/motion";
import { OrderSummary } from "@/components/store/OrderSummary";
import { Breadcrumbs, Button, Container, EmptyState, Field, IconCart, Input, Select, Skeleton, Textarea, useToast } from "@/components/ui";
import { CopyButton } from "@/components/ui/CopyButton";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { useCartPrice } from "@/hooks/useCartPrice";
import { useCustomer } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import type { ShippingRate } from "@/lib/data";
import { egp } from "@/lib/format";
import { cn } from "@/lib/cn";
import { useCart } from "@/store/cart";

type Pay = "cod" | "instapay" | "vodafone_cash";
const PAY: { id: Pay; title: string; hint: string }[] = [
  { id: "cod", title: "الدفع عند الاستلام", hint: "هتدفع للمندوب وقت الاستلام" },
  { id: "instapay", title: "إنستا باي", hint: "تحويل فوري وترفع صورة التحويل" },
  { id: "vodafone_cash", title: "فودافون كاش", hint: "تحويل لمحفظة المتجر وترفع صورة التحويل" },
];
const PHONE = /^(\+?20|0)?1[0125]\d{8}$/;

export default function Checkout() {
  const router = useRouter();
  const toast = useToast();
  const { items, clear, coupon } = useCart();
  const { me } = useCustomer();
  const [mounted, setMounted] = useState(false);
  const [rates, setRates] = useState<ShippingRate[] | null>(null);
  const [f, setF] = useState({ recipient_name: "", recipient_phone: "", governorate: "", city: "", area: "", street: "", building: "", landmark: "", notes: "", payment_method: "cod" as Pay });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState("");
  const key = useState(() => crypto.randomUUID())[0]; // Idempotency-Key
  useEffect(() => {
    setMounted(true);
    try {
      const draft = sessionStorage.getItem("x5:checkout-draft");
      if (draft) setF((prev) => ({ ...prev, ...JSON.parse(draft) }));
    } catch { /* ignore */ }
    api<ShippingRate[]>("/api/shipping-rates").then(setRates).catch(() => setRates([]));
  }, []);
  useEffect(() => {
    if (!mounted) return;
    try { sessionStorage.setItem("x5:checkout-draft", JSON.stringify(f)); } catch { /* ignore */ }
  }, [f, mounted]);
  useEffect(() => { // رقم محفوظ من طلب قبل كده
    if (me?.logged_in && me.phone) setF((x) => (x.recipient_phone ? x : { ...x, recipient_phone: me.phone!.replace(/^\+20/, "0") }));
  }, [me]);
  const { price, loading } = useCartPrice({ coupon, governorate: f.governorate });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrs((x) => ({ ...x, [k]: "" })); };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!f.governorate) e.governorate = "اختار المحافظة";
    if (f.city.trim().length < 2) e.city = "اكتب المدينة أو المنطقة";
    if (f.street.trim().length < 3) e.street = "اكتب اسم الشارع";
    if (!f.recipient_phone.trim()) e.recipient_phone = "اكتب رقم موبايل للتواصل والتوصيل";
    else if (!PHONE.test(f.recipient_phone.replace(/[\s-]/g, ""))) e.recipient_phone = "رقم موبايل مصري غير صحيح";
    setErrs(e);
    return !Object.keys(e).length;
  };

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setFormErr("");
    if (!validate()) { toast.error("راجع الحقول المحددة"); document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus(); return; }
    setBusy(true);
    try {
      const { payment_method, ...addr } = f;
      const order = await api<{ number: number }>("/api/orders", {
        method: "POST", headers: { "Idempotency-Key": key },
        body: JSON.stringify({ items: items.map(({ variant_id, qty }) => ({ variant_id, qty })), address: addr, payment_method, note: f.notes, coupon_code: coupon || undefined }),
      });
      try { sessionStorage.removeItem("x5:checkout-draft"); } catch { /* ignore */ }
      clear();
      router.push(`/orders/${order.number}`);
    } catch (e: any) {
      if (e.status === 401) { router.push(`/login?next=${encodeURIComponent("/checkout")}`); return; }
      const m = e.status === 409 ? "المخزون خلص لواحد من المنتجات. راجع السلة." : e.message;
      setFormErr(m); toast.error(m);
      // أخطاء الحقول من DRF بترجع { field: [msg] }
      if (e.status === 400 && e.body && typeof e.body === "object") {
        const fe: Record<string, string> = {};
        const src = e.body.address ?? e.body;
        Object.entries(src).forEach(([k, v]) => { if (k !== "detail") fe[k] = String(Array.isArray(v) ? v[0] : v); });
        setErrs(fe);
      }
    } finally { setBusy(false); }
  }

  const pay = useMemo(() => PAY.find((p) => p.id === f.payment_method)!, [f.payment_method]);
  const [info, setInfo] = useState<{ instapay_handle: string; vodafone_cash_number: string } | null>(null);
  useEffect(() => { api<typeof info>("/api/payment-info").then(setInfo).catch(() => {}); }, []);

  if (!mounted) return <Container className="py-10"><Skeleton className="h-96" /></Container>;
  if (!items.length) return <Container className="py-16"><EmptyState icon={<IconCart size={30} />} title="السلة فاضية" action={<Link href="/" className={buttonClasses()}>ابدأ التسوق</Link>} /></Container>;
  const noRate = !!f.governorate && price && price.shipping === null;

  return (
    <PageEnter>
      <Container className="py-6 md:py-10">
        <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, { label: "السلة", href: "/cart" }, { label: "إتمام الشراء" }]} />
        <h1 className="mb-6">إتمام الشراء</h1>
        <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1fr_24rem]">
          <div className="min-w-0 space-y-8">
            <section aria-labelledby="addr" className="space-y-4">
              <h2 id="addr" className="text-xl">عنوان التوصيل</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="اسم المستلم" hint="لو مختلف عنك (اختياري)"><Input value={f.recipient_name} onChange={set("recipient_name")} autoComplete="name" /></Field>
                <Field label="موبايل للتواصل والتوصيل" required hint="المندوب هيكلمك عليه" error={errs.recipient_phone}><Input value={f.recipient_phone} onChange={set("recipient_phone")} inputMode="tel" dir="ltr" className="text-start" placeholder="01XXXXXXXXX" autoComplete="tel" /></Field>
                <Field label="المحافظة" required error={errs.governorate}>
                  <Select value={f.governorate} onChange={set("governorate")} disabled={!rates}>
                    <option value="">{rates ? "اختار المحافظة" : "جاري التحميل…"}</option>
                    {rates?.map((r) => <option key={r.governorate} value={r.governorate}>{r.governorate} — {Number(r.price) === 0 ? "شحن مجاني" : egp(r.price)}</option>)}
                  </Select>
                </Field>
                <Field label="المدينة / المنطقة" required error={errs.city}><Input value={f.city} onChange={set("city")} autoComplete="address-level2" /></Field>
                <Field label="الحي" error={errs.area}><Input value={f.area} onChange={set("area")} /></Field>
                <Field label="الشارع" required error={errs.street}><Input value={f.street} onChange={set("street")} autoComplete="street-address" /></Field>
                <Field label="رقم العمارة / الشقة" error={errs.building}><Input value={f.building} onChange={set("building")} /></Field>
                <Field label="علامة مميزة" error={errs.landmark}><Input value={f.landmark} onChange={set("landmark")} placeholder="جنب…" /></Field>
              </div>
              <Field label="ملاحظات للتوصيل" hint="اختياري"><Textarea value={f.notes} onChange={set("notes")} /></Field>
            </section>

            <fieldset className="space-y-3">
              <legend className="mb-1 text-xl font-bold">طريقة الدفع</legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {PAY.map((p) => (
                  <label key={p.id} className={cn("cursor-pointer rounded-md border p-4 transition-[border-color,background] has-[:focus-visible]:shadow-focus", f.payment_method === p.id ? "border-navy-600 bg-navy-50" : "border-line-strong hover:border-navy-400")}>
                    <input type="radio" name="pay" className="sr-only" checked={f.payment_method === p.id} onChange={() => setF({ ...f, payment_method: p.id })} />
                    <div className="font-bold">{p.title}</div><div className="mt-1 text-caption text-ink-muted">{p.hint}</div>
                  </label>
                ))}
              </div>
              <div className="rounded-md bg-surface-muted p-4 text-sm" role="note">
                {f.payment_method === "cod" && <p>هتدفع المبلغ بالكامل للمندوب عند الاستلام. لو ده أول طلب ليك هنطلب عربون بسيط لتأكيد الحجز، وبيتخصم من الفاتورة.</p>}
                {f.payment_method === "instapay" && (
                  <p className="flex flex-wrap items-center gap-2">
                    <span>بعد تأكيد الطلب حوّل المبلغ على إنستا باي{info?.instapay_handle && <> على <b dir="ltr" className="select-all">{info.instapay_handle}</b></>}، وارفع صورة التحويل في صفحة الطلب.</span>
                    {info?.instapay_handle && <CopyButton value={info.instapay_handle} label="نسخ الحساب" />}
                  </p>
                )}
                {f.payment_method === "vodafone_cash" && (
                  <p className="flex flex-wrap items-center gap-2">
                    <span>بعد تأكيد الطلب حوّل المبلغ على فودافون كاش{info?.vodafone_cash_number && <> على <b dir="ltr" className="select-all">{info.vodafone_cash_number}</b></>}، وارفع صورة التحويل في صفحة الطلب.</span>
                    {info?.vodafone_cash_number && <CopyButton value={info.vodafone_cash_number} label="نسخ الرقم" />}
                  </p>
                )}
              </div>
            </fieldset>
          </div>

          <aside className="h-fit min-w-0 space-y-5 rounded-xl border border-line bg-surface p-5 shadow-xs lg:sticky lg:top-24">
            <h2 className="text-xl">ملخص الطلب</h2>
            <ul className="space-y-1 text-sm text-ink-muted">{items.map((i) => <li key={i.variant_id} className="flex justify-between gap-2"><span className="truncate">{i.name} · {i.label}</span><span className="num shrink-0">× {i.qty}</span></li>)}</ul>
            <div aria-busy={loading} className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
              {price ? <OrderSummary price={price} showShipping /> : <Skeleton className="h-24" />}
              {!f.governorate && <p className="mt-3 text-caption text-ink-muted">اختار المحافظة عشان يظهر الشحن والإجمالي.</p>}
              {noRate && <p role="alert" className="mt-3 text-sm font-medium text-danger">المحافظة دي مش متاحة للشحن حاليًا.</p>}
            </div>
            {formErr && <p role="alert" className="rounded-md bg-danger-bg p-3 text-sm text-danger-fg">{formErr}</p>}
            <Button type="submit" size="lg" fullWidth loading={busy} disabled={!!noRate}>تأكيد الطلب</Button>
            <p className="text-caption text-ink-muted">بالضغط على تأكيد الطلب، أنت موافق على <Link href="/returns" className="underline">سياسة الاستبدال</Link>.</p>
          </aside>
        </form>
      </Container>
    </PageEnter>
  );
}
