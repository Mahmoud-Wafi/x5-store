import { cn } from "@/lib/cn";
import { discountPercent, egp } from "@/lib/format";
import { Badge } from "./Badge";

/** السعر المعروض: مخفض + الأصلي متشطّب + نسبة الخصم. كله من حقول الـAPI (عرض فقط، مفيش حساب فلوس). */
export function Price({ base, sale, size = "md", showBadge = true, className }: {
  base: string | number; sale?: string | number | null; size?: "sm" | "md" | "lg"; showBadge?: boolean; className?: string;
}) {
  const pct = discountPercent(base, sale);
  const now = pct ? sale! : base;
  const text = { sm: "text-sm", md: "text-base", lg: "text-2xl" }[size];
  return (
    <div className={cn("price flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span className={cn("font-bold text-ink", pct > 0 && "text-danger-fg", text)}>{egp(now)}</span>
      {pct > 0 && (
        <>
          <del className={cn("text-neutral-400 decoration-neutral-400/80", size === "lg" ? "text-base" : "text-caption")} aria-label={`السعر قبل الخصم ${egp(base)}`}>{egp(base)}</del>
          {showBadge && <Badge tone="brand" className="num">-{pct}%</Badge>}
        </>
      )}
    </div>
  );
}
