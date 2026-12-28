"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IconClose, IconSearch } from "@/components/ui";

const SUGGESTIONS = ["كوليكشن الشتاء", "كوليكشن الصيف", "كوليكشن الأطفال", "هودي", "جاكيت", "بولو", "تيشيرت"];

export function SearchPageBar({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [val, setVal] = useState(initial);
  useEffect(() => setVal(initial), [initial]);

  const submit = (text: string) => {
    const clean = text.trim();
    router.push(clean ? `/search?q=${encodeURIComponent(clean)}` : "/search");
  };

  return (
    <div className="space-y-4">
      <form
        role="search"
        onSubmit={(e) => { e.preventDefault(); submit(val); }}
        className="mx-auto flex max-w-2xl items-center gap-2 rounded-full bg-white p-1.5 shadow-card ring-1 ring-inset ring-white/20"
      >
        <div className="relative flex-1">
          <IconSearch size={19} className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={val}
            onChange={(e) => setVal(e.target.value)}
            placeholder="ابحث باسم المنتج أو الكوليكشن (مثال: الشتاء، هودي، kids)…"
            aria-label="ابحث باسم المنتج أو الكوليكشن"
            enterKeyHint="search"
            className="h-11 w-full rounded-full bg-transparent pe-10 ps-11 text-base text-navy-900 placeholder:text-neutral-400 focus:outline-none focus:shadow-none"
          />
          {val && (
            <button
              type="button"
              onClick={() => { setVal(""); submit(""); }}
              aria-label="مسح البحث"
              className="absolute end-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-navy-900"
            >
              <IconClose size={14} />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-yellow-400 px-6 text-sm font-black text-navy-900 transition-colors hover:bg-yellow-300 active:scale-[0.98]"
        >
          بحث
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {SUGGESTIONS.map((s) => {
          const active = initial.trim() === s;
          return (
            <button
              key={s}
              type="button"
              onClick={() => { setVal(s); submit(s); }}
              className={
                active
                  ? "rounded-full bg-yellow-400 px-3.5 py-1.5 text-caption font-bold text-navy-900"
                  : "rounded-full bg-white/10 px-3.5 py-1.5 text-caption font-medium text-white/90 ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/20"
              }
            >
              {s}
            </button>
          );
        })}
      </div>
    </div>
  );
}

