import type { ButtonHTMLAttributes } from "react";

export function Button({ className = "", ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={`rounded-lg bg-brand-yellow px-5 py-3 font-bold text-brand-navy transition hover:brightness-95 disabled:opacity-50 ${className}`}
    />
  );
}
