"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { PageEnter } from "@/components/motion";
import { Badge, Breadcrumbs, Button, Container, EmptyState, Field, IconCheck, IconUpload, IconWhatsapp, Input, Skeleton, useToast } from "@/components/ui";
import { CopyButton } from "@/components/ui/CopyButton";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { api } from "@/lib/api";
import { waLink } from "@/lib/data";
import { dateTimeAr, egp } from "@/lib/format";
import { cn } from "@/lib/cn";

type Order = {
  number: number; status: string; total: string; payment_method: string; deposit_amount: string; subtotal: string; discount_total: string;
  shipping: string; amount_due_on_delivery: string; coupon_code: string; tracking_no?: string; address: Record<string, string>;
  items: { name: string; variant: string; qty: number; unit_price: string; is_gift: boolean }[];
  timeline: { to: string; at: string; note?: string }[];
  proofs?: { id: number; status: string; amount_claimed?: string | null; reference_no?: string; reject_reason?: string; uploaded_at: string; reviewed_at?: string | null }[];
};

const STEPS = [
  { id: "pending", label: "تم استلام الطلب" }, { id: "paid", label: "تم تأكيد الدفع" }, { id: "ready", label: "جاهز للشحن" },
  { id: "shipped", label: "خرج للتوصيل" }, { id: "delivered", label: "تم التسليم" },
];
const PAY_LABEL: Record<string, string> = { cod: "الدفع عند الاستلام", instapay: "إنستا باي", vodafone_cash: "فودافون كاش" };

function Stepper({ o }: { o: Order }) {
  if (o.status === "cancelled" || o.status === "returned") {
    return <Badge tone="danger" className="!px-3 !py-1.5 !text-sm">{o.status === "cancelled" ? "الطلب ملغي" : "الطلب مرتجع"}</Badge>;
  }
  const cur = Math.max(0, STEPS.findIndex((s) => s.id === o.status));
  const at = (id: string) => o.timeline.find((t) => t.to === id)?.at;
  return (
    <ol className="flex flex-col gap-4 sm:grid sm:grid-cols-5 sm:gap-1" aria-label="حالة الطلب">
      {STEPS.map((s, i) => {
        const done = i < cur, now = i === cur;
        return (
          <li key={s.id} aria-current={now ? "step" : undefined} className="relative flex items-center gap-3 sm:flex-col sm:gap-0 sm:text-center">
            {i > 0 && (
              <>
                <span aria-hidden className={cn("absolute -top-4 start-[0.95rem] h-4 w-0.5 sm:hidden", i <= cur ? "bg-navy-600" : "bg-neutral-200")} />
                <span aria-hidden className={cn("absolute end-1/2 top-4 hidden h-0.5 w-full sm:block", i <= cur ? "bg-navy-600" : "bg-neutral-200")} />
              </>
            )}
            <span className={cn("relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-xs font-bold transition-colors duration-base",
              done ? "border-navy-600 bg-navy-600 text-white" : now ? "border-accent-500 bg-accent-500 text-white" : "border-neutral-300 bg-white text-neutral-400")}>
              {done ? <IconCheck size={16} /> : <span className="num">{i + 1}</span>}
            </span>
            <div className="min-w-0 sm:mt-2">
              <span className={cn("block text-sm font-bold leading-tight", now || done ? "text-ink" : "text-neutral-400")}>{s.label}</span>
              {at(s.id) && <span className="num mt-0.5 block text-caption text-ink-muted">{dateTimeAr(at(s.id)!)}</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function ProofUpload({ o, onDone }: { o: Order; onDone: () => void }) {
  const toast = useToast();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [ref, setRef] = useState("");
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!file) { setPreview(""); return; } const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u); }, [file]);

  const pick = (f?: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) { setErr("اختار صورة (JPG أو PNG)"); return; }
    if (f.size > 8 * 1024 * 1024) { setErr("الصورة أكبر من 8MB"); return; }
    setErr(""); setFile(f);
  };
  async function send() {
    if (!file) { setErr("اختار صورة التحويل الأول"); return; }
    setBusy(true); setErr("");
    const fd = new FormData();
    fd.append("image", file); fd.append("reference_no", ref);
    // المبلغ المتوقع جاي من السيرفر (عربون لو موجود وإلا الإجمالي)
    fd.append("amount_claimed", Number(o.deposit_amount) > 0 ? o.deposit_amount : o.total);
    try { await api(`/api/orders/${o.number}/proof`, { method: "POST", body: fd }); toast.success("وصلتنا صورة التحويل"); setFile(null); onDone(); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <section className="space-y-4 rounded-lg border border-line bg-surface p-5" aria-labelledby="proof-h">
      <h2 id="proof-h" className="text-xl">ارفع صورة التحويل</h2>
      <p className="text-sm text-ink-muted">المبلغ المطلوب تحويله: <b className="price text-ink">{egp(Number(o.deposit_amount) > 0 ? o.deposit_amount : o.total)}</b></p>
      <div role="button" tabIndex={0} aria-label="اضغط أو اسحب الصورة هنا"
        onClick={() => input.current?.click()} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), input.current?.click())}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
        className={cn("grid min-h-44 cursor-pointer place-items-center rounded-md border-2 border-dashed p-4 text-center transition-colors", drag ? "border-navy-600 bg-navy-50" : "border-line-strong hover:border-navy-400")}>
        {preview
          ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={preview} alt="معاينة صورة التحويل" className="max-h-60 rounded-md object-contain" />
          : <div className="text-ink-muted"><IconUpload size={32} className="mx-auto mb-2 text-navy-600" /><div className="font-bold text-ink">اسحب الصورة هنا أو اضغط للاختيار</div><div className="text-caption">JPG / PNG حتى 8MB</div></div>}
      </div>
      <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => pick(e.target.files?.[0])} />
      {file && <button type="button" className="text-sm font-bold text-navy-600 underline" onClick={() => setFile(null)}>تغيير الصورة</button>}
      <Field label="رقم العملية" hint="اختياري، بيسرّع المراجعة"><Input value={ref} onChange={(e) => setRef(e.target.value)} dir="ltr" className="text-start" /></Field>
      {err && <p role="alert" className="text-sm font-medium text-danger">{err}</p>}
      <Button size="lg" fullWidth loading={busy} onClick={send}>إرسال</Button>
    </section>
  );
}

