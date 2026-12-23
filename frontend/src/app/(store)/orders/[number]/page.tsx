"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api";
import { egp } from "@/lib/format";

const STATUS: Record<string, string> = {
  pending: "بانتظار الدفع/التأكيد", paid: "تم تأكيد الدفع", ready: "جاهز للشحن",
  shipped: "اتشحن", delivered: "اتسلم", cancelled: "ملغي", returned: "مرتجع",
};

export default function OrderPage({ params }: { params: { number: string } }) {
  const [o, setO] = useState<any>(null);
  const [file, setFile] = useState<File | null>(null);
  const [ref, setRef] = useState("");
  const [msg, setMsg] = useState("");
  const load = () => api(`/api/orders/${params.number}`).then(setO).catch(() => setO(false));
  useEffect(() => { load(); }, [params.number]);

  async function upload() {
    if (!file) return setMsg("اختار صورة التحويل");
    const fd = new FormData();
    fd.append("image", file);
    fd.append("reference_no", ref);
    fd.append("amount_claimed", o.deposit_amount > 0 ? o.deposit_amount : o.total);
    try {
      await api(`/api/orders/${params.number}/proof`, { method: "POST", body: fd });
      setMsg("وصلتنا صورة التحويل، هنراجعها ونأكد على واتساب.");
    } catch (e: any) { setMsg(e.message); }
  }

  if (o === false) return <p>الأوردر مش موجود.</p>;
  if (!o) return <p>...</p>;
  const needsProof = o.status === "pending" && o.payment_method !== "cod";
  return (
    <div className="max-w-xl space-y-3">
      <h1 className="text-xl">أوردر #{o.number} — {STATUS[o.status] ?? o.status}</h1>
      {Number(o.deposit_amount) > 0 && <p className="rounded bg-brand-yellow/30 p-3">العربون المطلوب: <b>{egp(o.deposit_amount)}</b> (بيتخصم من الفاتورة)</p>}
      <p>الإجمالي: {egp(o.total)}</p>
      <ul className="list-disc pr-5">{o.items.map((i: any, n: number) => <li key={n}>{i.name} ({i.variant}) × {i.qty}{i.is_gift ? " 🎁 هدية" : ""}</li>)}</ul>
      {needsProof && (
        <div className="space-y-2 rounded border p-3">
          <h2 className="font-bold">ارفع صورة التحويل</h2>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <input placeholder="رقم العملية (اختياري)" value={ref} onChange={(e) => setRef(e.target.value)} className="w-full rounded border p-2" />
          <Button onClick={upload}>إرسال</Button>
          {msg && <p className="text-sm">{msg}</p>}
        </div>
      )}
    </div>
  );
}
