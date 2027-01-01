"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useState } from "react";
import { PageEnter } from "@/components/motion";
import { GoogleSignInButton } from "@/components/store/GoogleSignInButton";
import { Badge, Button, Container, IconCart, IconHeart, IconLogout, Input, Skeleton } from "@/components/ui";
import { Logo } from "@/components/ui/Logo";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { linkOldOrder, loginWithGoogle, notifyAuthChange, useCustomer } from "@/hooks/useAuth";

/** مسار الرجوع لازم يبقى داخلي بس (منع open redirect) */
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/");

const PERKS = [
  { t: "سلتك على أي جهاز", d: "ضيف من الموبايل وكمّل من الكمبيوتر.", d1: "M3 4h2l2.4 11.2a1 1 0 0 0 1 .8h8.7a1 1 0 0 0 1-.8L20 8H6.2M9 20.5a.5.5 0 1 0 0-.01M17 20.5a.5.5 0 1 0 0-.01" },
  { t: "مفضلتك محفوظة", d: "القطع اللي عجبتك تفضل موجودة لحد ما تقرر.", d1: "M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" },
  { t: "كل طلباتك في مكان", d: "تابع حالة طلبك وشوف طلباتك السابقة.", d1: "M4 8l8-4 8 4v8l-8 4-8-4V8zm0 0l8 4m0 0l8-4m-8 4v8" },
];

function PerkIcon({ d }: { d: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
  );
}

