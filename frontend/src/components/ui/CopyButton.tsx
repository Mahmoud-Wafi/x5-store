"use client";
import { useState } from "react";
import { IconCheck } from "@/components/ui";
import { cn } from "@/lib/cn";

export function CopyButton({ value, label = "نسخ", className }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      className={cn(
        "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold transition-colors",
        copied
          ? "border-success/30 bg-success-bg text-success-fg"
          : "border-line-strong bg-white text-navy-900 hover:border-navy-900 hover:bg-neutral-50",
        className,
      )}
    >
      {copied ? (
        <>
          <IconCheck size={12} /> تم النسخ
        </>
      ) : (
        label
      )}
    </button>
  );
}

