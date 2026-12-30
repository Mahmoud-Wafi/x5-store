"use client";
import { useEffect, useState } from "react";
import { cn } from "@/lib/cn";

export function Countdown({ endAt, className }: { endAt: string; className?: string }) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const end = new Date(endAt).getTime();
    const tick = () => setLeft(Math.max(0, end - Date.now()));
    tick();
    const id = setInterval(tick, 60_000);
    return () => clearInterval(id);
  }, [endAt]);

  if (left === null || left <= 0) return null;
  const totalMins = Math.floor(left / 60_000);
  const days = Math.floor(totalMins / (60 * 24));
  const hours = Math.floor((totalMins % (60 * 24)) / 60);
  const mins = totalMins % 60;

  // اعرض العدّاد فقط لو باقي أقل من 7 أيام عشان يفضل فعّال وواضح
  if (days >= 7) return null;

  const text =
    days > 0
      ? `ينتهي خلال ${days} يوم و${hours} ساعة`
      : hours > 0
        ? `ينتهي خلال ${hours} ساعة و${mins} د`
        : `ينتهي خلال ${mins} دقيقة`;

  return (
    <span className={cn("num inline-flex items-center gap-1.5 rounded-full bg-navy-900/10 px-2.5 py-0.5 text-[11px] font-bold text-navy-900", className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-danger animate-pulse" aria-hidden />
      {text}
    </span>
  );
}

