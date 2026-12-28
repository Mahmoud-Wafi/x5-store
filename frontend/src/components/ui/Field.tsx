"use client";
import { Children, cloneElement, forwardRef, isValidElement, useId, type InputHTMLAttributes, type ReactElement, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { IconChevronDown } from "./icons";

const control =
  "w-full rounded-md border bg-surface px-3.5 text-base text-ink shadow-xs placeholder:text-neutral-400 transition-[border-color,box-shadow,background-color] duration-fast " +
  "disabled:bg-neutral-100 disabled:text-neutral-500 disabled:shadow-none";
const border = (invalid?: boolean) => (invalid ? "border-danger bg-danger-bg/20" : "border-line-control hover:border-navy-400 focus:border-navy-900");

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ invalid, className, ...p }, ref) {
    return <input ref={ref} aria-invalid={invalid || undefined} className={cn(control, border(invalid), "h-11", className)} {...p} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  function Textarea({ invalid, className, rows = 3, ...p }, ref) {
    return <textarea ref={ref} rows={rows} aria-invalid={invalid || undefined} className={cn(control, border(invalid), "py-2.5", className)} {...p} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(
  function Select({ invalid, className, children, ...p }, ref) {
    return (
      <div className="relative">
        <select ref={ref} aria-invalid={invalid || undefined} className={cn(control, border(invalid), "h-11 appearance-none pe-3.5 ps-10", className)} {...p}>{children}</select>
        <IconChevronDown size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-neutral-500" />
      </div>
    );
  },
);

/** label + hint + error، بيربط الـid وaria-describedby لوحده. جوه RTL فالـlabel على اليمين. */
export function Field({ label, hint, error, required, children, className }: {
  label: string; hint?: string; error?: string; required?: boolean; children: ReactNode; className?: string;
}) {
  const id = useId();
  const hintId = `${id}-hint`, errId = `${id}-err`;
  const describedBy = [hint && hintId, error && errId].filter(Boolean).join(" ") || undefined;
  const only = Children.toArray(children)[0];
  const control = isValidElement(only)
    ? cloneElement(only as ReactElement<any>, { id, "aria-describedby": describedBy, invalid: !!error, required })
    : children;
  return (
    <div className={cn("space-y-1.5", className)}>
      <label htmlFor={id} className="block text-sm font-bold text-ink">
        {label}{required && <span className="ms-1 text-danger" aria-hidden>*</span>}
      </label>
      {control}
      {hint && !error && <p id={hintId} className="text-caption text-ink-muted">{hint}</p>}
      {error && <p id={errId} role="alert" className="text-caption font-medium text-danger">{error}</p>}
    </div>
  );
}

export const Checkbox = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: ReactNode }>(
  function Checkbox({ label, className, ...p }, ref) {
    return (
      <label className={cn("flex cursor-pointer items-center gap-2.5 text-sm", className)}>
        <input ref={ref} type="checkbox" className="peer sr-only" {...p} />
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-xs border border-line-control bg-surface text-navy-600 transition peer-checked:border-navy-600 peer-checked:bg-navy-600 peer-checked:text-white peer-focus-visible:shadow-focus [&>svg]:scale-0 peer-checked:[&>svg]:scale-100 [&>svg]:transition-transform">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
        </span>
        <span>{label}</span>
      </label>
    );
  },
);
