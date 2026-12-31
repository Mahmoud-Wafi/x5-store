"use client";
import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: string }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
const SRC = "https://accounts.google.com/gsi/client";

function loadScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SRC}"]`);
    const s = existing ?? Object.assign(document.createElement("script"), { src: SRC, async: true, defer: true });
    s.addEventListener("load", () => resolve());
    s.addEventListener("error", () => reject(new Error("load")));
    if (!existing) document.head.appendChild(s);
  });
}

/** زرار "المتابعة بحساب جوجل" الرسمي (Google Identity Services). الـ callback بيستلم الـ credential ويبعته للباك. */
export function GoogleSignInButton({ onCredential, onError }: { onCredential: (credential: string) => void; onError: (msg: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const cb = useRef(onCredential);
  cb.current = onCredential;

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let dead = false;
    loadScript()
      .then(() => {
        if (dead || !ref.current || !window.google) return;
        window.google.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (r) => cb.current(r.credential) });
        window.google.accounts.id.renderButton(ref.current, {
          type: "standard", theme: "outline", size: "large", shape: "rectangular", text: "continue_with", locale: "ar",
          width: Math.min(320, ref.current.parentElement?.clientWidth ?? 320),
        });
        setReady(true);
      })
      .catch(() => onError("مقدرناش نحمّل تسجيل جوجل. اتأكد من النت وجرّب تاني."));
    return () => { dead = true; };
  }, [onError]);

  if (!GOOGLE_CLIENT_ID) {
    return <p role="alert" className="rounded-md bg-surface-muted p-3 text-center text-sm text-ink-muted">تسجيل الدخول بجوجل لسه متفعّلش على الموقع.</p>;
  }
  return (
    <div className="flex min-h-[44px] justify-center" dir="ltr">
      <div ref={ref} />
      {!ready && <span className="sr-only">جاري تحميل زرار جوجل</span>}
    </div>
  );
}
