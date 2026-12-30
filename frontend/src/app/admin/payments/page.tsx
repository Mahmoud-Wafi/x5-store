"use client";
import Link from "next/link";
import { useState } from "react";
import { Err, Title, useDialogs } from "@/components/admin/ui";
import {
  ProofReviewCard,
  adminWaLink,
  approvedWaMsg,
  rejectedWaMsg,
  type ProofItem,
} from "@/components/admin/workflow";
import { IconCheck, IconWhatsapp, PaginationBar, useToast } from "@/components/ui";
import { send, useAdminData } from "@/hooks/useAdmin";
import { cn } from "@/lib/cn";
import { egp } from "@/lib/format";

type QueueRes = {
  counts: { pending: number; approved: number; rejected: number };
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  results: ProofItem[];
};

const PAYMENTS_PAGE_SIZE = 12;

const TABS: { key: "pending" | "approved" | "rejected"; label: string }[] = [
  { key: "pending", label: "في الانتظار" },
  { key: "approved", label: "مقبولة" },
  { key: "rejected", label: "مرفوضة" },
];

type LastAction = { kind: "approved" | "rejected"; orderNumber: number; orderId: number; phone: string; reason?: string };

export default function Payments() {
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending");
  const [page, setPage] = useState(1);
  const q = useAdminData<QueueRes>(`/admin/api/payments?status=${tab}&with_counts=1&page=${page}&page_size=${PAYMENTS_PAGE_SIZE}`);
  const [busy, setBusy] = useState<number | null>(null);
  const [last, setLast] = useState<LastAction | null>(null);
  const toast = useToast();
  const { confirm, prompt } = useDialogs();

  async function approve(p: ProofItem) {
    const expected = Number(p.deposit) > 0 ? p.deposit : p.total;
    const ok = await confirm({
      title: `تأكيد دفع أوردر #${p.order_number}؟`,
      message: `المبلغ المطلوب: ${egp(expected)}.\n\nاللي هيحصل بعد التأكيد:\n1) الإيصال يتسجّل كـ «مقبول» باسمك.\n2) حالة الطلب تتحول تلقائيًا من «بانتظار» إلى «مدفوع».\n3) تقدر بعدها تجهز وتشحن الطلب من صفحة الطلبات.`,
      confirmLabel: "تأكيد الدفع",
    });
    if (!ok) return;
    setBusy(p.id);
    try {
      await send(`/admin/api/orders/${p.order_id}/confirm-payment`, "POST", { proof_id: p.id });
      toast.success(`اتأكد دفع أوردر #${p.order_number} واتنقل لمرحلة «مدفوع»`);
      setLast({ kind: "approved", orderNumber: p.order_number, orderId: p.order_id, phone: p.phone });
      q.reload();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  }

  async function reject(p: ProofItem) {
    const reason = await prompt({
      title: `رفض تحويل أوردر #${p.order_number}`,
      label: "سبب الرفض",
      hint: "السبب بيتسجل في سجل الطلب وبيظهر في تبويب «مرفوضة» وتقدر تبعته للعميل واتساب",
      required: true,
      multiline: true,
      confirmLabel: "تأكيد الرفض",
    });
    if (!reason) return;
    setBusy(p.id);
    try {
      await send(`/admin/api/orders/${p.order_id}/reject-payment`, "POST", { proof_id: p.id, reason });
      toast.info(`تم رفض التحويل لأوردر #${p.order_number}`);
      setLast({ kind: "rejected", orderNumber: p.order_number, orderId: p.order_id, phone: p.phone, reason });
      q.reload();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  }

  const counts = q.data?.counts ?? { pending: 0, approved: 0, rejected: 0 };
  const items = q.data?.results ?? [];

  return (
    <div className="space-y-5">
      <Title>مراجعة المدفوعات والتحويلات</Title>

      {/* شرح واضح لآلية قبول/رفض الدفع */}
      <section className="rounded-2xl border border-line bg-surface p-4 shadow-xs md:p-5">
        <div className="mb-3 text-sm font-black text-navy-900">إزاي بتتم مراجعة الدفع؟</div>
        <ol className="grid gap-3 text-xs sm:grid-cols-3">
          <li className="flex items-start gap-2.5 rounded-xl bg-surface-muted p-3">
            <span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-900 text-[11px] font-black text-yellow-400">1</span>
            <span><b className="text-ink">طابق الصورة والمبلغ:</b> اضغط تكبير على الإيصال وتأكد من المبلغ ورقم العملية.</span>
          </li>
          <li className="flex items-start gap-2.5 rounded-xl bg-surface-muted p-3">
            <span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-900 text-[11px] font-black text-yellow-400">2</span>
            <span><b className="text-ink">تأكيد أو رفض:</b> التأكيد ينقل الطلب تلقائيًا لـ <b>مدفوع</b> في الطلبات؛ والرفض يُسجّل السبب ويبقي الطلب بانتظار إيصال صحيح.</span>
          </li>
          <li className="flex items-start gap-2.5 rounded-xl bg-surface-muted p-3">
            <span className="num grid h-6 w-6 shrink-0 place-items-center rounded-full bg-navy-900 text-[11px] font-black text-yellow-400">3</span>
            <span><b className="text-ink">تابع مع العميل والشحن:</b> ابعت تأكيد واتساب اختياريًا، وكمّل التجهيز والشحن من صفحة الطلبات.</span>
          </li>
        </ol>
      </section>

      {/* بطاقة تأكيد فورية بعد آخر عملية (بدل فتح تاب واتساب فجأة) */}
      {last && (
        <div className={cn(
          "flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-sm",
          last.kind === "approved" ? "border-success/30 bg-success-bg text-success-fg" : "border-danger/30 bg-danger-bg text-danger-fg",
        )}>
          <div className="flex items-center gap-2 font-bold">
            <IconCheck size={18} />
            <span>
              {last.kind === "approved"
                ? `تم تأكيد دفع أوردر #${last.orderNumber} وتحويله لحالة «مدفوع».`
                : `تم رفض تحويل أوردر #${last.orderNumber} وحفظ السبب في سجل الطلب.`}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={adminWaLink(
                last.phone,
                last.kind === "approved"
                  ? approvedWaMsg(last.orderNumber)
                  : rejectedWaMsg(last.orderNumber, last.reason || "يرجى إعادة المحاولة"),
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-navy-900 shadow-xs hover:bg-neutral-50"
            >
              <IconWhatsapp size={14} /> إرسال رسالة واتساب للعميل
            </a>
            <Link
              href={`/admin/orders?order=${last.orderId}`}
              className="inline-flex h-9 items-center rounded-full bg-navy-900 px-3.5 text-xs font-bold text-white hover:bg-navy-700"
            >
              فتح الطلب للتجهيز
            </Link>
            <button type="button" onClick={() => setLast(null)} className="px-2 text-xs font-bold underline">إخفاء</button>
          </div>
        </div>
      )}

      {/* تبويبات: في الانتظار / مقبولة / مرفوضة */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => { setTab(t.key); setPage(1); }}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-bold transition-all",
                active
                  ? "border-navy-900 bg-navy-900 text-white shadow-xs"
                  : "border-line-strong bg-surface text-ink-muted hover:border-navy-900 hover:text-navy-900",
              )}
            >
              <span>{t.label}</span>
              <span className={cn("num rounded-full px-2 py-0.5 text-[11px]", active ? "bg-yellow-400 text-navy-900" : "bg-neutral-100 text-neutral-700")}>
                {counts[t.key]}
              </span>
            </button>
          );
        })}
      </div>

      <Err msg={q.error} />

      {!q.data ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {[0, 1].map((i) => <div key={i} className="skeleton h-60 rounded-2xl" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 p-10 text-center">
          <div className="text-sm font-bold text-navy-900">
            {tab === "pending" ? "مفيش تحويلات معلّقة دلوقتي" : tab === "approved" ? "مفيش تحويلات مقبولة لسه" : "مفيش تحويلات مرفوضة"}
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            {tab === "pending"
              ? "أي عميل يرفع صورة تحويل إنستا باي أو فودافون كاش هتظهر هنا تلقائيًا (الأقدم أولًا)."
              : "كل العمليات اللي اتراجعت محفوظة هنا للرجوع ليها في أي وقت."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {items.map((p) => (
            <ProofReviewCard
              key={p.id}
              proof={p}
              busy={busy === p.id}
              showOrderLink
              onApprove={approve}
              onReject={reject}
            />
          ))}
        </div>
      )}
      <PaginationBar
        page={page}
        total={q.data?.count}
        pageSize={PAYMENTS_PAGE_SIZE}
        onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
      />
    </div>
  );
}
