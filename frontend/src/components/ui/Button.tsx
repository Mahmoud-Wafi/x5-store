"use client";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-yellow-400 text-navy-600 hover:bg-yellow-300 active:bg-yellow-500 shadow-sm",
  secondary: "bg-navy-600 text-white hover:bg-navy-700 active:bg-navy-800 shadow-sm",
  ghost: "bg-transparent text-navy-600 hover:bg-neutral-100 active:bg-neutral-200 border border-line-strong",
  danger: "bg-danger text-white hover:brightness-95 active:brightness-90",
};
const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm gap-1.5",
  md: "h-11 px-5 text-base gap-2",
  lg: "h-13 px-7 text-lg gap-2.5 min-h-[3.25rem]",
};

/** نفس شكل الزرار لأي عنصر تاني (مثلاً <Link>) */
export function buttonClasses(o: { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean; className?: string } = {}) {
  const { variant = "primary", size = "md", fullWidth, className } = o;
  return cn(
    "inline-flex select-none items-center justify-center rounded-md font-bold transition-[background,box-shadow,transform,opacity] duration-fast ease-out",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress",
    variants[variant], sizes[size], fullWidth && "w-full", className,
  );
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant; size?: ButtonSize; loading?: boolean; fullWidth?: boolean;
  icon?: ReactNode; iconEnd?: ReactNode;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, fullWidth, icon, iconEnd, className, children, disabled, type = "button", ...rest }, ref,
) {
  return (
    <button ref={ref} type={type} disabled={disabled || loading} aria-busy={loading || undefined}
            className={buttonClasses({ variant, size, fullWidth, className })} {...rest}>
      {loading ? <Spinner /> : icon}
      {children}
      {!loading && iconEnd}
    </button>
  );
});

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cn("h-4 w-4 animate-spin", className)} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export const IconButton = forwardRef<HTMLButtonElement, Omit<ButtonProps, "icon" | "iconEnd" | "fullWidth"> & { "aria-label": string }>(
  function IconButton({ variant = "ghost", size = "md", className, children, ...rest }, ref) {
    const box = { sm: "h-9 w-9", md: "h-11 w-11", lg: "h-12 w-12" }[size];
    return (
      <Button ref={ref} variant={variant} size={size} className={cn("!px-0", box, variant === "ghost" && "border-transparent", className)} {...rest}>
        {children}
      </Button>
    );
  },
);
