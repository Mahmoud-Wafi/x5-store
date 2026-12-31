"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { IconAlert, IconCheck, IconClose, IconInfo, IconWhatsapp, IconZoom } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dateTimeAr, egp } from "@/lib/format";

export type OrderStatusKey = "pending" | "paid" | "ready" | "shipped" | "delivered" | "cancelled" | "returned";

export const ORDER_STEPS: { key: OrderStatusKey; label: string; short: string; desc: string }[] = [
  { key: "pending", label: "بانتظار التأكيد", short: "بانتظار", desc: "المخزون محجوز مؤقتًا لحين تأكيد الدفع أو الطلب" },
  { key: "paid", label: "تم تأكيد الدفع", short: "مدفوع", desc: "تم التأكد من الدفع، جاهز للتجهيز والتغليف" },
  { key: "ready", label: "جاهز للشحن", short: "جاهز", desc: "الأوردر متغلّف ومستني مندوب الشحن يستلمه" },
  { key: "shipped", label: "اتشحن", short: "اتشحن", desc: "خرج مع شركة الشحن وفي طريقه للعميل" },
  { key: "delivered", label: "اتسلم", short: "اتسلم", desc: "تم التسليم وخصم المخزون نهائيًا وتحديث الإحصائيات" },
];

export const ORDER_STATUS_META: Record<string, { label: string; tone: string; dot: string; help: string }> = {
  pending: { label: "بانتظار التأكيد", tone: "bg-warning-bg text-warning-fg ring-warning/25", dot: "bg-warning", help: "الطلب جديد وبانتظار مراجعة الدفع أو تأكيد الأوردر." },
  paid: { label: "مدفوع", tone: "bg-info-bg text-info-fg ring-info/25", dot: "bg-info", help: "تم تأكيد الدفع. الخطوة التالية: تجهيز الأوردر وتغليفه." },
  ready: { label: "جاهز للشحن", tone: "bg-navy-50 text-navy-900 ring-navy-200", dot: "bg-navy-600", help: "تم التجهيز والتغليف. الخطوة التالية: تسليم للشحن." },
  shipped: { label: "اتشحن", tone: "bg-yellow-100 text-warning-fg ring-yellow-400/50", dot: "bg-yellow-500", help: "الأوردر خرج مع المندوب. تابع التسليم أو المرتجع." },
  delivered: { label: "اتسلم", tone: "bg-success-bg text-success-fg ring-success/25", dot: "bg-success", help: "اكتمل الطلب واتخصم المخزون نهائيًا." },
  cancelled: { label: "ملغي", tone: "bg-danger-bg text-danger-fg ring-danger/25", dot: "bg-danger", help: "تم إلغاء الطلب ورجع المخزون المحجوز للمتاح." },
  returned: { label: "مرتجع", tone: "bg-neutral-200 text-neutral-700 ring-neutral-300", dot: "bg-neutral-500", help: "رجع الطلب بعد الشحن." },
};

export const PAYMENT_METHOD_META: Record<string, { label: string; tone: string }> = {
  cod: { label: "عند الاستلام", tone: "bg-neutral-100 text-neutral-700 ring-neutral-200" },
  instapay: { label: "إنستا باي", tone: "bg-purple-50 text-purple-800 ring-purple-200" },
  vodafone_cash: { label: "فودافون كاش", tone: "bg-red-50 text-red-700 ring-red-200" },
};

export const PROOF_STATUS_META: Record<string, { label: string; tone: string }> = {
  pending: { label: "بانتظار المراجعة", tone: "bg-warning-bg text-warning-fg ring-warning/25" },
  approved: { label: "مقبول ✓", tone: "bg-success-bg text-success-fg ring-success/25" },
  rejected: { label: "مرفوض", tone: "bg-danger-bg text-danger-fg ring-danger/25" },
};

