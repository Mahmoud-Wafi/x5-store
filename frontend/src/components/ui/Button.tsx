"use client";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./buttonStyles";
export { buttonClasses };
export type { ButtonSize, ButtonVariant };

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
