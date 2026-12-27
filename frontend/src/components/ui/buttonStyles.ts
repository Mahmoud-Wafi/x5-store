import { cn } from "@/lib/cn";

// بدون "use client": بتتستخدم من السيرفر كومبوننتس (لينك بشكل زرار)
export type ButtonVariant = "primary" | "accent" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-navy-900 text-white hover:bg-navy-700 active:bg-navy-800",
  accent: "bg-yellow-400 text-navy-900 hover:bg-yellow-300 active:bg-yellow-500",
  secondary: "bg-white text-navy-900 border border-navy-900 hover:bg-navy-900 hover:text-white",
  ghost: "bg-transparent text-navy-900 hover:bg-neutral-100 active:bg-neutral-200 border border-line-strong",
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
    "inline-flex select-none items-center justify-center rounded-xs font-medium transition-[background,box-shadow,transform,opacity] duration-fast ease-out",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress",
    variants[variant], sizes[size], fullWidth && "w-full", className,
  );
}

