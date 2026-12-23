"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Badge, Btn, Err, Title, inp } from "@/components/admin/ui";
import { api } from "@/lib/api";
import { useAdminData } from "@/hooks/useAdmin";
import { egp } from "@/lib/format";

export default function Products() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const list = useAdminData<any>(`/admin/api/products/?q=${encodeURIComponent(q)}&page=${page}`);
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  async function importCsv(f: File) {
    const fd = new FormData();
    fd.append("file", f);
    try {
      const r: any = await api("/admin/api/products/import", { method: "POST", body: fd });
      setMsg(`اتضاف ${r.created} · اتحدّث ${r.updated}${r.errors.length ? ` · أخطاء: ${r.errors.map((e: any) => `صف ${e.row}: ${e.error}`).join(" | ")}` : ""}`);
      list.reload();
    } catch (e: any) { setMsg(e.message); }
  }
  return (
    <div>
      <Title right={<div className="flex gap-2">
        <input ref={file} type="file" accept=".csv" hidden onChange={(e) => e.target.files?.[0] && importCsv(e.target.files[0])} />
        <Btn kind="ghost" onClick={() => file.current?.click()}>استيراد CSV</Btn>
        <Link href="/admin/products/new" className="rounded bg-brand-yellow px-4 py-2 text-sm font-bold text-brand-navy">+ منتج</Link>
      </div>}>المنتجات</Title>
      <p className="mb-2 text-xs text-gray-500">أعمدة الـCSV: name, collection, color, size, stock, price</p>
      {msg && <p className="mb-2 rounded bg-gray-50 p-2 text-sm">{msg}</p>}
      <input placeholder="بحث" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className={inp + " mb-3 max-w-xs"} />
      <Err msg={list.error} />
      <table className="w-full text-sm">
        <thead><tr className="text-right text-gray-500"><th>المنتج</th><th>السعر</th><th>قطع</th><th>الحالة</th><th /></tr></thead>
        <tbody>{list.data?.results.map((p: any) => (
          <tr key={p.id} className="border-t">
            <td className="py-2">{p.name_ar}</td>
            <td>{egp(p.base_price)}{p.sale_price && <span className="mr-1 text-xs text-green-700">({egp(p.sale_price)})</span>}</td>
            <td>{p.variants.reduce((a: number, v: any) => a + v.available, 0)}</td>
            <td>{p.is_active ? <Badge tone="green">ظاهر</Badge> : <Badge>مخفي</Badge>}</td>
            <td><Link href={`/admin/products/${p.id}`} className="underline">تعديل</Link></td>
          </tr>))}</tbody>
      </table>
      <div className="mt-3 flex gap-2">
        <Btn kind="ghost" disabled={!list.data?.previous} onClick={() => setPage(page - 1)}>السابق</Btn>
        <Btn kind="ghost" disabled={!list.data?.next} onClick={() => setPage(page + 1)}>التالي</Btn>
      </div>
    </div>
  );
}
