"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button, Field, IconButton, IconCash, IconGrid, IconHome, IconLogout, IconMenu, IconShield, Input, Sheet } from "@/components/ui";
import { DialogProvider } from "@/components/admin/ui";
import { api, ensureCsrf } from "@/lib/api";
import { cn } from "@/lib/cn";

type NavItem = { href: string; label: string; exact?: boolean; badgeKey?: "pending_orders" | "pending_payments" | "low_stock"; icon: ReactNode };

const I = (d: ReactNode) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>
);

const navItems: NavItem[] = [
  { href: "/admin", label: "الرئيسية", exact: true, icon: <IconHome size={18} /> },
  { href: "/admin/orders", label: "الطلبات", badgeKey: "pending_orders", icon: I(<><path d="M6 3h12l2 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7z" /><path d="M4 7h16M9 11h6M9 15h4" /></>) },
  { href: "/admin/payments", label: "المدفوعات", badgeKey: "pending_payments", icon: <IconCash size={18} /> },
  { href: "/admin/products", label: "المنتجات", icon: <IconGrid size={18} /> },
  { href: "/admin/inventory", label: "المخزون", badgeKey: "low_stock", icon: I(<><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" /><path d="M12 12 20 7.5M12 12v9M12 12 4 7.5" /></>) },
  { href: "/admin/customers", label: "العملاء", icon: I(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.2 3.3-5 6.5-5s5.7 1.8 6.5 5M16 11a3 3 0 1 0 0-6M18 15c2 .5 3.3 2 3.8 5" /></>) },
  { href: "/admin/promotions", label: "العروض", icon: I(<><path d="m20.6 13.4-7.2 7.2a2 2 0 0 1-2.8 0L3 13V4h9l8.6 8.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="8.5" r="1.3" /></>) },
  { href: "/admin/banners", label: "البانرات", icon: I(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 15 5-5 4 4 3-3 6 6" /></>) },
  { href: "/admin/reports", label: "التقارير", icon: I(<><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>) },
  { href: "/admin/settings", label: "الإعدادات", icon: <IconShield size={18} /> },
];

type LiveCounts = { pending_orders: number; pending_payments: number; low_stock: number };

function Nav({ path, user, counts, onNav }: { path: string; user: string; counts: LiveCounts; onNav?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <nav aria-label="لوحة التحكم" className="flex flex-col gap-1">
        {navItems.map((it) => {
          const on = it.exact ? path === it.href : path.startsWith(it.href);
          const count = it.badgeKey ? counts[it.badgeKey] : 0;
          return (
            <Link
              key={it.href}
              href={it.href}
              onClick={onNav}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-2.5 rounded-xl px-3.5 text-sm transition-all",
                on
                  ? "bg-yellow-400 font-black text-navy-900 shadow-xs"
                  : "text-white/80 hover:bg-white/10 hover:text-white",
              )}
            >
              <span className="shrink-0">{it.icon}</span>
              <span className="flex-1 truncate">{it.label}</span>
              {count > 0 && (
                <span
                  className={cn(
                    "num rounded-full px-2 py-0.5 text-[11px] font-black",
                    on
                      ? "bg-navy-900 text-yellow-300"
                      : it.badgeKey === "pending_payments"
                        ? "bg-yellow-400 text-navy-900"
                        : "bg-white/15 text-white",
                  )}
                >
                  {count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-2 border-t border-white/10 pt-4 text-xs text-white/75">
        <Link
          href="/"
          target="_blank"
          className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-white/10 font-bold text-white transition-colors hover:bg-white/20"
        >
          عرض المتجر ↗
        </Link>
        <div className="flex items-center justify-between gap-2 px-1 pt-1">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" aria-hidden />
            <span dir="ltr" className="truncate font-semibold text-white">{user}</span>
          </div>
          <button
            type="button"
            onClick={() => api("/admin/api/auth/logout", { method: "POST" }).then(() => location.reload())}
            className="inline-flex items-center gap-1 font-bold text-white/70 hover:text-yellow-300"
            aria-label="تسجيل الخروج"
          >
            <IconLogout size={15} /> خروج
          </button>
        </div>
      </div>
    </div>
  );
}

/** حماية الأدمن: بيسأل السيرفر (is_staff). الـAPI نفسه محمي برضه بـIsAdminUser. */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [state, setState] = useState<"loading" | "out" | "in">("loading");
  const [user, setUser] = useState("");
  const [f, setF] = useState({ username: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [counts, setCounts] = useState<LiveCounts>({ pending_orders: 0, pending_payments: 0, low_stock: 0 });

  useEffect(() => {
    ensureCsrf().then(() => api<{ is_admin: boolean; username: string }>("/admin/api/auth/me")
      .then((r) => { setState(r.is_admin ? "in" : "out"); setUser(r.username); })
      .catch(() => setState("out")));
  }, []);

  useEffect(() => {
    if (state !== "in") return;
    const load = () => {
      api<{ counts: { by_status: Record<string, number>; pending_payments: number; low_stock: number } }>("/admin/api/overview", { revalidate: false })
        .then((r) => setCounts({
          pending_orders: r.counts.by_status?.pending || 0,
          pending_payments: r.counts.pending_payments || 0,
          low_stock: r.counts.low_stock || 0,
        }))
        .catch(() => {});
    };
    load();
    const id = setInterval(() => { if (document.visibilityState === "visible") load(); }, 30000);
    return () => clearInterval(id);
  }, [state, path]);

  if (state === "loading") return <div className="p-6" aria-busy><div className="skeleton h-8 w-40 rounded-md" /></div>;
  if (state === "out")
    return (
      <div className="hero-grid-pattern grid min-h-screen place-items-center bg-surface-muted p-4">
        <form className="w-full max-w-sm space-y-4 rounded-2xl border border-line bg-surface p-7 shadow-card" onSubmit={(e) => {
          e.preventDefault(); setBusy(true); setErr("");
          api("/admin/api/auth/login", { method: "POST", body: JSON.stringify(f) }).then(() => location.reload()).catch((x) => { setErr(x.message); setBusy(false); });
        }}>
          <div className="text-center">
            <div dir="ltr" className="font-display text-3xl font-black text-navy-900">X<span className="text-yellow-400">5</span></div>
            <h1 className="mt-1 font-display text-xl font-bold">دخول الأدمن</h1>
          </div>
          <Field label="اسم المستخدم"><Input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} dir="ltr" className="text-start" autoComplete="username" /></Field>
          <Field label="الباسورد" error={err}><Input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} dir="ltr" className="text-start" autoComplete="current-password" /></Field>
          <Button type="submit" fullWidth loading={busy}>دخول</Button>
        </form>
      </div>
    );
  return (
    <DialogProvider>
      <div className="min-h-screen bg-surface-muted/60 md:flex">
        {/* موبايل: شريط علوي + قائمة في Sheet. ديسكتوب: عمود ثابت */}
        <header className="sticky top-0 z-header flex h-14 items-center justify-between gap-2 bg-navy-900 px-3 text-white shadow-sm md:hidden">
          <div className="flex items-center gap-2">
            <IconButton aria-label="القائمة" variant="ghost" className="rounded-full !text-white hover:!bg-white/10" onClick={() => setMenu(true)}><IconMenu /></IconButton>
            <span dir="ltr" className="font-display text-xl font-black text-white">X<span className="text-yellow-400">5</span></span>
          </div>
          {counts.pending_payments > 0 && (
            <Link href="/admin/payments" className="num inline-flex items-center gap-1.5 rounded-full bg-yellow-400 px-3 py-1 text-xs font-black text-navy-900">
              {counts.pending_payments} تحويل معلّق
            </Link>
          )}
        </header>
        <aside className="on-dark fixed inset-y-0 start-0 z-30 hidden h-dvh w-64 overflow-y-auto bg-navy-900 p-5 text-white shadow-md md:flex md:flex-col">
          <div dir="ltr" className="mb-6 flex items-baseline gap-2 border-b border-white/10 pb-4 text-start">
            <span className="font-display text-2xl font-black text-white">X<span className="text-yellow-400">5</span></span>
            <span className="text-xs text-white/65">لوحة التحكم</span>
          </div>
          <Nav path={path} user={user} counts={counts} />
        </aside>
        <Sheet open={menu} onClose={() => setMenu(false)} title="لوحة التحكم" side="end">
          <div className="rounded-xl bg-navy-900 p-4 text-white"><Nav path={path} user={user} counts={counts} onNav={() => setMenu(false)} /></div>
        </Sheet>
        <section className="min-w-0 flex-1 p-4 md:p-7 md:ps-[17.75rem]">{children}</section>
      </div>
    </DialogProvider>
  );
}
