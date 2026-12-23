"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { api, ensureCsrf } from "@/lib/api";

const links = [
  ["orders", "الطلبات"], ["payments", "المدفوعات"], ["products", "المنتجات"], ["inventory", "المخزون"],
  ["customers", "العملاء"], ["promotions", "العروض"], ["banners", "البانرات"], ["reports", "التقارير"], ["settings", "الإعدادات"],
];

/** حماية الأدمن: بيسأل السيرفر (is_staff). الـAPI نفسه محمي برضه بـIsAdminUser. */
export function AdminGate({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [state, setState] = useState<"loading" | "out" | "in">("loading");
  const [user, setUser] = useState("");
  const [f, setF] = useState({ username: "", password: "" });
  const [err, setErr] = useState("");

  useEffect(() => {
    ensureCsrf().then(() => api<{ is_admin: boolean; username: string }>("/admin/api/auth/me")
      .then((r) => { setState(r.is_admin ? "in" : "out"); setUser(r.username); })
      .catch(() => setState("out")));
  }, []);

  if (state === "loading") return <p className="p-6">...</p>;
  if (state === "out")
    return (
      <div className="mx-auto mt-24 max-w-xs space-y-3 p-4">
        <h1 className="text-xl text-brand-navy">دخول الأدمن</h1>
        <input placeholder="اسم المستخدم" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} className="w-full rounded border p-2" dir="ltr" />
        <input placeholder="الباسورد" type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} className="w-full rounded border p-2" dir="ltr" />
        {err && <p className="text-red-600">{err}</p>}
        <Button onClick={() => api("/admin/api/auth/login", { method: "POST", body: JSON.stringify(f) })
          .then(() => location.reload()).catch((e) => setErr(e.message))}>دخول</Button>
      </div>
    );
  return (
    <div className="flex min-h-screen">
      <aside className="w-52 shrink-0 bg-brand-navy p-4 text-white">
        <div className="mb-6 font-display text-2xl font-black text-brand-yellow">X5 Admin</div>
        <nav className="flex flex-col gap-1">
          {links.map(([h, t]) => (
            <Link key={h} href={`/admin/${h}`} className={`rounded px-2 py-1 ${path.startsWith(`/admin/${h}`) ? "bg-white/15 font-bold" : ""}`}>{t}</Link>
          ))}
        </nav>
        <div className="mt-8 text-xs text-white/60">{user}</div>
        <button className="text-xs underline" onClick={() => api("/admin/api/auth/logout", { method: "POST" }).then(() => location.reload())}>خروج</button>
      </aside>
      <section className="min-w-0 flex-1 p-6">{children}</section>
    </div>
  );
}
