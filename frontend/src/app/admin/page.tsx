"use client";
import Link from "next/link";
import { Err, Title } from "@/components/admin/ui";
import {
  KpiCard,
  ORDER_STEPS,
  OrderStatusBadge,
  PAYMENT_METHOD_META,
  PaymentMethodBadge,
  ProofReviewCard,
  type ProofItem,
} from "@/components/admin/workflow";
import { IconCash, IconChevronLeft, IconShield, IconTruck } from "@/components/ui";
import { useAdminData } from "@/hooks/useAdmin";
import { dateTimeAr, egp } from "@/lib/format";

type OverviewData = {
  counts: {
    by_status: Record<string, number>;
    total_orders: number;
    pending_payments: number;
    low_stock: number;
    today_orders: number;
    today_revenue: string | number;
    active_promotions: number;
  };
  recent_orders: {
    id: number; number: number; status: string; payment_method: string; total: string | number;
    phone: string; customer_name: string; governorate: string; pending_proofs: number; created_at: string;
  }[];
  pending_proofs: ProofItem[];
};

export default function AdminHome() {
  const { data, error } = useAdminData<OverviewData>("/admin/api/overview");
  const c = data?.counts;

  return (
    <div className="space-y-6">
      <Title
        right={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/payments"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-yellow-400 px-4 text-sm font-black text-navy-900 shadow-xs transition-colors hover:bg-yellow-300"
            >
              مراجعة المدفوعات
              {c && c.pending_payments > 0 && <span className="num rounded-full bg-navy-900 px-2 py-0.5 text-[11px] text-yellow-300">{c.pending_payments}</span>}
            </Link>
            <Link
              href="/admin/orders"
              className="inline-flex h-10 items-center rounded-full border border-line-strong bg-surface px-4 text-sm font-bold text-navy-900 transition-colors hover:border-navy-900"
            >
              كل الطلبات
            </Link>
          </div>
        }
      >
        لوحة المتابعة اليومية
      </Title>

      <Err msg={error} />

      {/* مؤشرات الأداء */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          tone="navy"
          label="مبيعات اليوم"
          value={c ? egp(c.today_revenue) : "—"}
          hint={c ? `${c.today_orders} طلب جديد اليوم` : undefined}
          icon={<IconCash size={20} />}
          href="/admin/reports"
        />
        <KpiCard
          tone={c && c.pending_payments > 0 ? "accent" : "plain"}
          label="تحويلات بانتظار المراجعة"
          value={c ? c.pending_payments : "—"}
          hint="اضغط لمراجعة الصور وتأكيد الدفع"
          icon={<IconShield size={20} />}
          href="/admin/payments"
        />
        <KpiCard
          tone={c && (c.by_status.paid || 0) > 0 ? "warning" : "plain"}
          label="مدفوع وجاهز للتجهيز"
          value={c ? (c.by_status.paid || 0) + (c.by_status.ready || 0) : "—"}
          hint={c ? `${c.by_status.paid || 0} مدفوع · ${c.by_status.ready || 0} جاهز للشحن` : undefined}
          icon={<IconTruck size={20} />}
          href="/admin/orders?status=paid"
        />
        <KpiCard
          label="مخزون منخفض"
          value={c ? c.low_stock : "—"}
          hint={c ? `${c.total_orders} إجمالي الطلبات` : undefined}
          href="/admin/inventory"
        />
      </div>

      {/* دليل واضح لدورة الطلب والدفع */}
      <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-black text-navy-900">كيف تسير عملية الطلب والدفع؟</h2>
            <p className="text-xs text-ink-muted">ملخص سريع للخطوات من لحظة إنشاء الطلب وحتى التسليم وخصم المخزون</p>
          </div>
        </div>
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ORDER_STEPS.map((s, idx) => {
            const count = c?.by_status?.[s.key] ?? 0;
            return (
              <li key={s.key}>
                <Link
                  href={`/admin/orders?status=${s.key}`}
                  className="group flex h-full flex-col rounded-xl border border-line bg-surface-muted/70 p-3.5 transition-all hover:border-navy-900 hover:bg-white hover:shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="num grid h-7 w-7 place-items-center rounded-full bg-navy-900 text-xs font-black text-yellow-400">
                      {idx + 1}
                    </span>
                    <span className="num rounded-full bg-white px-2.5 py-0.5 text-xs font-black text-navy-900 ring-1 ring-inset ring-line">
                      {count}
                    </span>
                  </div>
                  <div className="mt-2.5 text-sm font-black text-navy-900 group-hover:text-navy-700">{s.label}</div>
                  <p className="mt-1 text-caption leading-snug text-ink-muted">{s.desc}</p>
                </Link>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        {/* أحدث الطلبات */}
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-black text-navy-900">أحدث الطلبات</h2>
            <Link href="/admin/orders" className="inline-flex items-center gap-1 text-xs font-bold text-navy-900 hover:underline">
              عرض الكل <IconChevronLeft size={14} />
            </Link>
          </div>
          {!data ? (
            <div className="skeleton h-48 rounded-xl" />
          ) : data.recent_orders.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line-strong p-6 text-center text-sm text-ink-muted">مفيش طلبات لسه</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.recent_orders.map((o) => (
                <li key={o.id}>
                  <Link
                    href={`/admin/orders?order=${o.id}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 transition-colors hover:bg-surface-muted/60"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="num font-display font-black text-navy-900">#{o.number}</span>
                        <OrderStatusBadge status={o.status} />
                        {o.pending_proofs > 0 && (
                          <span className="rounded-full bg-yellow-400 px-2 py-0.5 text-[10px] font-black text-navy-900">
                            تحويل معلّق
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                        <span>{o.customer_name || o.phone}</span>
                        {o.governorate && <span>· {o.governorate}</span>}
                        <span>· {PAYMENT_METHOD_META[o.payment_method]?.label ?? o.payment_method}</span>
                        <span className="num">· {dateTimeAr(o.created_at)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="price font-black text-navy-900">{egp(o.total)}</span>
                      <IconChevronLeft size={16} className="text-neutral-400" />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* تحويلات بانتظار المراجعة */}
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-black text-navy-900">تحويلات تحتاج مراجعة</h2>
            <Link href="/admin/payments" className="inline-flex items-center gap-1 text-xs font-bold text-navy-900 hover:underline">
              صفحة المدفوعات <IconChevronLeft size={14} />
            </Link>
          </div>
          {!data ? (
            <div className="skeleton h-48 rounded-xl" />
          ) : data.pending_proofs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line-strong bg-surface-muted/50 p-8 text-center">
              <div className="text-sm font-bold text-navy-900">كل التحويلات متراجعة ✓</div>
              <p className="mt-1 text-xs text-ink-muted">أول ما عميل يرفع صورة تحويل إنستا باي أو فودافون كاش هتظهر هنا.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.pending_proofs.map((p) => (
                <ProofReviewCard key={p.id} proof={p} compact showOrderLink />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
