"use client";
import { useState } from "react";
import { Picture } from "@/components/ui/Picture";
import type { Img } from "@/types";

export function ProductGallery({ images, name }: { images: Img[]; name: string }) {
  const [i, setI] = useState(0);
  if (!images.length)
    return (
      <div className="grid aspect-[3/4] place-items-center rounded-xl bg-gray-50">
        <span className="font-display text-9xl font-black text-brand-navy/10">X5</span>
      </div>
    );
  const cur = images[i];
  return (
    <div className="space-y-3">
      <Picture image={cur} alt={cur.alt || name} priority sizes="(min-width:768px) 50vw, 100vw" className="aspect-[3/4] w-full rounded-xl bg-gray-50 object-cover" />
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((im, k) => (
            <Picture key={k} image={im} sizes="64px" onClick={() => setI(k)}
                 className={`h-20 w-16 shrink-0 cursor-pointer rounded object-cover ${k === i ? "ring-2 ring-brand-yellow" : "opacity-70"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
