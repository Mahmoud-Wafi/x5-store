"use client";
import { cn } from "@/lib/cn";
import { IconMinus, IconPlus } from "./icons";

export function QuantityStepper({ value, onChange, min = 1, max = 99, size = "md", label = "الكمية" }: {
  value: number; onChange: (n: number) => void; min?: number; max?: number; size?: "sm" | "md"; label?: string;
}) {
  const h = size === "sm" ? "h-10" : "h-11";
  const btn = cn("grid aspect-square place-items-center text-navy-900 transition-colors hover:bg-neutral-100 active:bg-neutral-200 disabled:opacity-35 disabled:hover:bg-transparent", h);
  return (
    <div role="group" aria-label={label} className={cn("inline-flex items-center overflow-hidden rounded-md border border-line-strong bg-surface shadow-xs", h)}>
      <button type="button" className={btn} aria-label="زيادة" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}><IconPlus size={16} /></button>
      <output aria-live="polite" className="num min-w-10 border-x border-line text-center text-sm font-bold text-ink">{value}</output>
      <button type="button" className={btn} aria-label="نقصان" disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}><IconMinus size={16} /></button>
    </div>
  );
}

export function ColorSwatch({ name, hex, selected, disabled, onSelect }: {
  name: string; hex?: string | null; selected?: boolean; disabled?: boolean; onSelect?: () => void;
}) {
  return (
    <button type="button" role="radio" aria-checked={!!selected} aria-label={name} title={name} disabled={disabled} onClick={onSelect}
      className={cn("relative grid h-10 w-10 place-items-center rounded-full border-2 transition-[border-color,transform,box-shadow] duration-fast",
        selected ? "scale-105 border-navy-900 shadow-sm" : "border-transparent hover:border-neutral-300", disabled && "opacity-40")}>
      <span className="h-7 w-7 rounded-full border border-black/15 shadow-inner" style={{ background: hex || "#ccc" }} />
      {disabled && <span aria-hidden className="absolute h-px w-8 rotate-45 bg-neutral-600" />}
    </button>
  );
}

export type SizeOption = { id: string | number; label: string; available: boolean };

export function SizePicker({ sizes, value, onChange }: { sizes: SizeOption[]; value: string | number | null; onChange: (id: string | number) => void }) {
  return (
    <div role="radiogroup" aria-label="المقاس" className="flex flex-wrap gap-2">
      {sizes.map((s) => {
        const sel = value === s.id;
        return (
          <button key={s.id} type="button" role="radio" aria-checked={sel} disabled={!s.available} onClick={() => onChange(s.id)}
            className={cn("relative h-11 min-w-12 overflow-hidden rounded-md border px-3.5 text-sm font-bold transition-[background-color,border-color,color,box-shadow,transform] duration-fast active:scale-[0.97]",
              sel ? "border-navy-900 bg-navy-900 text-white shadow-sm" : "border-line-strong bg-surface text-ink hover:border-navy-900 hover:bg-neutral-50",
              !s.available && "cursor-not-allowed border-line bg-neutral-50 text-neutral-400 hover:border-line hover:bg-neutral-50")}>
            <span className={cn(!s.available && "line-through")}>{s.label}</span>
            {!s.available && <span className="sr-only"> (غير متاح)</span>}
          </button>
        );
      })}
    </div>
  );
}
