"use client";
import Link from "next/link";
import { Badge, Btn, Err, ResponsiveTable, Title, useDialogs } from "@/components/admin/ui";
import { useToast } from "@/components/ui";
import { send, useAdminData } from "@/hooks/useAdmin";

export default function Banners() {
  const list = useAdminData<any[]>("/admin/api/banners/");
  const toast = useToast();
  const { confirm } = useDialogs();
  async function del(b: any) {
    if (!(await confirm({ title: "حذف البانر؟", message: `هيتحذف «${b.title}» نهائيًا من الهيرو.`, confirmLabel: "حذف", danger: true }))) return;
    try { await send(`/admin/api/banners/${b.id}/`, "DELETE"); toast.success("اتحذف البانر"); list.reload(); } catch (e: any) { toast.error(e.message); }
  }
  return (
    <div>
      <Title right={<Link href="/admin/banners/new" className="inline-flex min-h-11 items-center rounded-xs bg-navy-900 px-4 text-sm font-medium text-white hover:bg-navy-600">+ بانر</Link>}>بانرات الهيرو</Title>
      <Err msg={list.error} />
      <ResponsiveTable rows={list.data} rowKey={(b) => b.id} empty="مفيش بانرات"
        columns={[
          { key: "title", label: "العنوان" }, { key: "source", label: "المصدر" }, { key: "sort", label: "ترتيب" },
          { key: "is_active", label: "حالة", render: (b) => (b.is_active ? <Badge tone="green">شغّال</Badge> : <Badge>متوقف</Badge>) },
        ]}
        actions={(b) => <><Link href={`/admin/banners/${b.id}`} className="inline-flex min-h-11 items-center px-2 text-sm font-bold text-navy-900 underline underline-offset-4 hover:text-navy-600">تعديل</Link> <Btn kind="danger" onClick={() => del(b)}>حذف</Btn></>} />
    </div>
  );
}
