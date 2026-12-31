"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PageEnter } from "@/components/motion";
import { Badge, Breadcrumbs, Button, Container, EmptyState, IconTrash, PaginationBar, Skeleton, useToast } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { shortPhone, useCustomer } from "@/hooks/useAuth";
import { api } from "@/lib/api";
import { dateAr, egp } from "@/lib/format";

type MyOrder = { number: number; status: string; status_label: string; total: string; created_at: string; items_count: number; lines_count: number; preview: string[] };
type MyOrdersPage = { count: number; page: number; page_size: number; total_pages: number; next: number | null; previous: number | null; results: MyOrder[] };
type MyAddress = { id: number; governorate: string; city: string; area: string; street: string; building: string; landmark: string; is_default: boolean };

const ORDERS_PAGE_SIZE = 10;

const TONE: Record<string, "success" | "danger" | "brand" | "neutral"> = {
  delivered: "success", cancelled: "danger", returned: "danger", shipped: "brand", ready: "brand", paid: "brand", pending: "neutral",
};

export default function AccountPage() {
  const { me, logout } = useCustomer();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [ordersPage, setOrdersPage] = useState<MyOrdersPage | null>(null);
  const [addresses, setAddresses] = useState<MyAddress[] | null>(null);

  const loadOrders = useCallback((p: number) => {
    api<MyOrdersPage>(`/api/me/orders?page=${p}&page_size=${ORDERS_PAGE_SIZE}`)
      .then(setOrdersPage)
      .catch(() => setOrdersPage({ count: 0, page: p, page_size: ORDERS_PAGE_SIZE, total_pages: 1, next: null, previous: null, results: [] }));
  }, []);
  const loadAddresses = useCallback(() => {
    api<MyAddress[]>("/api/me/addresses").then(setAddresses).catch(() => setAddresses([]));
  }, []);
  useEffect(() => {
    if (me?.logged_in) loadOrders(page);
  }, [me?.logged_in, page, loadOrders]);
  useEffect(() => {
    if (me?.logged_in) loadAddresses();
  }, [me?.logged_in, loadAddresses]);
  const orders = ordersPage?.results ?? null;

  const removeAddress = async (id: number) => {
    try {
      await api(`/api/me/addresses/${id}`, { method: "DELETE" });
      setAddresses((a) => (a ? a.filter((x) => x.id !== id) : a));
      toast.success("اتمسح العنوان");
    } catch {
      toast.error("مقدرناش نمسح العنوان، جرّب تاني");
    }
  };

  if (me === null) {
    return <Container className="py-10"><Skeleton className="mb-6 h-10 w-56" /><Skeleton className="h-64 rounded-xl" /></Container>;
  }
  if (!me.logged_in) {
    return (
      <Container className="py-10">
        <EmptyState title="سجّل دخولك عشان تشوف طلباتك" description="الدخول برقم الموبايل وكود يوصلك، من غير باسورد."
          action={<Link href="/login" className={buttonClasses()}>تسجيل الدخول</Link>} />
      </Container>
    );
  }

  return (
    <PageEnter>
      <Container className="py-6 md:py-10">
        <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, { label: "حسابي" }]} />
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
          <div>
            <h1 className="font-display text-3xl font-black md:text-4xl">حسابي</h1>
            <p className="mt-1 text-sm text-ink-muted">{me.name || "عميل Arabia Store"} · <span dir="ltr" className="num">{shortPhone(me.phone)}</span></p>
          </div>
          <div className="flex gap-2">
            <Link href="/wishlist" className={buttonClasses({ variant: "secondary", size: "sm" })}>المفضلة</Link>
            <Button variant="ghost" size="sm" onClick={async () => { await logout(); }}>تسجيل الخروج</Button>
          </div>
        </div>

        <section aria-labelledby="orders-h" className="mb-12">
          <h2 id="orders-h" className="mb-4 text-2xl font-black">طلباتي</h2>
          {orders === null ? (
            <div className="space-y-3"><Skeleton className="h-24 rounded-xl" /><Skeleton className="h-24 rounded-xl" /></div>
          ) : orders.length === 0 ? (
            <EmptyState title="لسه معملتش طلبات" description="أول ما تطلب هتلاقي تتبّع الطلب هنا."
              action={<Link href="/" className={buttonClasses()}>ابدأ التسوق</Link>} />
          ) : (
            <>
              <ul className="space-y-3">
                {orders.map((o) => (
                  <li key={o.number}>
                    <Link href={`/orders/${o.number}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 shadow-xs transition-shadow hover:shadow-card md:p-5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="num font-black">طلب #{o.number}</span>
                          <Badge tone={TONE[o.status] ?? "neutral"}>{o.status_label}</Badge>
                        </div>
                        <p className="mt-1 truncate text-sm text-ink-muted">{o.preview.join("، ")}{o.lines_count > o.preview.length ? " ..." : ""}</p>
                        <p className="num mt-0.5 text-caption text-ink-muted">{dateAr(o.created_at, { day: "numeric", month: "long", year: "numeric" })} · {o.items_count} قطعة</p>
                      </div>
                      <div className="num text-lg font-black">{egp(o.total)}</div>
                    </Link>
                  </li>
                ))}
              </ul>
              <PaginationBar
                page={page}
                total={ordersPage?.count}
                pageSize={ORDERS_PAGE_SIZE}
                onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              />
            </>
          )}
        </section>

        {addresses && addresses.length > 0 && (
          <section aria-labelledby="addr-h">
            <h2 id="addr-h" className="mb-4 text-2xl font-black">عناويني</h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {addresses.map((a) => (
                <li key={a.id} className="flex items-start justify-between gap-3 rounded-xl border border-line bg-surface p-4">
                  <div className="text-sm leading-7">
                    {a.is_default && <Badge tone="success" className="mb-1">الأساسي</Badge>}
                    <p className="font-bold">{a.governorate} — {a.city}{a.area ? `، ${a.area}` : ""}</p>
                    <p className="text-ink-muted">{a.street}{a.building ? `، ${a.building}` : ""}{a.landmark ? ` (${a.landmark})` : ""}</p>
                  </div>
                  <Button variant="ghost" size="sm" aria-label="مسح العنوان" icon={<IconTrash size={16} />} onClick={() => removeAddress(a.id)} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </Container>
    </PageEnter>
  );
}
