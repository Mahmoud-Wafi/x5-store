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
            className={cn("rounded-md px-3 py-2.5 text-sm hover:bg-white/10", on && "bg-white/15 font-bold")}>{t}</Link>;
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

  if (state === "loading") return <div className="p-6" aria-busy><div className="skeleton h-8 w-40 rounded-md" /></div>;
  if (state === "out")
    return (
      <form className="mx-auto mt-20 max-w-xs space-y-4 p-4" onSubmit={(e) => {
        e.preventDefault(); setBusy(true); setErr("");
        api("/admin/api/auth/login", { method: "POST", body: JSON.stringify(f) }).then(() => location.reload()).catch((x) => { setErr(x.message); setBusy(false); });
      }}>
        <h1 className="text-2xl">دخول الأدمن</h1>
        <Field label="اسم المستخدم"><Input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} dir="ltr" className="text-start" autoComplete="username" /></Field>
        <Field label="الباسورد" error={err}><Input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} dir="ltr" className="text-start" autoComplete="current-password" /></Field>
        <Button type="submit" fullWidth loading={busy}>دخول</Button>
      </form>
    );
  return (
    <DialogProvider>
      <div className="min-h-screen md:flex">
        {/* موبايل: شريط علوي + قائمة في Sheet. ديسكتوب: عمود ثابت */}
        <header className="sticky top-0 z-header flex h-14 items-center gap-2 bg-navy-600 px-3 text-white md:hidden">
          <IconButton aria-label="القائمة" variant="ghost" className="!text-white hover:!bg-white/10" onClick={() => setMenu(true)}><IconMenu /></IconButton>
          <span className="font-display text-xl font-black text-yellow-400">X5 Admin</span>
        </header>
        <aside className="on-dark sticky top-0 hidden h-screen w-56 shrink-0 overflow-y-auto bg-navy-600 p-4 text-white md:block">
          <div className="mb-6 font-display text-2xl font-black text-yellow-400">X5 Admin</div>
          <Nav path={path} user={user} />
        </aside>
        <Sheet open={menu} onClose={() => setMenu(false)} title="لوحة التحكم" side="end"><div className="rounded-md bg-navy-600 p-3 text-white"><Nav path={path} user={user} onNav={() => setMenu(false)} /></div></Sheet>
        <section className="min-w-0 flex-1 p-4 md:p-6">{children}</section>
      </div>
    </DialogProvider>
  );
}
