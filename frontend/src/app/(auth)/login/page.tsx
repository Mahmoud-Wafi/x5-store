"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { requestOtp, verifyOtp } from "@/hooks/useAuth";

export default function Login() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState("");
  return (
    <div className="mx-auto mt-16 max-w-sm space-y-3 px-4">
      <h1 className="text-xl text-brand-navy">تسجيل الدخول</h1>
      <input placeholder="رقم الموبايل" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded border p-2" dir="ltr" />
      {sent && <input placeholder="الكود" value={code} onChange={(e) => setCode(e.target.value)} className="w-full rounded border p-2" dir="ltr" />}
      {err && <p className="text-red-600">{err}</p>}
      {!sent ? (
        <Button onClick={() => requestOtp(phone).then(() => setSent(true)).catch((e) => setErr(e.message))}>ابعتلي الكود</Button>
      ) : (
        <Button onClick={() => verifyOtp(phone, code).then(() => router.push("/")).catch((e) => setErr(e.message))}>دخول</Button>
      )}
    </div>
  );
}
