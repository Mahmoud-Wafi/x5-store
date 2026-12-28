"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { IconHeart, useToast } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useWishlist } from "@/store/wishlist";
import type { ProductListItem } from "@/types";

export function WishlistButton({
  product,
  variant = "overlay",
  className,
}: {
  product: ProductListItem;
  variant?: "overlay" | "button";
  className?: string;
}) {
  const savedInStore = useWishlist((s) => s.items.some((x) => x.id === product.id));
  const toggle = useWishlist((s) => s.toggle);
  const toast = useToast();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const saved = mounted && savedInStore;

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggle(product);
    toast.success(added ? "اتضاف للمفضلة" : "اتشال من المفضلة");
  };

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={saved}
        aria-label={saved ? `إزالة من المفضلة: ${product.name_ar}` : `إضافة للمفضلة: ${product.name_ar}`}
        className={cn(
          "inline-flex h-[3.25rem] w-[3.25rem] shrink-0 items-center justify-center rounded-md border transition-[background-color,border-color,color,transform] duration-fast active:scale-95",
          saved
            ? "border-danger/30 bg-danger-bg text-danger"
            : "border-line-strong bg-surface text-navy-900 hover:border-navy-900 hover:bg-neutral-50",
          className,
        )}
      >
        <motion.span key={saved ? "on" : "off"} initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 18 }}>
          <IconHeart size={21} className={saved ? "fill-danger text-danger" : ""} />
        </motion.span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? `إزالة من المفضلة: ${product.name_ar}` : `إضافة للمفضلة: ${product.name_ar}`}
      className={cn(
        "surface-glass grid h-9 w-9 place-items-center rounded-full shadow-xs ring-1 ring-inset ring-black/5 transition-all duration-fast active:scale-90",
        saved
          ? "!bg-white text-danger"
          : "text-navy-900 hover:!bg-white hover:text-danger",
        className,
      )}
    >
      <motion.span key={saved ? "on" : "off"} initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 520, damping: 18 }}>
        <IconHeart size={18} className={saved ? "fill-danger text-danger" : ""} />
      </motion.span>
    </button>
  );
}

