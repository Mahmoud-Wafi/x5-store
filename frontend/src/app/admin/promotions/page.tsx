"use client";
import Link from "next/link";
import { useState } from "react";
import { Badge, Btn, Err, Title } from "@/components/admin/ui";
import { send, useAdminData } from "@/hooks/useAdmin";

const T: Record<string, string> = { percentage: "نسبة", fixed_amount: "مبلغ", bundle: "باندل", buy_x_get_y: "X وY" };

export default function Promotions() {
  const [state, setState] = useState("");
  const list = useAdminData<any[]>(`/admin/api/promotions/?state=${state}`);
  const now = Date.now();
  return (
    <div>
      <Title right={<Link href="/admin/promotions/new" className="rounded bg-brand-yellow px-4 py-2 text-sm font-bold text-brand-navy">+ عرض</Link>}>العروض</Title>
      <div className="mb-3 flex gap-2">{[["", "الكل"], ["active", "النشط"], ["ended", "المنتهي"]].map(([k, v]) => <Btn key={k} kind={state === k ? "primary" : "ghost"} onClick={() => setState(k)}>{v}</Btn>)}</div>
      <Err msg={list.error} />
      <table className="w-full text-sm">
        <thead><tr className="text-right text-gray-500"><th>العرض</th><th>النوع</th><th>النطاق</th><th>الفترة</th><th>استخدامات</th><th>حالة</th><th /></tr></thead>
        <tbody>{list.data?.map((p) => {
          const live = p.is_active && new Date(p.start_at).getTime() <= now && new Date(p.end_at).getTime() >= now;
          return (<tr key={p.id} className="border-t">
            <td className="py-2">{p.name}</td><td>{T[p.type]} {p.type === "percentage" ? `${Number(p.value)}%` : p.type === "bundle" ? `${p.bundle_qty}/${p.bundle_pay}` : ""}</td>
            <td>{p.scope}</td><td className="text-xs">{new Date(p.start_at).toLocaleDateString("ar-EG")} → {new Date(p.end_at).toLocaleDateString("ar-EG")}</td>
            <td>{p.used_count}{p.max_uses ? `/${p.max_uses}` : ""}</td><td>{live ? <Badge tone="green">شغّال</Badge> : <Badge>متوقف/منتهي</Badge>}</td>
            <td className="space-x-2 space-x-reverse"><Link className="underline" href={`/admin/promotions/${p.id}`}>تعديل</Link>
              <button className="text-red-600" onClick={() => confirm("حذف العرض؟") && send(`/admin/api/promotions/${p.id}/`, "DELETE").then(list.reload).catch((e) => alert(e.message))}>حذف</button></td>
          </tr>);
        })}</tbody>
      </table>
    </div>
  );
}
