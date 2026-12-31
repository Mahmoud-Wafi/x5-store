"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { PageEnter } from "@/components/motion";
import { OtpInput } from "@/components/store/OtpInput";
import { Badge, Button, Container, Field, IconCart, IconHeart, IconLogout, Input, Skeleton } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { notifyAuthChange, requestOtp, useCustomer, verifyOtp } from "@/hooks/useAuth";

const RESEND_SECONDS = 60;
const MAX_PER_HOUR = 5; // بيطابق OTP_MAX_REQUESTS_PER_HOUR في الباك إند
const PHONE = /^1[0125]\d{8}$/;
const toLatin = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "");

/** مسار الرجوع لازم يبقى داخلي بس (منع open redirect) */
const safeNext = (n: string | null) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/");

function readSent(): number[] {
  try { const a: number[] = JSON.parse(sessionStorage.getItem("otp-sent") || "[]"); return a.filter((t) => Date.now() - t < 3600_000); } catch {
    return [];
  }
}

function LoginForm() {
      const router = useRouter();
      const next = safeNext(useSearchParams().get("next"));
      const { me, logout } = useCustomer();
      const [phone, setPhone] = useState("");
      const [code, setCode] = useState("");
      const [step, setStep] = useState<"phone" | "code">("phone");
      const [err, setErr] = useState("");
      const [busy, setBusy] = useState(false);
      const [left, setLeft] = useState(0);
      const [sentCount, setSentCount] = useState(0);
      useEffect(() => setSentCount(readSent().length), []);
      useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft((x) => x - 1), 1000); return () => clearTimeout(t); }, [left]);

      const local = toLatin(phone).replace(/^(20|0)/, ""); // 10 أرقام بعد +20
      const valid = PHONE.test(local);

      async function send(e?: React.FormEvent) {
        e?.preventDefault();
        if (!valid) { setErr("اكتب رقم موبايل مصري صحيح (مثال: 01012345678)"); return; }
        if (readSent().length >= MAX_PER_HOUR) { setErr("وصلت للحد الأقصى من الطلبات. جرّب بعد ساعة."); return; }
        setBusy(true); setErr("");
        try {
          await requestOtp(`+20${local}`);
          const all = [...readSent(), Date.now()];
          sessionStorage.setItem("otp-sent", JSON.stringify(all)); setSentCount(all.length);
          setStep("code"); setCode(""); setLeft(RESEND_SECONDS);
        } catch (x: any) { setErr(x.status === 429 ? "طلبت كود كتير. جرّب بعد شوية." : x.message); }
        finally { setBusy(false); }
      }
      async function verify(c = code) {
        if (c.length < 6) { setErr("اكتب الكود كامل (6 أرقام)"); return; }
        setBusy(true); setErr("");
        try { await verifyOtp(`+20${local}`, c); notifyAuthChange(); router.replace(next); router.refresh(); }
        catch (x: any) { setErr(x.message || "الكود غلط"); setCode(""); }
        finally { setBusy(false); }
      }

      if (me?.logged_in) {
        return (
          <PageEnter>
            <Container narrow className="grid min-h-[70dvh] place-items-center py-10">
              <div className="w-full max-w-sm space-y-5 rounded-2xl border border-line bg-surface p-6 text-center shadow-card md:p-8">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success-bg text-success-fg ring-8 ring-success-bg/50">
                  <span className="font-display text-2xl font-black">X5</span>
                </div>
                <div>
                  <Badge tone="success" className="mb-2">مسجل الدخول</Badge>
                  <h1 className="font-display text-2xl font-black">{me.name || "أهلاً بك"}</h1>
                  <p dir="ltr" className="num mt-1 text-sm text-ink-muted">{me.phone}</p>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link href="/wishlist" className={buttonClasses({ variant: "ghost", fullWidth: true })}><IconHeart size={18} /> المفضلة</Link>
                  <Link href="/cart" className={buttonClasses({ variant: "ghost", fullWidth: true })}><IconCart size={18} /> السلة</Link>
                </div>
                <Link href="/" className={buttonClasses({ fullWidth: true })}>تصفّح المتجر</Link>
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
              <h1 className="mb-1 text-3xl">{step === "phone" ? "تسجيل الدخول" : "اكتب الكود"}</h1>
              <p className="mb-6 text-ink-muted">{step === "phone" ? "هنبعتلك كود تحقق على واتساب." : <>بعتنا كود على واتساب <b dir="ltr" className="num">+20 {local}</b></>}</p>
              {step === "phone" ? (
                <form onSubmit={send} className="space-y-4" noValidate>
                  <Field label="رقم الموبايل" error={err} hint="بدون صفر في الأول أو معاه، الاتنين تمام">
                    <div dir="ltr" className="flex gap-2">
                      <span className="grid h-11 shrink-0 place-items-center rounded-md border border-line-control bg-surface-muted px-3 text-sm font-bold" aria-label="كود مصر">🇪🇬 +20</span>
                      <Input value={phone} onChange={(e) => { setPhone(e.target.value); setErr(""); }} inputMode="tel" autoComplete="tel-national" placeholder="1012345678" className="text-start" />
                    </div>
                  </Field>
                  <Button type="submit" size="lg" fullWidth loading={busy}>ابعتلي الكود</Button>
                </form>
              ) : (
                <div className="space-y-5">
                  <OtpInput value={code} onChange={(v) => { setCode(v); setErr(""); }} onComplete={verify} invalid={!!err} />
                  {err && <p role="alert" className="text-center text-sm font-medium text-danger">{err}</p>}
                  <Button size="lg" fullWidth loading={busy} onClick={() => verify()}>دخول</Button>
                  <div className="flex items-center justify-between text-sm">
                    <button type="button" className="font-bold text-navy-600 underline" onClick={() => { setStep("phone"); setErr(""); }}>تغيير الرقم</button>
                    {left > 0 ? <span className="num text-ink-muted" aria-live="polite">إعادة الإرسال بعد {left} ث</span>
                      : <button type="button" disabled={busy || sentCount >= MAX_PER_HOUR} className="font-bold text-navy-600 underline disabled:text-neutral-400 disabled:no-underline" onClick={() => send()}>
                        {sentCount >= MAX_PER_HOUR ? "وصلت للحد الأقصى" : "إعادة إرسال الكود"}</button>}
                  </div>
                </div>
              )}
            </div>
          </Container>
        </PageEnter>
      );
    }

    export default function Login() {
      return <Suspense fallback={<Container narrow className="py-16"><Skeleton className="mx-auto h-80 max-w-sm" /></Container>}><LoginForm /></Suspense>;
    }
