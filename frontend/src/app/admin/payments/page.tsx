"use client";
import { useState } from "react";
import { Btn, Err, Title, useDialogs } from "@/components/admin/ui";
import { useToast } from "@/components/ui";
import { send, useAdminData } from "@/hooks/useAdmin";
import { egp } from "@/lib/format";

const wa = (phone: string, text: string) => `https://wa.me/${phone.replace("+", "")}?text=${encodeURIComponent(text)}`;

export default function Payments() {
  const q = useAdminData<any[]>("/admin/api/payments?status=pending");
  const [busy, setBusy] = useState<number | null>(null);
  const toast = useToast();
  const { confirm, prompt } = useDialogs();

  async function approve(p: any) {
    if (!(await confirm({ title: `تأكيد دفع أوردر #${p.order_number}؟`, message: `المطلوب ${egp(p.deposit > 0 ? p.deposit : p.total)}. اتأكد إن الصورة والمبلغ مظبوطين.`, confirmLabel: "تأكيد الدفع" }))) return;
    setBusy(p.id);
    try {
      await send(`/admin/api/orders/${p.order_id}/confirm-payment`, "POST", { proof_id: p.id });
      toast.success(`اتأكد دفع أوردر #${p.order_number}`);
      // بعد التأكيد بنفتح واتساب برسالة جاهزة
      window.open(wa(p.phone, `أهلاً بيك 👋 تم تأكيد دفع أوردر #${p.order_number} ✅ هنجهزه ونبلغك أول ما يتشحن. شكرًا لثقتك في X5.`), "_blank");
      q.reload();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(null); }
  }
  async function reject(p: any) {
    const reason = await prompt({ title: `رفض تحويل أوردر #${p.order_number}`, label: "سبب الرفض", hint: "السبب هيتبعت للعميل على واتساب", required: true, multiline: true, confirmLabel: "رفض التحويل" });
    if (!reason) return;
    setBusy(p.id);
    try {
      await send(`/admin/api/orders/${p.order_id}/reject-payment`, "POST", { proof_id: p.id, reason });
      toast.info("اتسجّل الرفض");
      window.open(wa(p.phone, `بخصوص أوردر #${p.order_number}: مقدرناش نأكد التحويل. السبب: ${reason}. ممكن تبعت صورة تانية من صفحة الأوردر؟`), "_blank");
      q.reload();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(null); }
  }
  return (
    <div>
      <Title>المدفوعات (الأقدم الأول) — {q.data?.length ?? 0} في الانتظار</Title>
      <Err msg={q.error} />
      <div className="grid gap-4 md:grid-cols-2">
        {q.data?.map((p) => (
          <div key={p.id} className="space-y-2 rounded-xs border border-line p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <a href={p.image} target="_blank" rel="noreferrer"><img src={p.image} alt="صورة التحويل" className="max-h-[480px] w-full rounded-xs bg-neutral-50 object-contain" /></a>
            <div className="text-sm">
              <div className="font-bold">أوردر #{p.order_number} — <span dir="ltr">{p.phone}</span></div>
              <div>المطلوب: {egp(p.deposit > 0 ? p.deposit : p.total)} · المدّعى: {p.amount_claimed ? egp(p.amount_claimed) : "—"}</div>
              {p.reference && <div>رقم العملية: {p.reference}</div>}
              <div className="text-ink-muted">{new Date(p.uploaded_at).toLocaleString("ar-EG")}</div>
            </div>
            <div className="flex gap-2">
              <Btn disabled={busy === p.id} onClick={() => approve(p)}>تأكيد</Btn>
              <Btn kind="danger" disabled={busy === p.id} onClick={() => reject(p)}>رفض</Btn>
            </div>
          </div>))}
      </div>
      {q.data?.length === 0 && <p className="rounded-xs border border-dashed border-line-strong p-6 text-center text-ink-muted">مفيش تحويلات معلّقة 🎉</p>}
    </div>
  );
}
