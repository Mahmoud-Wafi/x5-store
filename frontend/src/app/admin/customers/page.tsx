"use client";
import { useState } from "react";
import { Badge, Err, Title, inp } from "@/components/admin/ui";
import { useAdminData } from "@/hooks/useAdmin";
import { egp } from "@/lib/format";

export default function Customers() {
  const [q, setQ] = useState("");
  const list = useAdminData<any[]>(`/admin/api/customers?q=${encodeURIComponent(q)}`);
  return (
    <div>
      <Title>العملاء</Title>
      <input placeholder="بحث بالموبايل أو الاسم" value={q} onChange={(e) => setQ(e.target.value)} className={inp + " mb-3 max-w-xs"} />
      <Err msg={list.error} />
      <table className="w-full text-sm">
        <thead><tr className="text-right text-gray-500"><th>الموبايل</th><th>الاسم</th><th>أوردرات مكتملة</th><th>إجمالي الشراء</th><th>الحالة</th></tr></thead>
        <tbody>{list.data?.map((c) => (
          <tr key={c.id} className="border-t"><td className="py-2" dir="ltr">{c.phone}</td><td>{c.name || "—"}</td><td>{c.orders_completed_count}</td><td>{egp(c.spent)}</td>
            <td>{c.orders_completed_count === 0 ? <Badge tone="yellow">جديد (عربون)</Badge> : <Badge tone="green">قديم</Badge>}</td></tr>))}</tbody>
      </table>
    </div>
  );
}
