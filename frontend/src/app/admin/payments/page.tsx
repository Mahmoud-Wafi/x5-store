"use client";
import { useState } from "react";
import { Btn, Err, Title } from "@/components/admin/ui";
import { send, useAdminData } from "@/hooks/useAdmin";
import { egp } from "@/lib/format";

const wa = (phone: string, text: string) => `https://wa.me/${phone.replace("+", "")}?text=${encodeURIComponent(text)}`;

export default function Payments() {
  const q = useAdminData<any[]>("/admin/api/payments?status=pending");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<number | null>(null);

  async function confirm(p: any) {
    setBusy(p.id); setErr("");
    try {
      await send(`/admin/api/orders/${p.order_id}/confirm-payment`, "POST", { proof_id: p.id });
      // بعد التأكيد بنفتح واتساب برسالة جاهزة
      window.open(wa(p.phone, `أهلاً بيك 👋 تم تأكيد دفع أوردر #${p.order_number} ✅ هنجهزه ونبلغك أول ما يتشحن. شكرًا لثقتك في X5.`), "_blank");
      q.reload();
    } catch (e: any) { setErr(e.message); } finally { setBusy(null); }
  }
  async function reject(p: any) {
    const reason = prompt("سبب الرفض؟ (هيتبعت للعميل)");
    if (!reason) return;
    setBusy(p.id); setErr("");
    try {
      await send(`/admin/api/orders/${p.order_id}/reject-payment`, "POST", { proof_id: p.id, reason });
      window.open(wa(p.phone, `بخصوص أوردر #${p.order_number}: مقدرناش نأكد التحويل. السبب: ${reason}. ممكن تبعت صورة تانية من صفحة الأوردر؟`), "_blank");
      q.reload();
    } catch (e: any) { setErr(e.message); } finally { setBusy(null); }
  }
  return (
    <div>
      <Title>المدفوعات (الأقدم الأول) — {q.data?.length ?? 0} في الانتظار</Title>
      <Err msg={err || q.error} />
      <div className="grid gap-4 md:grid-cols-2">
        {q.data?.map((p) => (
          <div key={p.id} className="space-y-2 rounded border p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <a href={p.image} target="_blank" rel="noreferrer"><img src={p.image} alt="صورة التحويل" className="max-h-[480px] w-full rounded object-contain bg-gray-50" /></a>
            <div className="text-sm">
              <div className="font-bold">أوردر #{p.order_number} — <span dir="ltr">{p.phone}</span></div>
              <div>المطلوب: {egp(p.deposit > 0 ? p.deposit : p.total)} · المدّعى: {p.amount_claimed ? egp(p.amount_claimed) : "—"}</div>
              {p.reference && <div>رقم العملية: {p.reference}</div>}
              <div className="text-gray-500">{new Date(p.uploaded_at).toLocaleString("ar-EG")}</div>
            </div>
            <div className="flex gap-2">
              <Btn disabled={busy === p.id} onClick={() => confirm(p)}>تأكيد</Btn>
              <Btn kind="danger" disabled={busy === p.id} onClick={() => reject(p)}>رفض</Btn>
            </div>
          </div>))}
      </div>
      {q.data?.length === 0 && <p className="text-gray-500">مفيش تحويلات معلّقة 🎉</p>}
    </div>
  );
}
