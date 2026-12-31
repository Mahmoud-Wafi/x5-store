"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Err, Title, inp, useDialogs } from "@/components/admin/ui";
import {
  NEXT_ACTIONS,
  ORDER_STATUS_META,
  OrderPipeline,
  OrderStatusBadge,
  PaymentMethodBadge,
  ProofReviewCard,
  adminWaLink,
  approvedWaMsg,
  rejectedWaMsg,
  shippedWaMsg,
  type ProofItem,
} from "@/components/admin/workflow";
import { IconCheck, IconClose, IconPhone, IconWhatsapp, PaginationBar, Sheet, useToast } from "@/components/ui";
import { send, useAdminData } from "@/hooks/useAdmin";
import { cn } from "@/lib/cn";
import { dateTimeAr, egp } from "@/lib/format";

type OrderRow = {
  id: number; number: number; status: string; payment_method: string;
  total: string | number; deposit_amount: string | number; amount_due_on_delivery: string | number;
  phone: string; customer_name: string; governorate: string; items_count: number;
  pending_proofs: number; approved_proofs: number; is_first_order: boolean; created_at: string;
};

type OrderDetailData = {
  id: number; number: number; status: string; phone: string; customer_name?: string;
  address: Record<string, string>; subtotal: string | number; discount_total: string | number;
  shipping: string | number; deposit_amount: string | number; total: string | number;
  amount_due_on_delivery: string | number; payment_method: string; coupon_code?: string;
  is_first_order: boolean; tracking_no?: string; note?: string; created_at?: string;
  items: { name: string; variant: string; qty: number; original: string | number; unit_price: string | number; line_total: string | number; promotion?: string; is_gift: boolean }[];
  events: { from: string; to: string; actor: string; note: string; at: string }[];
  proofs: ProofItem[];
};

const STATUS_TABS = [
  { key: "", label: "الكل" },
  { key: "pending", label: "بانتظار التأكيد" },
  { key: "paid", label: "مدفوع" },
  { key: "ready", label: "جاهز للشحن" },
  { key: "shipped", label: "اتشحن" },
  { key: "delivered", label: "اتسلم" },
  { key: "cancelled", label: "ملغي" },
  { key: "returned", label: "مرتجع" },
];

