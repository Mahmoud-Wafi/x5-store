import { cn } from "@/lib/cn";

// بدون "use client": بتتستخدم من السيرفر كومبوننتس (لينك بشكل زرار)
export type ButtonVariant = "primary" | "accent" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-navy-900 text-white hover:bg-navy-700 active:bg-navy-800",
  accent: "bg-accent-500 text-white hover:bg-accent-600 active:bg-accent-700",
  secondary: "bg-white text-navy-900 border border-navy-900/80 hover:bg-navy-900 hover:text-white hover:border-navy-900",
  ghost: "bg-transparent text-navy-900 hover:bg-surface-muted active:bg-surface-sunken border border-line-control hover:border-navy-900",
  danger: "bg-danger text-white shadow-xs hover:brightness-95 active:brightness-90",
};
const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm gap-1.5",
  md: "h-11 px-5 text-base gap-2",
  lg: "h-13 px-7 text-base md:text-lg gap-2.5 min-h-[3.25rem]",
};

/** نفس شكل الزرار لأي عنصر تاني (مثلاً <Link>) */
export function buttonClasses(o: { variant?: ButtonVariant; size?: ButtonSize; fullWidth?: boolean; className?: string } = {}) {
  const { variant = "primary", size = "md", fullWidth, className } = o;
  return cn(
    "inline-flex select-none items-center justify-center rounded-md font-semibold transition-[background-color,border-color,color,box-shadow,transform,opacity] duration-fast ease-out",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress",
    variants[variant], sizes[size], fullWidth && "w-full", className,
  );
}

