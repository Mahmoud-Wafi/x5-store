"use client";
import { useState } from "react";
import { PageEnter } from "@/components/motion";
import { Badge, Breadcrumbs, Button, Container, Field, IconCheck, Input } from "@/components/ui";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { dateTimeAr, egp } from "@/lib/format";

type TrackedOrder = {
  number: number;
  status: string;
  total: string;
  payment_method: string;
  deposit_amount: string;
  amount_due_on_delivery: string;
  tracking_no: string;
  created_at: string;
  items_count: number;
  timeline: { to: string; at: string }[];
};

const STEPS = [
  { id: "pending", label: "تم استلام الطلب" },
  { id: "paid", label: "تم تأكيد الدفع" },
  { id: "ready", label: "جاهز للشحن" },
  { id: "shipped", label: "خرج للتوصيل" },
  { id: "delivered", label: "تم التسليم" },
];

export default function TrackPage() {
  const [num, setNum] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setOrder(null);
    if (!num.trim() || !phone.trim()) {
      setErr("اكتب رقم الطلب ورقم الموبايل");
      return;
    }
    setBusy(true);
    try {
      const res = await api<TrackedOrder>("/api/track", {
        method: "POST",
        body: JSON.stringify({ number: num.trim(), phone: phone.trim() }),
      });
      setOrder(res);
    } catch (x: any) {
      setErr(x.message || "لم نجد طلبًا مطابقًا");
    } finally {
      setBusy(false);
    }
  }

  const cur = order ? Math.max(0, STEPS.findIndex((s) => s.id === order.status)) : 0;

  return (
    <PageEnter>
      <Container narrow className="py-8 md:py-12">
        <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, { label: "تتبع الطلب" }]} />
        <div className="mx-auto max-w-xl">
          <h1 className="mb-2 font-display text-3xl font-black">تتبع طلبك</h1>
          <p className="mb-6 text-sm text-ink-muted">اكتب رقم الطلب ورقم الموبايل المسجّل بيه عشان تعرف حالته فورًا.</p>

          <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-line bg-surface p-6 shadow-xs">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="رقم الطلب" required>
                <Input value={num} onChange={(e) => setNum(e.target.value)} placeholder="مثال: 1001" dir="ltr" className="text-start" />
              </Field>
              <Field label="رقم الموبايل" required>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" dir="ltr" className="text-start" />
              </Field>
            </div>
            {err && <p role="alert" className="rounded-lg bg-danger-bg p-3 text-sm text-danger-fg">{err}</p>}
            <Button type="submit" size="lg" fullWidth loading={busy}>عرض حالة الطلب</Button>
          </form>

          {order && (
            <div className="mt-6 space-y-5 rounded-2xl border border-line bg-surface p-6 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-black">طلب <span className="num">#{order.number}</span></h2>
                <span className="price font-black text-navy-900">{egp(order.total)}</span>
              </div>

              {order.status === "cancelled" || order.status === "returned" ? (
                <Badge tone="danger" className="!px-3 !py-1.5 !text-sm">
                  {order.status === "cancelled" ? "الطلب ملغي" : "الطلب مرتجع"}
                </Badge>
              ) : (
                <ol className="flex flex-col gap-3 sm:grid sm:grid-cols-5 sm:gap-1">
                  {STEPS.map((s, i) => {
                    const done = i < cur;
                    const now = i === cur;
                    return (
                      <li key={s.id} className="relative flex items-center gap-3 sm:flex-col sm:gap-0 sm:text-center">
                        {i > 0 && <span aria-hidden className={cn("absolute end-1/2 top-4 hidden h-0.5 w-full sm:block", i <= cur ? "bg-navy-900" : "bg-neutral-200")} />}
                        <span className={cn("relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 text-xs font-bold", done ? "border-navy-900 bg-navy-900 text-white" : now ? "border-yellow-400 bg-yellow-400 text-navy-900" : "border-neutral-300 bg-white text-neutral-400")}>
                          {done ? <IconCheck size={15} /> : <span className="num">{i + 1}</span>}
                        </span>
                        <span className={cn("text-xs font-bold sm:mt-2", now || done ? "text-ink" : "text-neutral-400")}>{s.label}</span>
                      </li>
                    );
                  })}
                </ol>
              )}

              <div className="grid grid-cols-2 gap-3 rounded-xl bg-surface-muted p-4 text-xs">
                <div><div className="text-ink-muted">عدد القطع</div><div className="num font-bold">{order.items_count}</div></div>
                <div><div className="text-ink-muted">المتبقي عند الاستلام</div><div className="price font-bold">{egp(order.amount_due_on_delivery)}</div></div>
                {order.tracking_no && <div className="col-span-2"><div className="text-ink-muted">رقم التتبع</div><div dir="ltr" className="font-mono font-bold">{order.tracking_no}</div></div>}
                <div className="col-span-2"><div className="text-ink-muted">تاريخ الطلب</div><div className="num font-medium">{dateTimeAr(order.created_at)}</div></div>
              </div>
            </div>
          )}
        </div>
      </Container>
    </PageEnter>
  );
}