export const NEXT_ACTIONS: Record<string, { to: string; label: string; hint: string; kind: "primary" | "accent" | "danger" | "ghost" }[]> = {
  pending: [
    { to: "paid", label: "تأكيد الدفع / الأوردر", hint: "ينقل الطلب لمرحلة مدفوع ويبعت إشعار للعميل", kind: "accent" },
    { to: "cancelled", label: "إلغاء الأوردر", hint: "يرجّع المخزون المحجوز للمتاح", kind: "danger" },
  ],
  paid: [
    { to: "ready", label: "تم التجهيز للشحن", hint: "الأوردر اتغلّف ومستني شركة الشحن", kind: "primary" },
    { to: "cancelled", label: "إلغاء الأوردر", hint: "يرجّع المخزون المحجوز للمتاح", kind: "danger" },
  ],
  ready: [
    { to: "shipped", label: "تسليم للشحن", hint: "يُسجّل الشحن ويُنشئ بوليصة التوصيل إن وُجدت", kind: "primary" },
    { to: "cancelled", label: "إلغاء الأوردر", hint: "يرجّع المخزون المحجوز للمتاح", kind: "danger" },
  ],
  shipped: [
    { to: "delivered", label: "تأكيد التسليم", hint: "يخصم المخزون نهائيًا ويسجّل الطلب كمكتمل", kind: "accent" },
    { to: "returned", label: "تسجيل مرتجع", hint: "الأوردر رجع من العميل", kind: "ghost" },
    { to: "cancelled", label: "إلغاء الأوردر", hint: "يرجّع المخزون المحجوز للمتاح", kind: "danger" },
  ],
  delivered: [],
  cancelled: [],
  returned: [],
};

export const adminWaLink = (phone: string, text: string) =>
  `https://wa.me/${phone.replace(/[^\d]/g, "")}?text=${encodeURIComponent(text)}`;

export const approvedWaMsg = (orderNumber: number) =>
  `أهلاً بيك 👋 تم تأكيد دفع أوردر #${orderNumber} ✅ هنجهزه ونبلغك أول ما يتشحن. شكرًا لثقتك في Arabia Store.`;

export const rejectedWaMsg = (orderNumber: number, reason: string) =>
  `بخصوص أوردر #${orderNumber}: مقدرناش نأكد التحويل. السبب: ${reason}. ممكن تبعت صورة تانية من صفحة الأوردر؟`;

export const shippedWaMsg = (orderNumber: number, trackingNo?: string) =>
  `أهلاً بيك 👋 أوردر #${orderNumber} اتشحن وفي طريقه ليك 🚚${trackingNo ? ` رقم التتبع: ${trackingNo}` : ""}`;

export function OrderStatusBadge({ status }: { status: string }) {
  const m = ORDER_STATUS_META[status] ?? { label: status, tone: "bg-neutral-100 text-neutral-700 ring-neutral-200", dot: "bg-neutral-400" };
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset", m.tone)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} aria-hidden />
      {m.label}
    </span>
  );
}

export function PaymentMethodBadge({ method }: { method: string }) {
  const m = PAYMENT_METHOD_META[method] ?? { label: method, tone: "bg-neutral-100 text-neutral-700 ring-neutral-200" };
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset", m.tone)}>
      {m.label}
    </span>
  );
}

export function ProofStatusBadge({ status }: { status: string }) {
  const m = PROOF_STATUS_META[status] ?? { label: status, tone: "bg-neutral-100 text-neutral-700 ring-neutral-200" };
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-inset", m.tone)}>
      {m.label}
    </span>
  );
}

