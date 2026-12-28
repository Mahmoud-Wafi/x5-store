"use client";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

const toLatin = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "");

/** ست خانات. بيقبل لصق الكود كله، وbackspace بيرجع للي قبله، وبيقبل أرقام عربي. اتجاه الإدخال LTR عشان الكود أرقام. */
export function OtpInput({ value, onChange, onComplete, invalid, length = 6 }: {
  value: string; onChange: (v: string) => void; onComplete?: (v: string) => void; invalid?: boolean; length?: number;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();
  useEffect(() => { focus(0); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const apply = (next: string, at: number) => {
    const v = next.slice(0, length);
    onChange(v);
    focus(Math.min(at, length - 1));
    if (v.length === length) onComplete?.(v);
  };
  return (
    <div dir="ltr" role="group" aria-label="كود التحقق" className="flex justify-center gap-2 sm:gap-3">
      {Array.from({ length }, (_, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} value={value[i] ?? ""} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={length} aria-label={`الرقم ${i + 1}`} aria-invalid={invalid || undefined}
          className={cn("h-14 w-11 rounded-md border bg-surface text-center text-2xl font-bold transition-[border-color,box-shadow] sm:h-16 sm:w-14", invalid ? "border-danger" : "border-line-control focus:border-navy-600")}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const d = toLatin(e.target.value); if (!d) return;
            if (d.length > 1) return apply(value.slice(0, i) + d + value.slice(i + d.length), i + d.length); // لصق/autofill
            apply(value.slice(0, i) + d + value.slice(i + 1), i + 1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") { e.preventDefault(); if (value[i]) onChange(value.slice(0, i) + value.slice(i + 1)); else if (i > 0) { onChange(value.slice(0, i - 1) + value.slice(i)); focus(i - 1); } }
            if (e.key === "ArrowLeft") focus(i - 1); if (e.key === "ArrowRight") focus(i + 1);
          }}
          onPaste={(e) => { e.preventDefault(); const d = toLatin(e.clipboardData.getData("text")); if (d) apply(d, d.length); }} />
      ))}
    </div>
  );
}
