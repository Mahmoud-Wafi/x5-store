import { cn } from "@/lib/cn";

/** بلوك بشيمر. حدّد الأبعاد بـclassName عشان يطابق التصميم النهائي ومفيش قفزة. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-md", className)} />;
}