/** خط سير الأوردر المرئي من البداية للتسليم. */
export function OrderPipeline({ status }: { status: string }) {
  if (status === "cancelled" || status === "returned") {
    const isCancel = status === "cancelled";
    return (
      <div className={cn("flex items-center gap-2.5 rounded-xl p-3.5 text-sm font-bold ring-1 ring-inset", isCancel ? "bg-danger-bg text-danger-fg ring-danger/25" : "bg-neutral-100 text-neutral-700 ring-neutral-300")}>
        <IconAlert size={18} className="shrink-0" />
        <div>
          <div>{ORDER_STATUS_META[status]?.label}</div>
          <div className="text-xs font-normal opacity-85">{ORDER_STATUS_META[status]?.help}</div>
        </div>
      </div>
    );
  }
  const cur = Math.max(0, ORDER_STEPS.findIndex((s) => s.key === status));
  return (
    <div className="space-y-3">
      <ol className="grid grid-cols-5 gap-1" aria-label="مراحل الطلب">
        {ORDER_STEPS.map((s, i) => {
          const done = i < cur;
          const now = i === cur;
          return (
            <li key={s.key} className="relative flex flex-col items-center text-center">
              {i > 0 && (
                <span aria-hidden className={cn("absolute end-1/2 top-3.5 h-0.5 w-full", i <= cur ? "bg-navy-900" : "bg-neutral-200")} />
              )}
              <span
                className={cn(
                  "relative z-10 grid h-7 w-7 place-items-center rounded-full border-2 text-[11px] font-black transition-colors",
                  done
                    ? "border-navy-900 bg-navy-900 text-white"
                    : now
                      ? "border-yellow-400 bg-yellow-400 text-navy-900 ring-4 ring-yellow-100"
                      : "border-neutral-300 bg-white text-neutral-400",
                )}
              >
                {done ? <IconCheck size={14} /> : <span className="num">{i + 1}</span>}
              </span>
              <span className={cn("mt-1.5 text-[10px] leading-tight sm:text-[11px]", now ? "font-black text-navy-900" : done ? "font-semibold text-ink" : "text-neutral-400")}>
                {s.short}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="flex items-start gap-2 rounded-lg bg-surface-muted px-3 py-2 text-xs text-ink-muted ring-1 ring-inset ring-line">
        <IconInfo size={15} className="mt-0.5 shrink-0 text-navy-600" />
        <span><b className="text-ink">{ORDER_STEPS[cur].label}:</b> {ORDER_STEPS[cur].desc}</span>
      </p>
    </div>
  );
}

/** مودال تكبير صورة التحويل. */
function ImageLightbox({ src, onClose }: { src: string; onClose: () => void }) {
  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="صورة التحويل"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] grid place-items-center bg-navy-900/90 p-4 backdrop-blur-sm"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="absolute end-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"
        >
          <IconClose size={22} />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt="صورة التحويل بالحجم الكامل"
          onClick={(e) => e.stopPropagation()}
          className="max-h-[90dvh] max-w-full rounded-xl bg-white object-contain shadow-2xl"
        />
      </motion.div>
    </AnimatePresence>
  );
}

export type ProofItem = {
  id: number;
  order_id: number;
  order_number: number;
  order_status?: string;
  payment_method?: string;
  phone: string;
  customer_name?: string;
  total: string | number;
  deposit: string | number;
  amount_claimed?: string | number | null;
  reference?: string;
  sender_phone?: string;
  uploaded_at: string;
  status: string;
  reviewed_by?: string;
  reviewed_at?: string | null;
  image: string;
  reject_reason?: string;
};

/** كارت مراجعة إثبات الدفع (قابل للاستخدام في صفحة المدفوعات وداخل تفاصيل الطلب). */
export function ProofReviewCard({
  proof,
  busy,
  compact,
  showOrderLink,
  onApprove,
  onReject,
}: {
  proof: ProofItem;
  busy?: boolean;
  compact?: boolean;
  showOrderLink?: boolean;
  onApprove?: (p: ProofItem) => void;
  onReject?: (p: ProofItem) => void;
}) {
  const [zoom, setZoom] = useState(false);
  const expected = Number(proof.deposit) > 0 ? Number(proof.deposit) : Number(proof.total);
  const isDeposit = Number(proof.deposit) > 0;
  const claimed = proof.amount_claimed != null && proof.amount_claimed !== "" ? Number(proof.amount_claimed) : null;
  const mismatch = claimed != null && Math.abs(claimed - expected) > 0.01;
  const matched = claimed != null && !mismatch;
  const canReview = proof.status === "pending" && (!proof.order_status || proof.order_status === "pending");

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-surface shadow-xs transition-shadow hover:shadow-card">
      <div className={cn("grid", compact ? "grid-cols-1" : "sm:grid-cols-[12rem_1fr]")}>
        {/* صورة الإيصال */}
        <button
          type="button"
          onClick={() => setZoom(true)}
          className={cn("group relative block overflow-hidden bg-surface-sunken", compact ? "h-52 w-full" : "min-h-[14rem] w-full")}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={proof.image} alt={`إثبات دفع أوردر #${proof.order_number}`} className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]" />
          <span className="surface-glass absolute bottom-2.5 start-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-navy-900 shadow-xs">
            <IconZoom size={13} /> تكبير
          </span>
        </button>

        {/* التفاصيل والإجراءات */}
        <div className="flex min-w-0 flex-col justify-between gap-4 p-4">
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-black text-navy-900">أوردر <span className="num">#{proof.order_number}</span></span>
                  <ProofStatusBadge status={proof.status} />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  {proof.customer_name && <span className="font-semibold text-ink">{proof.customer_name}</span>}
                  <span dir="ltr" className="num">{proof.phone}</span>
                  {proof.payment_method && <PaymentMethodBadge method={proof.payment_method} />}
                </div>
              </div>
              {showOrderLink && (
                <Link
                  href={`/admin/orders?order=${proof.order_id}`}
                  className="inline-flex h-8 shrink-0 items-center rounded-full border border-line-strong bg-white px-3 text-xs font-bold text-navy-900 transition-colors hover:border-navy-900 hover:bg-navy-900 hover:text-white"
                >
                  فتح الطلب
                </Link>
              )}
            </div>

            {/* مقارنة المبلغ المطلوب vs المبلغ المُدّعى */}
            <div className={cn(
              "grid grid-cols-2 gap-2 rounded-xl p-3 text-sm ring-1 ring-inset",
              mismatch ? "bg-danger-bg/60 ring-danger/30" : matched ? "bg-success-bg/60 ring-success/25" : "bg-surface-muted ring-line",
            )}>
              <div>
                <div className="text-[11px] font-medium text-ink-muted">{isDeposit ? "العربون المطلوب" : "المبلغ المطلوب"}</div>
                <div className="price text-base font-black text-navy-900">{egp(expected)}</div>
              </div>
              <div>
                <div className="text-[11px] font-medium text-ink-muted">المبلغ المذكور</div>
                <div className={cn("price text-base font-black", mismatch ? "text-danger-fg" : matched ? "text-success-fg" : "text-ink-muted")}>
                  {claimed != null ? egp(claimed) : "غير محدد"}
                </div>
              </div>
              {mismatch && (
                <p className="col-span-2 flex items-center gap-1.5 text-xs font-bold text-danger-fg">
                  <IconAlert size={14} className="shrink-0" />
                  تحذير: المبلغ المذكور مختلف عن المطلوب — راجع الصورة بدقة قبل التأكيد!
                </p>
              )}
              {matched && (
                <p className="col-span-2 flex items-center gap-1.5 text-xs font-bold text-success-fg">
                  <IconCheck size={14} className="shrink-0" />
                  المبلغ مطابق للمطلوب
                </p>
              )}
            </div>

            {/* تفاصيل إضافية */}
            <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              {proof.reference && (
                <div className="col-span-2 sm:col-span-1">
                  <dt className="text-ink-muted">رقم العملية / المرجع</dt>
                  <dd dir="ltr" className="select-all font-mono text-start font-bold text-ink">{proof.reference}</dd>
                </div>
              )}
              {proof.sender_phone && (
                <div>
                  <dt className="text-ink-muted">رقم المحوّل</dt>
                  <dd dir="ltr" className="num text-start font-bold text-ink">{proof.sender_phone}</dd>
                </div>
              )}
              <div>
                <dt className="text-ink-muted">وقت الرفع</dt>
                <dd className="num font-medium text-ink">{dateTimeAr(proof.uploaded_at)}</dd>
              </div>
              {proof.order_status && (
                <div>
                  <dt className="text-ink-muted">حالة الطلب الآن</dt>
                  <dd className="mt-0.5"><OrderStatusBadge status={proof.order_status} /></dd>
                </div>
              )}
            </dl>

            {/* نتيجة المراجعة السابقة */}
            {proof.status === "rejected" && proof.reject_reason && (
              <div className="rounded-lg bg-danger-bg px-3 py-2 text-xs text-danger-fg">
                <b>سبب الرفض:</b> {proof.reject_reason}
                {proof.reviewed_by && <div className="mt-0.5 opacity-80">بواسطة {proof.reviewed_by}{proof.reviewed_at ? ` · ${dateTimeAr(proof.reviewed_at)}` : ""}</div>}
              </div>
            )}
            {proof.status === "approved" && proof.reviewed_by && (
              <div className="rounded-lg bg-success-bg px-3 py-2 text-xs text-success-fg">
                <b>تم التأكيد</b> بواسطة {proof.reviewed_by}{proof.reviewed_at ? ` · ${dateTimeAr(proof.reviewed_at)}` : ""}
              </div>
            )}
          </div>

          {/* أزرار الإجراء */}
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
            {canReview && onApprove && onReject ? (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onApprove(proof)}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-yellow-400 px-4 text-sm font-black text-navy-900 shadow-xs transition-all hover:bg-yellow-300 disabled:opacity-50"
                >
                  <IconCheck size={16} /> تأكيد الدفع
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onReject(proof)}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-danger/30 bg-danger-bg px-4 text-sm font-bold text-danger-fg transition-colors hover:bg-danger hover:text-white disabled:opacity-50"
                >
                  <IconClose size={15} /> رفض
                </button>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                {proof.status === "pending" && proof.order_status && proof.order_status !== "pending" && (
                  <span className="font-semibold text-warning-fg">الطلب ليس في حالة انتظار ({ORDER_STATUS_META[proof.order_status]?.label})</span>
                )}
              </div>
            )}

            {/* زر واتساب واضح واختياري */}
            {proof.status === "approved" && (
              <a
                href={adminWaLink(proof.phone, approvedWaMsg(proof.order_number))}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-success-bg px-3.5 text-xs font-bold text-success-fg hover:brightness-95"
              >
                <IconWhatsapp size={14} /> إرسال تأكيد واتساب
              </a>
            )}
            {proof.status === "rejected" && (
              <a
                href={adminWaLink(proof.phone, rejectedWaMsg(proof.order_number, proof.reject_reason || "يرجى إعادة الإرسال"))}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-danger-bg px-3.5 text-xs font-bold text-danger-fg hover:brightness-95"
              >
                <IconWhatsapp size={14} /> إبلاغ العميل واتساب
              </a>
            )}
          </div>
        </div>
      </div>

      {zoom && <ImageLightbox src={proof.image} onClose={() => setZoom(false)} />}
    </article>
  );
}

