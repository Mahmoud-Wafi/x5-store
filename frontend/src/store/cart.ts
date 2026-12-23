import { create } from "zustand";
import { persist } from "zustand/middleware";

type Item = { variant_id: number; qty: number; name: string; label: string };
type CartState = {
  items: Item[];
  add: (i: Item) => void;
  setQty: (variant_id: number, qty: number) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (i) =>
        set((s) => {
          const ex = s.items.find((x) => x.variant_id === i.variant_id);
          return {
            items: ex
              ? s.items.map((x) => (x.variant_id === i.variant_id ? { ...x, qty: x.qty + i.qty } : x))
              : [...s.items, i],
          };
        }),
      setQty: (id, qty) =>
        set((s) => ({ items: s.items.map((x) => (x.variant_id === id ? { ...x, qty } : x)).filter((x) => x.qty > 0) })),
      clear: () => set({ items: [] }),
    }),
    { name: "x5-cart" }
  )
);
