import { cn } from "@/lib/cn";

type LogoProps = {
  className?: string;
  /** "dark" للخلفيات الفاتحة، "light" للخلفيات الغامقة (الفوتر ولوحة التحكم). */
  tone?: "dark" | "light";
  /** "full" اللوجو الكامل (أيقونة + Arabia Store)، "mark" أيقونة الشماعة فقط. */
  variant?: "full" | "mark";
  "aria-hidden"?: boolean;
};

/** لوجو المتجر الرسمي (Arabia Store). المقاس بالارتفاع: className="h-6". */
export function Logo({ className = "h-6", tone = "dark", variant = "full", "aria-hidden": hidden }: LogoProps) {
  const isMark = variant === "mark";
  const src = isMark
    ? "/brand/arabia-store-icon-mark.svg"
    : tone === "light"
      ? "/brand/arabia-store-logo-white.svg"
      : "/brand/arabia-store-logo.svg";

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={hidden ? "" : "Arabia Store"}
      aria-hidden={hidden}
      draggable={false}
      width={isMark ? 214 : 789}
      height={111}
      className={cn("block w-auto shrink-0 select-none object-contain", className)}
    />
  );
}
