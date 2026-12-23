"use client";
import Link from "next/link";
import { Badge, Err, Title } from "@/components/admin/ui";
import { send, useAdminData } from "@/hooks/useAdmin";

export default function Banners() {
  const list = useAdminData<any[]>("/admin/api/banners/");
  return (
    <div>
      <Title right={<Link href="/admin/banners/new" className="rounded bg-brand-yellow px-4 py-2 text-sm font-bold text-brand-navy">+ بانر</Link>}>بانرات الهيرو</Title>
      <Err msg={list.error} />
      <table className="w-full text-sm">
        <thead><tr className="text-right text-gray-500"><th>العنوان</th><th>المصدر</th><th>ترتيب</th><th>حالة</th><th /></tr></thead>
        <tbody>{list.data?.map((b) => (
          <tr key={b.id} className="border-t"><td className="py-2">{b.title}</td><td>{b.source}</td><td>{b.sort}</td>
            <td>{b.is_active ? <Badge tone="green">شغّال</Badge> : <Badge>متوقف</Badge>}</td>
            <td className="space-x-2 space-x-reverse"><Link href={`/admin/banners/${b.id}`} className="underline">تعديل</Link>
              <button className="text-red-600" onClick={() => confirm("حذف؟") && send(`/admin/api/banners/${b.id}/`, "DELETE").then(list.reload)}>حذف</button></td></tr>))}</tbody>
      </table>
    </div>
  );
}