export default function OrderPage({ params }: { params: { number: string } }) {
  const [o, setO] = useState<Order | null | false>(null);
  const load = useCallback(() => api<Order>(`/api/orders/${params.number}`).then(setO).catch(() => setO(false)), [params.number]);
  useEffect(() => { load(); }, [load]);
  // polling: طول ما الأوردر pending بنسأل كل 15 ثانية (وبيقف لو التاب مش ظاهر)
  useEffect(() => {
    if (!o || o.status !== "pending") return;
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 15000);
    return () => clearInterval(t);
  }, [o, load]);

  if (o === false) return <Container className="py-16"><EmptyState title="الطلب مش موجود" description="لو ده طلبك سجّل دخول بنفس الرقم اللي طلبت بيه." action={<Link href={`/login?next=/orders/${params.number}`} className={buttonClasses()}>تسجيل الدخول</Link>} /></Container>;
  if (!o) return <Container className="py-10"><Skeleton className="h-96" /></Container>;

  const needsProof = o.status === "pending" && o.payment_method !== "cod";
  const latestProof = o.proofs?.[0];
  const deposit = Number(o.deposit_amount) > 0;
  const a = o.address || {};
  return (
    <PageEnter>
      <Container narrow className="py-6 md:py-10">
        <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, { label: `طلب #${o.number}` }]} />
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1>طلب <span className="num">#{o.number}</span></h1>
          {o.status === "pending" && <span className="text-sm text-ink-muted" aria-live="polite">بنحدّث الحالة تلقائيًا</span>}
        </div>
        <div className="mb-8 rounded-lg border border-line bg-surface p-5"><Stepper o={o} /></div>

        <div className="grid gap-6 lg:grid-cols-[1fr_21rem]">
          <div className="min-w-0 space-y-6">
            {latestProof && (
              <div className={cn(
                "rounded-xl border p-4 text-sm",
                latestProof.status === "approved" && "border-success/30 bg-success-bg text-success-fg",
                latestProof.status === "rejected" && "border-danger/30 bg-danger-bg text-danger-fg",
                latestProof.status === "pending" && "border-warning/30 bg-warning-bg text-warning-fg",
              )}>
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                  <span>
                    {latestProof.status === "approved" && "تم تأكيد صورة التحويل بنجاح ✓"}
                    {latestProof.status === "pending" && "صورة التحويل وصلتنا وبانتظار مراجعة الفريق"}
                    {latestProof.status === "rejected" && "تم رفض صورة التحويل — برجاء رفع صورة واضحة/صحيحة"}
                  </span>
                  <span className="num text-xs font-normal opacity-80">{dateTimeAr(latestProof.uploaded_at)}</span>
                </div>
                {latestProof.status === "rejected" && latestProof.reject_reason && (
                  <p className="mt-1.5 text-xs"><b>السبب:</b> {latestProof.reject_reason}</p>
                )}
              </div>
            )}
            {needsProof && <ProofUpload o={o} onDone={load} />}
            <section className="rounded-lg border border-line bg-surface p-5">
              <h2 className="mb-3 text-xl">المنتجات</h2>
              <ul className="divide-y divide-line">
                {o.items.map((i, n) => (
                  <li key={n} className="flex items-baseline justify-between gap-3 py-2.5 text-sm">
                    <span>{i.name} <span className="text-ink-muted">({i.variant})</span> <span className="num text-ink-muted">× {i.qty}</span>{i.is_gift && <Badge tone="brand" className="ms-2">هدية</Badge>}</span>
                    <span className="price shrink-0">{i.is_gift ? "مجانًا" : egp(Number(i.unit_price) * i.qty)}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-lg border border-line bg-surface p-5 text-sm">
              <h2 className="mb-2 text-xl">عنوان التوصيل</h2>
              {a.recipient_name && <p className="font-bold">{a.recipient_name}{a.recipient_phone && <span className="num ms-2 font-normal text-ink-muted" dir="ltr">{a.recipient_phone}</span>}</p>}
              <p className="text-ink-muted">{[a.governorate, a.city, a.area, a.street, a.building && `عمارة ${a.building}`, a.landmark && `بجوار ${a.landmark}`].filter(Boolean).join("، ")}</p>
            </section>
          </div>

          <aside className="h-fit space-y-4 rounded-lg border border-line bg-surface p-5">
            <h2 className="text-xl">الفاتورة</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink-muted">المجموع</dt><dd className="price">{egp(o.subtotal)}</dd></div>
              {Number(o.discount_total) > 0 && <div className="flex justify-between"><dt className="text-ink-muted">الخصم</dt><dd className="price font-bold text-success-fg">- {egp(o.discount_total)}</dd></div>}
              <div className="flex justify-between"><dt className="text-ink-muted">الشحن</dt><dd className="price">{Number(o.shipping) === 0 ? "مجاني" : egp(o.shipping)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>الإجمالي</dt><dd className="price">{egp(o.total)}</dd></div>
            </dl>
            <div className="space-y-1.5 rounded-md bg-surface-muted p-3 text-sm">
              {deposit && <div className="flex justify-between"><span>العربون</span><b className="price">{egp(o.deposit_amount)}</b></div>}
              <div className="flex justify-between"><span>{deposit ? "المتبقي عند الاستلام" : "المطلوب عند الاستلام"}</span><b className="price">{egp(o.amount_due_on_delivery)}</b></div>
              <div className="text-caption text-ink-muted">طريقة الدفع: {PAY_LABEL[o.payment_method] ?? o.payment_method}</div>
              {o.tracking_no && (
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2 text-xs">
                  <span>رقم التتبع: <b dir="ltr" className="font-mono">{o.tracking_no}</b></span>
                  <CopyButton value={o.tracking_no} />
                </div>
              )}
            </div>
            <a href={waLink(`أهلاً Arabia Store، بخصوص طلب رقم ${o.number}`)} target="_blank" rel="noopener" className={buttonClasses({ variant: "secondary", fullWidth: true })}><IconWhatsapp size={18} /> كلمنا على واتساب</a>
          </aside>
        </div>
      </Container>
    </PageEnter>
  );
}
