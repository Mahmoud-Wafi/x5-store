"use client";
import { useState } from "react";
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
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={cur.url} alt={cur.alt || name} width={cur.width} height={cur.height} className="aspect-[3/4] w-full rounded-xl bg-gray-50 object-cover" />
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((im, k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={k} src={im.url} alt={im.alt} loading="lazy" onClick={() => setI(k)}
                 className={`h-20 w-16 shrink-0 cursor-pointer rounded object-cover ${k === i ? "ring-2 ring-brand-yellow" : "opacity-70"}`} />
          ))}
        </div>
      )}
    </div>
  );
}
