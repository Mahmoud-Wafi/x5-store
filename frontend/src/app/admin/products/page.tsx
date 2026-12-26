"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Badge, Btn, Err, ResponsiveTable, Title, inp } from "@/components/admin/ui";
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
        <Link href="/admin/products/new" className="rounded-md bg-yellow-400 px-4 py-2.5 text-sm font-bold text-navy-600">+ منتج</Link>
      </div>}>المنتجات</Title>
      <p className="mb-2 text-xs text-gray-500">أعمدة الـCSV: name, collection, color, size, stock, price</p>
      {msg && <p className="mb-2 rounded bg-gray-50 p-2 text-sm">{msg}</p>}
      <input placeholder="بحث" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className={inp + " mb-3 max-w-xs"} />
      <Err msg={list.error} />
      <ResponsiveTable rows={list.data?.results} rowKey={(p: any) => p.id} empty="مفيش منتجات"
        columns={[
          { key: "name_ar", label: "المنتج" },
          { key: "price", label: "السعر", render: (p: any) => <>{egp(p.base_price)}{p.sale_price && <span className="ms-1 text-xs text-success-fg">({egp(p.sale_price)})</span>}</> },
          { key: "qty", label: "قطع", render: (p: any) => p.variants.reduce((a: number, v: any) => a + v.available, 0) },
          { key: "state", label: "الحالة", render: (p: any) => (p.is_active ? <Badge tone="green">ظاهر</Badge> : <Badge>مخفي</Badge>) },
        ]}
        actions={(p: any) => <Link href={`/admin/products/${p.id}`} className="inline-flex min-h-10 items-center rounded-md border border-line-strong px-4 text-sm font-bold">تعديل</Link>} />
      <div className="mt-3 flex gap-2">
        <Btn kind="ghost" disabled={!list.data?.previous} onClick={() => setPage(page - 1)}>السابق</Btn>
        <Btn kind="ghost" disabled={!list.data?.next} onClick={() => setPage(page + 1)}>التالي</Btn>
      </div>
    </div>
  );
}
