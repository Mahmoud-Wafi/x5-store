"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Field, IconButton, IconClose, IconMenu, Input, Sheet } from "@/components/ui";
import { DialogProvider } from "@/components/admin/ui";
import { api, ensureCsrf } from "@/lib/api";
import { cn } from "@/lib/cn";

const links = [
  ["orders", "الطلبات"], ["payments", "المدفوعات"], ["products", "المنتجات"], ["inventory", "المخزون"],
  ["customers", "العملاء"], ["promotions", "العروض"], ["banners", "البانرات"], ["reports", "التقارير"], ["settings", "الإعدادات"],
];

function Nav({ path, user, onNav }: { path: string; user: string; onNav?: () => void }) {
  return (
    <>
      <nav aria-label="لوحة التحكم" className="flex flex-col gap-1">
        {links.map(([h, t]) => {
          const on = path.startsWith(`/admin/${h}`);
          return <Link key={h} href={`/admin/${h}`} onClick={onNav} aria-current={on ? "page" : undefined}
            className={cn("flex min-h-10 items-center rounded-lg px-3.5 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white",
              on && "bg-yellow-400 font-bold text-navy-900 hover:bg-yellow-300 hover:text-navy-900")}>{t}</Link>;
        })}
      </nav>
      <div className="mt-8 border-t border-white/15 pt-4 text-xs text-white/70">
        <div dir="ltr" className="mb-1 text-start">{user}</div>
        <button className="underline" onClick={() => api("/admin/api/auth/logout", { method: "POST" }).then(() => location.reload())}>خروج</button>
      </div>
    </>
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

  useEffect(() => {
    ensureCsrf().then(() => api<{ is_admin: boolean; username: string }>("/admin/api/auth/me")
      .then((r) => { setState(r.is_admin ? "in" : "out"); setUser(r.username); })
      .catch(() => setState("out")));
  }, []);

  if (state === "loading") return <div className="p-6" aria-busy><div className="skeleton h-8 w-40 rounded-xs" /></div>;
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
      <div className="min-h-screen bg-surface-muted/50 md:flex">
        {/* موبايل: شريط علوي + قائمة في Sheet. ديسكتوب: عمود ثابت */}
        <header className="sticky top-0 z-header flex h-14 items-center gap-2 bg-navy-900 px-3 text-white shadow-sm md:hidden">
          <IconButton aria-label="القائمة" variant="ghost" className="rounded-full !text-white hover:!bg-white/10" onClick={() => setMenu(true)}><IconMenu /></IconButton>
          <span dir="ltr" className="font-display text-xl font-black text-white">X<span className="text-yellow-400">5</span></span>
        </header>
        <aside className="on-dark sticky top-0 hidden h-screen w-60 shrink-0 overflow-y-auto bg-navy-900 p-5 text-white md:block">
          <div dir="ltr" className="mb-7 flex items-baseline gap-2 border-b border-white/10 pb-4 text-start"><span className="font-display text-2xl font-black text-white">X<span className="text-yellow-400">5</span></span><span className="text-xs text-white/65">لوحة التحكم</span></div>
          <Nav path={path} user={user} />
        </aside>
        <Sheet open={menu} onClose={() => setMenu(false)} title="لوحة التحكم" side="end"><div className="rounded-xl bg-navy-900 p-4 text-white"><Nav path={path} user={user} onNav={() => setMenu(false)} /></div></Sheet>
        <section className="min-w-0 flex-1 p-4 md:p-8">{children}</section>
      </div>
    </DialogProvider>
  );
}
