"use client";
import Link from "next/link";
import { useState } from "react";
import { Badge, Btn, Err, ResponsiveTable, Title, useDialogs } from "@/components/admin/ui";
import { PaginationBar, useToast } from "@/components/ui";
import { send, useAdminData } from "@/hooks/useAdmin";

const T: Record<string, string> = { percentage: "نسبة", fixed_amount: "مبلغ", bundle: "باندل", buy_x_get_y: "X وY" };
const PAGE_SIZE = 20;

export default function Promotions() {
  const [state, setState] = useState("");
  const [page, setPage] = useState(1);
  const list = useAdminData<{ count: number; results: any[] }>(
    `/admin/api/promotions/?state=${state}&page=${page}&page_size=${PAGE_SIZE}`,
  );
  const toast = useToast();
  const { confirm } = useDialogs();
  const now = Date.now();
  async function toggleActive(p: any) {
    try {
      await send(`/admin/api/promotions/${p.id}/`, "PATCH", { is_active: !p.is_active });
      toast.success(p.is_active ? "تم إيقاف العرض" : "تم تفعيل العرض");
      list.reload();
    } catch (e: any) {
      toast.error(e.message);
    }
  }
  async function del(p: any) {
    if (!(await confirm({ title: "حذف العرض؟", message: `هيتحذف «${p.name}». لو العرض مستخدم في طلبات سابقة الأفضل إيقافه بدل حذفه.`, confirmLabel: "حذف", danger: true }))) return;
    try { await send(`/admin/api/promotions/${p.id}/`, "DELETE"); toast.success("اتحذف العرض"); list.reload(); } catch (e: any) { toast.error(e.message); }
  }
  return (
    <div>
      <Title right={<Link href="/admin/promotions/new" className="inline-flex min-h-11 items-center rounded-md bg-navy-900 px-4 text-sm font-medium text-white hover:bg-navy-600">+ عرض</Link>}>العروض</Title>
      <div className="mb-3 flex flex-wrap gap-2">{[["", "الكل"], ["active", "النشط"], ["ended", "المنتهي"]].map(([k, v]) => <Btn key={k} kind={state === k ? "primary" : "ghost"} onClick={() => { setState(k); setPage(1); }}>{v}</Btn>)}</div>
      <Err msg={list.error} />
      <ResponsiveTable rows={list.data?.results} rowKey={(p) => p.id} empty="مفيش عروض"
        columns={[
          { key: "name", label: "العرض" },
          { key: "type", label: "النوع", render: (p) => `${T[p.type]} ${p.type === "percentage" ? `${Number(p.value)}%` : p.type === "bundle" ? `${p.bundle_qty}/${p.bundle_pay}` : ""}` },
          { key: "scope", label: "النطاق" },
          { key: "period", label: "الفترة", render: (p) => <span className="text-xs">{new Date(p.start_at).toLocaleDateString("ar-EG")} ← {new Date(p.end_at).toLocaleDateString("ar-EG")}</span> },
          { key: "used", label: "استخدامات", render: (p) => `${p.used_count}${p.max_uses ? `/${p.max_uses}` : ""}` },
          { key: "live", label: "حالة", render: (p) => (p.is_active && new Date(p.start_at).getTime() <= now && new Date(p.end_at).getTime() >= now ? <Badge tone="green">شغّال</Badge> : <Badge>متوقف/منتهي</Badge>) },
        ]}
        actions={(p) => (
          <>
            <Link className="inline-flex min-h-11 items-center px-2 text-sm font-bold text-navy-900 underline underline-offset-4 hover:text-navy-600" href={`/admin/promotions/${p.id}`}>تعديل</Link>{" "}
            <Btn kind="ghost" onClick={() => toggleActive(p)}>{p.is_active ? "إيقاف" : "تفعيل"}</Btn>{" "}
            <Btn kind="danger" onClick={() => del(p)}>حذف</Btn>
          </>
        )} />
      <PaginationBar
        page={page}
        total={list.data?.count}
        pageSize={PAGE_SIZE}
        onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
      />
    </div>
  );
}
