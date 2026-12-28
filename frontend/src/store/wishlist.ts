import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ProductListItem } from "@/types";

type WishlistState = {
  items: ProductListItem[];
  toggle: (p: ProductListItem) => boolean; // returns true if added, false if removed
  remove: (id: number) => void;
  has: (id: number) => boolean;
  clear: () => void;
  replaceAll: (items: ProductListItem[]) => void;
};

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      toggle: (p) => {
        const exists = get().items.some((x) => x.id === p.id);
        set((s) => ({
          items: exists ? s.items.filter((x) => x.id !== p.id) : [p, ...s.items],
        }));
        return !exists;
      },
      remove: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
      has: (id) => get().items.some((x) => x.id === id),
      clear: () => set({ items: [] }),
      replaceAll: (items) => set({ items }),
    }),
    { name: "x5-wishlist" },
  ),
);

