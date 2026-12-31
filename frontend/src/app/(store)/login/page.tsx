"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useState } from "react";
import { PageEnter } from "@/components/motion";
import { GoogleSignInButton } from "@/components/store/GoogleSignInButton";
import { Badge, Button, Container, IconCart, IconHeart, IconLogout, Input, Skeleton } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { linkOldOrder, loginWithGoogle, notifyAuthChange, useCustomer } from "@/hooks/useAuth";

/** مسار الرجوع لازم يبقى داخلي بس (منع open redirect) */
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/");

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
        return (
          <PageEnter>
            <Container narrow className="grid min-h-[70dvh] place-items-center py-10">
              <div className="w-full max-w-sm space-y-5 rounded-2xl border border-line bg-surface p-6 text-center shadow-card md:p-8">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success-bg text-success-fg ring-8 ring-success-bg/50">
                  <span className="font-display text-2xl font-black">AS</span>
                </div>
                <div>
                  <Badge tone="success" className="mb-2">مسجل الدخول</Badge>
                  <h1 className="font-display text-2xl font-black">{me.name || "أهلاً بك"}</h1>
                  <p dir="ltr" className="mt-1 text-sm text-ink-muted">{me.email}</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link href="/wishlist" className={buttonClasses({ variant: "ghost", fullWidth: true })}><IconHeart size={18} /> المفضلة</Link>
                  <Link href="/cart" className={buttonClasses({ variant: "ghost", fullWidth: true })}><IconCart size={18} /> السلة</Link>
                </div>
                <Link href="/" className={buttonClasses({ fullWidth: true })}>تصفّح المتجر</Link>
                <details className="rounded-md border border-line p-3 text-start">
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
            </Container>
          </PageEnter>
        );
      }

      return (
        <PageEnter>
          <Container narrow className="grid min-h-[70dvh] place-items-center py-10">
            <div className="w-full max-w-sm rounded-lg border border-line bg-surface p-6 md:p-8">
              <h1 className="mb-1 text-3xl">تسجيل الدخول</h1>
              <p className="mb-6 text-ink-muted">ادخل بحساب جوجل بضغطة واحدة، من غير باسورد ولا كود.</p>
              <div className={busy ? "pointer-events-none opacity-60" : ""}>
                <GoogleSignInButton onCredential={onCredential} onError={onError} />
              </div>
              {err && <p role="alert" className="mt-4 text-center text-sm font-medium text-danger">{err}</p>}
              <p className="mt-6 text-center text-caption text-ink-muted">بنستخدم إيميلك واسمك بس عشان نفتحلك حسابك وطلباتك.</p>
            </div>
          </Container>
        </PageEnter>
      );
    }

    export default function Login() {
      return <Suspense fallback={<Container narrow className="py-16"><Skeleton className="mx-auto h-80 max-w-sm" /></Container>}><LoginForm /></Suspense>;
    }