function OrderDetailPanel({
  d,
  err,
  busy,
  onMove,
  onApproveProof,
  onRejectProof,
  onClose,
}: {
  d: OrderDetailData;
  err: string;
  busy: boolean;
  onMove: (to: string) => void;
  onApproveProof: (p: ProofItem) => void;
  onRejectProof: (p: ProofItem) => void;
  onClose?: () => void;
}) {
  const a = d.address || {};
  const actions = NEXT_ACTIONS[d.status] ?? [];
  const pendingProofs = d.proofs.filter((p) => p.status === "pending");
  const isCod = d.payment_method === "cod";
  const waHref = d.status === "shipped"
    ? adminWaLink(d.phone, shippedWaMsg(d.number, d.tracking_no))
    : d.status === "paid"
      ? adminWaLink(d.phone, approvedWaMsg(d.number))
      : adminWaLink(d.phone, `أهلاً بيك 👋 بخصوص أوردر #${d.number} من Arabia Store`);

  return (
    <div className="space-y-5 text-sm">
      {/* رأس التفاصيل */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-black text-navy-900">أوردر <span className="num">#{d.number}</span></h2>
            <OrderStatusBadge status={d.status} />
            {d.is_first_order && <span className="rounded-full bg-info-bg px-2 py-0.5 text-[10px] font-bold text-info-fg">أول طلب</span>}
          </div>
          {d.created_at && <div className="num mt-1 text-xs text-ink-muted">أُنشئ في {dateTimeAr(d.created_at)}</div>}
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="إغلاق التفاصيل" className="hidden h-8 w-8 place-items-center rounded-full text-ink-muted hover:bg-neutral-100 hover:text-ink lg:grid">
            <IconClose size={18} />
          </button>
        )}
      </div>

      {/* خط سير الطلب المرئي */}
      <OrderPipeline status={d.status} />

      {/* تنبيه إذا فيه إثبات دفع معلّق */}
      {pendingProofs.length > 0 && d.status === "pending" && (
        <div className="rounded-xl border border-yellow-400 bg-yellow-50 p-3 text-xs text-navy-900">
          <b>تنبيه دفع:</b> العميل رفع <b>{pendingProofs.length}</b> صورة تحويل بانتظار المراجعة بالأسفل. اضغط <b>تأكيد الدفع</b> على الإيصال عشان يتسجل القبول وتنتقل الحالة تلقائيًا لـ <b>مدفوع</b>.
        </div>
      )}

      {/* الخطوة التالية / الإجراءات */}
      {actions.length > 0 && (
        <div className="space-y-2 rounded-xl border border-line bg-surface-muted/70 p-3.5">
          <div className="text-xs font-bold text-ink-muted">الإجراء التالي للطلب</div>
          <div className="space-y-2">
            {actions.map((act) => (
              <div key={act.to} className="space-y-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onMove(act.to)}
                  className={cn(
                    "flex h-10 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-bold transition-all active:scale-[0.98] disabled:opacity-50",
                    act.kind === "accent" && "bg-yellow-400 text-navy-900 hover:bg-yellow-300",
                    act.kind === "primary" && "bg-navy-900 text-white hover:bg-navy-700",
                    act.kind === "danger" && "border border-danger/30 bg-danger-bg text-danger-fg hover:bg-danger hover:text-white",
                    act.kind === "ghost" && "border border-line-strong bg-white text-navy-900 hover:border-navy-900",
                  )}
                >
                  {act.label}
                </button>
                <p className="text-center text-[11px] text-ink-muted">{act.hint}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <Err msg={err} />

      {/* قسم إثباتات الدفع مباشرة جوه الطلب */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-black text-navy-900">حالة الدفع والإيصالات</h3>
          <PaymentMethodBadge method={d.payment_method} />
        </div>
        {d.proofs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line-strong bg-surface-muted/40 p-3.5 text-xs text-ink-muted">
            {isCod && Number(d.deposit_amount) === 0
              ? "الدفع عند الاستلام بالكامل — لا يوجد تحويل مطلوب."
              : "لم يرفع العميل صورة تحويل لهذا الطلب بعد."}
          </div>
        ) : (
          <div className="space-y-3">
            {d.proofs.map((p) => (
              <ProofReviewCard
                key={p.id}
                proof={p}
                compact
                busy={busy}
                onApprove={onApproveProof}
                onReject={onRejectProof}
              />
            ))}
          </div>
        )}
      </section>

      {/* بيانات العميل والعنوان */}
      <section className="space-y-2.5 rounded-xl bg-surface-muted/70 p-3.5 ring-1 ring-inset ring-line">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-ink-muted">بيانات العميل والتوصيل</h3>
          <div className="flex gap-1.5">
            <a href={`tel:${d.phone}`} aria-label="اتصال بالعميل" className="grid h-8 w-8 place-items-center rounded-full bg-white text-navy-900 ring-1 ring-inset ring-line hover:bg-neutral-100">
              <IconPhone size={14} />
            </a>
            <a href={waHref} target="_blank" rel="noreferrer" aria-label="مراسلة واتساب" className="grid h-8 w-8 place-items-center rounded-full bg-success-bg text-success-fg hover:brightness-95">
              <IconWhatsapp size={14} />
            </a>
          </div>
        </div>
        <div className="font-bold text-ink">{d.customer_name || a.recipient_name || "عميل Arabia Store"} · <span dir="ltr" className="num font-normal">{d.phone}</span></div>
        {(a.recipient_name || a.recipient_phone) && (
          <div className="text-xs text-ink-muted">
            المستلم: <b className="text-ink">{a.recipient_name || "—"}</b>{" "}
            {a.recipient_phone && <span dir="ltr" className="num">{a.recipient_phone}</span>}
          </div>
        )}
        <p className="text-xs leading-relaxed text-ink-muted">
          {[a.governorate, a.city, a.area, a.street, a.building && `عمارة ${a.building}`, a.landmark && `بجوار ${a.landmark}`].filter(Boolean).join("، ")}
        </p>
        {(a.notes || d.note) && <p className="rounded-lg bg-white px-2.5 py-1.5 text-xs text-ink"><b>ملاحظات:</b> {a.notes || d.note}</p>}
        {d.tracking_no && <div className="text-xs"><b>رقم التتبع:</b> <span dir="ltr" className="font-mono">{d.tracking_no}</span></div>}
      </section>

      {/* المنتجات */}
      <section className="space-y-2">
        <h3 className="font-display text-sm font-black text-navy-900">المنتجات ({d.items.reduce((s, x) => s + x.qty, 0)})</h3>
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
          {d.items.map((i, n) => (
            <li key={n} className="flex items-start justify-between gap-3 px-3 py-2.5 text-xs">
              <div className="min-w-0">
                <div className="font-bold text-ink">
                  {i.name} {i.is_gift && <span className="rounded-full bg-yellow-100 px-1.5 py-0.5 text-[10px] text-warning-fg">هدية</span>}
                </div>
                <div className="text-ink-muted">{i.variant} · الكمية <span className="num">{i.qty}</span>{i.promotion ? ` · ${i.promotion}` : ""}</div>
              </div>
              <div className="price shrink-0 font-bold text-navy-900">{i.is_gift ? "مجانًا" : egp(i.line_total)}</div>
            </li>
          ))}
        </ul>
      </section>

      {/* الملخص المالي */}
      <dl className="space-y-1.5 rounded-xl bg-surface-muted/70 p-3.5 text-xs ring-1 ring-inset ring-line">
        <div className="flex justify-between"><dt className="text-ink-muted">المجموع الفرعي</dt><dd className="price">{egp(d.subtotal)}</dd></div>
        {Number(d.discount_total) > 0 && (
          <div className="flex justify-between"><dt className="text-ink-muted">الخصم{d.coupon_code ? ` (${d.coupon_code})` : ""}</dt><dd className="price font-bold text-success-fg">- {egp(d.discount_total)}</dd></div>
        )}
        <div className="flex justify-between"><dt className="text-ink-muted">الشحن</dt><dd className="price">{egp(d.shipping)}</dd></div>
        <div className="flex justify-between border-t border-line pt-2 text-sm font-black text-navy-900"><dt>الإجمالي</dt><dd className="price">{egp(d.total)}</dd></div>
        {Number(d.deposit_amount) > 0 && (
          <div className="flex justify-between text-warning-fg"><dt>العربون المطلوب</dt><dd className="price font-bold">{egp(d.deposit_amount)}</dd></div>
        )}
        <div className="flex justify-between text-ink-muted"><dt>المتبقي عند الاستلام</dt><dd className="price font-bold text-ink">{egp(d.amount_due_on_delivery)}</dd></div>
      </dl>

      {/* سجل الأحداث */}
      <section className="space-y-2 border-t border-line pt-3">
        <h3 className="text-xs font-bold text-ink-muted">سجل الحركات (Timeline)</h3>
        <ol className="space-y-2">
          {d.events.map((e, n) => (
            <li key={n} className="flex items-start gap-2.5 text-xs">
              <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", ORDER_STATUS_META[e.to]?.dot ?? "bg-neutral-400")} aria-hidden />
              <div className="min-w-0">
                <div className="font-bold text-ink">
                  {ORDER_STATUS_META[e.to]?.label ?? e.to}{" "}
                  <span className="font-normal text-ink-muted">· {e.actor}</span>
                </div>
                {e.note && <div className="text-ink-muted">{e.note}</div>}
                <div className="num text-[11px] text-neutral-400">{dateTimeAr(e.at)}</div>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

const ORDERS_PAGE_SIZE = 20;

function OrdersContent() {
  const sp = useSearchParams();
  const [status, setStatus] = useState(sp.get("status") ?? "");
  const [payMethod, setPayMethod] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<number | null>(() => {
    const id = Number(sp.get("order"));
    return Number.isFinite(id) && id > 0 ? id : null;
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const list = useAdminData<{ count: number; results: OrderRow[] }>(
    `/admin/api/orders?status=${status}&payment_method=${payMethod}&q=${encodeURIComponent(q)}&page=${page}&page_size=${ORDERS_PAGE_SIZE}`,
  );
  const rows = list.data?.results ?? null;
  const overview = useAdminData<{ counts: { by_status: Record<string, number>; total_orders: number } }>("/admin/api/overview");
  const det = useAdminData<OrderDetailData>(open ? `/admin/api/orders/${open}` : null);
  const toast = useToast();
  const { confirm, prompt } = useDialogs();

  useEffect(() => {
    const id = Number(sp.get("order"));
    if (Number.isFinite(id) && id > 0) setOpen(id);
    const st = sp.get("status");
    if (st !== null) { setStatus(st); setPage(1); }
  }, [sp]);

  const refreshAll = () => { list.reload(); det.reload(); overview.reload(); };

  async function move(id: number, to: string) {
    let tracking_no = "";
    if (to === "cancelled") {
      const ok = await confirm({
        title: "إلغاء الأوردر؟",
        message: "المخزون المحجوز هيرجع للمتاح فورًا، ولا يمكن التراجع عن الإلغاء.",
        confirmLabel: "تأكيد الإلغاء",
        danger: true,
      });
      if (!ok) return;
    } else if (to === "delivered") {
      const ok = await confirm({
        title: "تأكيد تسليم الأوردر؟",
        message: "هيتخصم المخزون نهائيًا ويزيد عدد طلبات العميل المكتملة.",
        confirmLabel: "تأكيد التسليم",
      });
      if (!ok) return;
    } else if (to === "shipped") {
      const t = await prompt({
        title: "تسليم الطلب للشحن",
        label: "رقم التتبع / البوليصة (اختياري)",
        placeholder: "مثال: BOS-123456",
        confirmLabel: "تأكيد الشحن",
        hint: "يمكنك تركه فارغًا إذا كانت شركة الشحن ستصدره تلقائيًا.",
      });
      if (t === null) return;
      tracking_no = t.trim();
    }

    setErr("");
    setBusy(true);
    try {
      await send(`/admin/api/orders/${id}/status`, "POST", { to, tracking_no });
      toast.success(`الحالة أصبحت: ${ORDER_STATUS_META[to]?.label ?? to}`);
      refreshAll();
    } catch (e: any) {
      setErr(e.message);
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function approveProof(p: ProofItem) {
    const expected = Number(p.deposit) > 0 ? p.deposit : p.total;
    const ok = await confirm({
      title: `تأكيد دفع أوردر #${p.order_number}؟`,
      message: `المطلوب ${egp(expected)}. بعد التأكيد هيتحول الطلب تلقائيًا لحالة «مدفوع» ويبقى جاهز للتجهيز.`,
      confirmLabel: "تأكيد الدفع",
    });
    if (!ok) return;
    setBusy(true);
    setErr("");
    try {
      await send(`/admin/api/orders/${p.order_id}/confirm-payment`, "POST", { proof_id: p.id });
      toast.success(`تم تأكيد دفع أوردر #${p.order_number}`);
      refreshAll();
    } catch (e: any) {
      setErr(e.message);
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function rejectProof(p: ProofItem) {
    const reason = await prompt({
      title: `رفض تحويل أوردر #${p.order_number}`,
      label: "سبب الرفض",
      hint: "السبب هيتسجل في سجل الطلب وتقدر تبعته للعميل على واتساب",
      required: true,
      multiline: true,
      confirmLabel: "تأكيد الرفض",
    });
    if (!reason) return;
    setBusy(true);
    setErr("");
    try {
      await send(`/admin/api/orders/${p.order_id}/reject-payment`, "POST", { proof_id: p.id, reason });
      toast.info("تم تسجيل رفض التحويل");
      refreshAll();
    } catch (e: any) {
      setErr(e.message);
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  const countFor = (key: string) =>
    key === "" ? overview.data?.counts.total_orders ?? 0 : overview.data?.counts.by_status?.[key] ?? 0;

  return (
    <div className="space-y-5">
      <Title>الطلبات</Title>

      {/* فلاتر الحالة بعدادات حيّة */}
      <div className="hide-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {STATUS_TABS.map((t) => {
          const active = status === t.key;
          return (
            <button
              key={t.key || "all"}
              type="button"
              onClick={() => { setStatus(t.key); setPage(1); }}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-bold transition-all",
                active
                  ? "border-navy-900 bg-navy-900 text-white shadow-xs"
                  : "border-line-strong bg-surface text-ink-muted hover:border-navy-900 hover:text-navy-900",
              )}
            >
              <span>{t.label}</span>
              <span className={cn("num rounded-full px-1.5 py-0.5 text-[10px]", active ? "bg-yellow-400 text-navy-900" : "bg-neutral-100 text-neutral-700")}>
                {countFor(t.key)}
              </span>
            </button>
          );
        })}
      </div>

      {/* البحث + طريقة الدفع */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          aria-label="بحث في الطلبات"
          placeholder="ابحث برقم الطلب (#101) أو الموبايل أو الاسم…"
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1); }}
          className={inp + " w-full sm:w-80"}
        />
        <select
          aria-label="طريقة الدفع"
          value={payMethod}
          onChange={(e) => { setPayMethod(e.target.value); setPage(1); }}
          className={inp + " w-full sm:w-44"}
        >
          <option value="">كل طرق الدفع</option>
          <option value="cod">الدفع عند الاستلام</option>
          <option value="instapay">إنستا باي</option>
          <option value="vodafone_cash">فودافون كاش</option>
        </select>
      </div>

      <Err msg={list.error} />

      <div className={cn("grid gap-5", open ? "lg:grid-cols-[minmax(0,1fr)_27rem]" : "")}>
        {/* الجدول على الديسكتوب / الكروت على الموبايل */}
        <div className="min-w-0">
          {!rows ? (
            <div className="skeleton h-64 rounded-2xl" aria-busy />
          ) : rows.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 p-10 text-center text-sm text-ink-muted">
              مفيش طلبات مطابقة للبحث أو الفلتر الحالي
            </p>
          ) : (
            <>
              <div className="hidden overflow-x-auto rounded-2xl border border-line bg-surface shadow-xs md:block">
                <table className="w-full text-sm">
                  <thead className="bg-surface-muted text-xs text-ink-muted">
                    <tr className="border-b border-line">
                      <th className="px-4 py-3 text-start font-bold">الطلب</th>
                      <th className="px-4 py-3 text-start font-bold">العميل</th>
                      <th className="px-4 py-3 text-start font-bold">الدفع</th>
                      <th className="px-4 py-3 text-start font-bold">الحالة</th>
                      <th className="px-4 py-3 text-end font-bold">الإجمالي</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((o) => {
                      const sel = open === o.id;
                      return (
                        <tr
                          key={o.id}
                          onClick={() => setOpen(o.id)}
                          tabIndex={0}
                          onKeyDown={(e) => e.key === "Enter" && setOpen(o.id)}
                          className={cn(
                            "cursor-pointer border-t border-line/80 transition-colors",
                            sel ? "bg-yellow-50/90" : "hover:bg-surface-muted/70",
                          )}
                        >
                          <td className="px-4 py-3">
                            <div className="num font-display font-black text-navy-900">#{o.number}</div>
                            <div className="num text-[11px] text-ink-muted">{dateTimeAr(o.created_at)}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-ink">{o.customer_name || "عميل Arabia Store"}</div>
                            <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
                              <span dir="ltr" className="num">{o.phone}</span>
                              {o.governorate && <span>· {o.governorate}</span>}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <PaymentMethodBadge method={o.payment_method} />
                              {o.pending_proofs > 0 && (
                                <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-[10px] font-black text-navy-900">تحويل معلّق</span>
                              )}
                              {o.approved_proofs > 0 && o.pending_proofs === 0 && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-success-bg px-1.5 py-0.5 text-[10px] font-bold text-success-fg">
                                  <IconCheck size={10} /> مؤكد
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                          <td className="px-4 py-3 text-end">
                            <div className="price font-black text-navy-900">{egp(o.total)}</div>
                            <div className="num text-[11px] text-ink-muted">{o.items_count} قطعة</div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="space-y-3 md:hidden">
                {rows.map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      onClick={() => setOpen(o.id)}
                      className={cn(
                        "w-full rounded-2xl border bg-surface p-4 text-start shadow-xs transition-colors",
                        open === o.id ? "border-navy-900 bg-yellow-50" : "border-line",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="num font-display text-base font-black text-navy-900">#{o.number}</span>
                          <span className="ms-2 text-xs text-ink-muted">{o.customer_name || o.phone}</span>
                        </div>
                        <OrderStatusBadge status={o.status} />
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <PaymentMethodBadge method={o.payment_method} />
                          {o.pending_proofs > 0 && <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-[10px] font-black text-navy-900">تحويل معلّق</span>}
                        </div>
                        <span className="price font-black text-navy-900">{egp(o.total)}</span>
                      </div>
                      <div className="num mt-2 text-[11px] text-ink-muted">{dateTimeAr(o.created_at)}{o.governorate ? ` · ${o.governorate}` : ""}</div>
                    </button>
                  </li>
                ))}
              </ul>
              <PaginationBar
                page={page}
                total={list.data?.count}
                pageSize={ORDERS_PAGE_SIZE}
                onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              />
            </>
          )}
        </div>

        {/* تفاصيل الطلب — ديسكتوب */}
        {open && (
          <aside className="hidden lg:block">
            <div className="sticky top-6 max-h-[calc(100dvh-3rem)] overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-card">
              {det.data ? (
                <OrderDetailPanel
                  d={det.data}
                  err={err}
                  busy={busy}
                  onMove={(to) => move(det.data!.id, to)}
                  onApproveProof={approveProof}
                  onRejectProof={rejectProof}
                  onClose={() => setOpen(null)}
                />
              ) : (
                <div className="skeleton h-80 rounded-xl" />
              )}
            </div>
          </aside>
        )}
      </div>

      {/* تفاصيل الطلب — موبايل / تابلت */}
      <div className="lg:hidden">
        <Sheet open={!!open} onClose={() => setOpen(null)} title={det.data ? `أوردر #${det.data.number}` : "تفاصيل الطلب"}>
          {det.data ? (
            <OrderDetailPanel
              d={det.data}
              err={err}
              busy={busy}
              onMove={(to) => move(det.data!.id, to)}
              onApproveProof={approveProof}
              onRejectProof={rejectProof}
            />
          ) : (
            <div className="skeleton h-72 rounded-xl" />
          )}
        </Sheet>
      </div>
    </div>
  );
}

export default function Orders() {
  return (
    <Suspense fallback={<div className="skeleton h-80 rounded-2xl" />}>
      <OrdersContent />
    </Suspense>
  );
}
