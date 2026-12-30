"use client";
import { useState } from "react";
import { Badge, Err, ResponsiveTable, Title, inp } from "@/components/admin/ui";
import { PaginationBar } from "@/components/ui";
import { useAdminData } from "@/hooks/useAdmin";
import { egp } from "@/lib/format";

const PAGE_SIZE = 30;

export default function Customers() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const list = useAdminData<{ count: number; results: any[] }>(
    `/admin/api/customers?q=${encodeURIComponent(q)}&page=${page}&page_size=${PAGE_SIZE}`,
  );
  return (
    <div>
      <Title>العملاء</Title>
      <input
        aria-label="بحث"
        placeholder="بحث بالموبايل أو الاسم"
        value={q}
        onChange={(e) => { setQ(e.target.value); setPage(1); }}
        className={inp + " mb-3 max-w-xs"}
      />
      <Err msg={list.error} />
      <ResponsiveTable rows={list.data?.results} rowKey={(c) => c.id} empty="مفيش عملاء"
        columns={[
          { key: "phone", label: "الموبايل", render: (c) => <span dir="ltr">{c.phone}</span> }, { key: "name", label: "الاسم", render: (c) => c.name || "—" },
          { key: "orders_completed_count", label: "أوردرات مكتملة" }, { key: "spent", label: "إجمالي الشراء", render: (c) => egp(c.spent) },
          { key: "state", label: "الحالة", render: (c) => (c.orders_completed_count === 0 ? <Badge tone="yellow">جديد (عربون)</Badge> : <Badge tone="green">قديم</Badge>) },
        ]} />
      <PaginationBar
        page={page}
        total={list.data?.count}
        pageSize={PAGE_SIZE}
        onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
      />
    </div>
  );
}