/** بطاقة إحصائية موحدة للداشبورد */
export function KpiCard({
  label,
  value,
  hint,
  icon,
  tone = "plain",
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  tone?: "plain" | "warning" | "accent" | "navy";
  href?: string;
}) {
  const cls = cn(
    "block rounded-2xl border p-4 shadow-xs transition-all",
    href && "hover:-translate-y-0.5 hover:shadow-card",
    tone === "plain" && "border-line bg-surface",
    tone === "warning" && "border-warning/30 bg-warning-bg/50",
    tone === "accent" && "border-yellow-400/60 bg-yellow-50",
    tone === "navy" && "border-navy-800 bg-navy-900 text-white",
  );
  const inner = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className={cn("text-xs font-bold", tone === "navy" ? "text-white/70" : "text-ink-muted")}>{label}</div>
        <div className={cn("num mt-1.5 font-display text-2xl font-black md:text-3xl", tone === "navy" ? "text-white" : "text-navy-900")}>{value}</div>
        {hint && <div className={cn("mt-1 text-caption", tone === "navy" ? "text-white/65" : "text-ink-muted")}>{hint}</div>}
      </div>
      {icon && (
        <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", tone === "navy" ? "bg-yellow-400 text-navy-900" : tone === "warning" ? "bg-warning/15 text-warning-fg" : tone === "accent" ? "bg-yellow-400 text-navy-900" : "bg-surface-muted text-navy-900")}>
          {icon}
        </span>
      )}
    </div>
  );
  return href ? <Link href={href} className={cls}>{inner}</Link> : <div className={cls}>{inner}</div>;
}

