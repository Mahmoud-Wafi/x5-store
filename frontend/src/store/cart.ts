import { create } from "zustand";
import { persist } from "zustand/middleware";

type Item = { variant_id: number; qty: number; name: string; label: string; slug?: string; image?: string };
type CartState = {
  items: Item[];
  coupon: string;
  setCoupon: (c: string) => void;
  add: (i: Item) => void;
  setQty: (variant_id: number, qty: number) => void;
  remove: (variant_id: number) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      coupon: "",
      setCoupon: (coupon) => set({ coupon }),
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
      remove: (id) => set((s) => ({ items: s.items.filter((x) => x.variant_id !== id) })),
      clear: () => set({ items: [], coupon: "" }),
    }),
    { name: "x5-cart" }
  )
);