/** الجانب الغامق: هوية البراند + مميزات الحساب. بيظهر كشريط قصير على الموبايل وعمود كامل على الشاشات الكبيرة. */
function BrandPanel({ title, lead }: { title: string; lead: string }) {
  return (
    <aside className="relative flex flex-col justify-between gap-8 overflow-hidden bg-navy-900 px-6 py-8 text-white md:px-10 md:py-12 lg:min-h-[32rem]">
      <div aria-hidden="true" className="pointer-events-none absolute -start-24 -top-24 h-72 w-72 rounded-full bg-white/[0.04]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -end-16 h-80 w-80 rounded-full bg-white/[0.03]" />
      <div className="relative">
        <Logo tone="light" className="h-7" />
        <h1 className="mt-8 font-display text-3xl font-black leading-tight !text-white md:text-4xl">{title}</h1>
        <p className="mt-3 max-w-sm text-[0.95rem] leading-relaxed text-white/70">{lead}</p>
      </div>
      <ul className="relative hidden space-y-5 lg:block">
        {PERKS.map((p) => (
          <li key={p.t} className="flex items-start gap-3.5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white/10 text-accent-200"><PerkIcon d={p.d1} /></span>
            <span>
              <span className="block text-sm font-bold">{p.t}</span>
              <span className="block text-caption leading-relaxed text-white/60">{p.d}</span>
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function AuthShell({ panel, children }: { panel: React.ReactNode; children: React.ReactNode }) {
  return (
    <PageEnter>
      <Container className="py-6 md:py-12">
        <div className="mx-auto grid max-w-4xl overflow-hidden rounded-xl border border-line bg-surface shadow-card lg:grid-cols-[1.05fr_1fr]">
          {panel}
          <div className="flex items-center px-6 py-8 md:px-10 md:py-12">
            <div className="w-full">{children}</div>
          </div>
        </div>
      </Container>
    </PageEnter>
  );
}

function LoginForm() {
      const router = useRouter();
      const next = safeNext(useSearchParams().get("next"));
      const { me, logout } = useCustomer();
      const [err, setErr] = useState("");
      const [busy, setBusy] = useState(false);
      const [ord, setOrd] = useState("");
      const [oldPhone, setOldPhone] = useState("");
      const [linkMsg, setLinkMsg] = useState("");
      const [linkErr, setLinkErr] = useState("");
      const [linkBusy, setLinkBusy] = useState(false);
      const onError = useCallback((m: string) => setErr(m), []);

      async function onCredential(credential: string) {
        setBusy(true); setErr("");
        try { await loginWithGoogle(credential); notifyAuthChange(); router.replace(next); router.refresh(); }
        catch (x: any) { setErr(x.message || "تعذّر تسجيل الدخول"); }
        finally { setBusy(false); }
      }
      async function link(e: React.FormEvent) {
        e.preventDefault();
        setLinkErr(""); setLinkMsg("");
        if (!/^\d+$/.test(ord.trim().replace(/^#/, "")) || !oldPhone.trim()) { setLinkErr("اكتب رقم الطلب ورقم الموبايل"); return; }
        setLinkBusy(true);
        try {
          const r = await linkOldOrder(ord.trim().replace(/^#/, ""), oldPhone.trim());
          setLinkMsg(`تم ربط ${r.moved_orders} طلب بحسابك`); setOrd(""); setOldPhone("");
          notifyAuthChange();
        } catch (x: any) { setLinkErr(x.message || "تعذّر الربط"); }
        finally { setLinkBusy(false); }
      }

      if (me?.logged_in) {
        const who = me.name?.trim() || "أهلاً بيك";
        return (
          <AuthShell panel={<BrandPanel title={`أهلاً ${who.split(/\s+/)[0]}`} lead="إنت داخل بحسابك. كمّل تسوّق أو راجع طلباتك." />}>
            <div className="space-y-5">
              <div>
                <Badge tone="success" className="mb-2">مسجل الدخول</Badge>
                <p className="text-lg font-black">{who}</p>
                <p dir="ltr" className="mt-0.5 break-all text-start text-sm text-ink-muted">{me.email}</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Link href="/wishlist" className={buttonClasses({ variant: "ghost", fullWidth: true })}><IconHeart size={18} /> المفضلة</Link>
                <Link href="/cart" className={buttonClasses({ variant: "ghost", fullWidth: true })}><IconCart size={18} /> السلة</Link>
              </div>
              <div className="grid gap-2.5">
                <Link href="/account" className={buttonClasses({ fullWidth: true })}>حسابي وطلباتي</Link>
                <Link href="/" className={buttonClasses({ variant: "secondary", fullWidth: true })}>تصفّح المتجر</Link>
              </div>
              <details className="rounded-md border border-line p-3">
                <summary className="cursor-pointer text-sm font-bold">عندك طلبات قديمة بالموبايل؟ اربطها بحسابك</summary>
                <form onSubmit={link} className="mt-3 space-y-3" noValidate>
                  <p className="text-caption text-ink-muted">اكتب رقم أي طلب قديم ورقم الموبايل اللي اتطلب بيه، وكل طلباتك القديمة هتظهر هنا.</p>
                  <Input value={ord} onChange={(e) => { setOrd(e.target.value); setLinkErr(""); }} inputMode="numeric" dir="ltr" className="text-start" placeholder="رقم الطلب" aria-label="رقم الطلب" />
                  <Input value={oldPhone} onChange={(e) => { setOldPhone(e.target.value); setLinkErr(""); }} inputMode="tel" dir="ltr" className="text-start" placeholder="01XXXXXXXXX" aria-label="رقم الموبايل" />
                  {linkErr && <p role="alert" className="text-sm font-medium text-danger">{linkErr}</p>}
                  {linkMsg && <p role="status" className="text-sm font-medium text-success-fg">{linkMsg}</p>}
                  <Button type="submit" size="sm" fullWidth loading={linkBusy}>اربط الطلبات</Button>
                </form>
              </details>
              <Button variant="danger" fullWidth icon={<IconLogout size={18} />} onClick={() => logout()}>تسجيل الخروج</Button>
            </div>
          </AuthShell>
        );
      }

      return (
        <AuthShell panel={<BrandPanel title="حسابك في Arabia Store" lead="ادخل مرة واحدة وكمّل من أي جهاز، من غير باسورد." />}>
          <div className="mx-auto w-full max-w-sm">
            <h2 className="text-2xl font-black md:text-3xl">تسجيل الدخول</h2>
            <p className="mb-7 mt-1.5 text-ink-muted">اختار حساب جوجل بتاعك وخلاص.</p>
            <div className={busy ? "pointer-events-none opacity-60" : ""} aria-busy={busy}>
              <GoogleSignInButton onCredential={onCredential} onError={onError} />
            </div>
            {busy && <p role="status" className="mt-4 text-center text-sm text-ink-muted">جاري تسجيل الدخول...</p>}
            {err && <p role="alert" className="mt-4 rounded-md bg-danger-bg px-3 py-2.5 text-center text-sm font-medium text-danger">{err}</p>}
            <div className="my-7 h-px bg-line lg:hidden" aria-hidden="true" />
            <ul className="space-y-2.5 text-sm text-ink-muted lg:hidden">
              {PERKS.map((p) => <li key={p.t} className="flex items-center gap-2.5"><span className="text-accent-500"><PerkIcon d={p.d1} /></span>{p.t}</li>)}
            </ul>
            <p className="mt-7 text-caption leading-relaxed text-ink-muted">بنستخدم إيميلك واسمك بس عشان نفتحلك حسابك وطلباتك. مش بنشوف باسورد جوجل بتاعك ولا بننشر حاجة باسمك.</p>
          </div>
        </AuthShell>
      );
    }

    export default function Login() {
      return <Suspense fallback={<Container className="py-12"><Skeleton className="mx-auto h-[28rem] max-w-4xl" /></Container>}><LoginForm /></Suspense>;
    }
