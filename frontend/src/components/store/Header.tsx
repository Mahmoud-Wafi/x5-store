"use client";
import { motion, useMotionValueEvent, useScroll, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge, IconButton, IconCart, IconClose, IconMenu, IconSearch, IconUser, Input, Sheet } from "@/components/ui";
import { useCart } from "@/store/cart";
import { cn } from "@/lib/cn";
import { dur, ease } from "@/lib/motion";
import type { Collection } from "@/types";

function useCount() {
  const n = useCart((s) => s.items.reduce((a, i) => a + i.qty, 0));
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? n : 0; // بدون mismatch للـhydration (السلة في localStorage)
}

export function CartCount({ className }: { className?: string }) {
  const n = useCount();
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {n > 0 && (
        <motion.span key={n} data-cart-count initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 20 }}
          className={cn("num absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-yellow-400 px-1 text-[11px] font-bold text-navy-900", className)}>
          {n}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export function SearchSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <Sheet open={open} onClose={onClose} title="بحث">
      <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) { onClose(); router.push(`/search?q=${encodeURIComponent(q.trim())}`); } }} role="search" className="flex gap-2">
        <Input data-autofocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن منتج…" aria-label="ابحث عن منتج" enterKeyHint="search" />
        <IconButton type="submit" aria-label="بحث" variant="secondary"><IconSearch /></IconButton>
      </form>
    </Sheet>
  );
}

export function Header({ collections }: { collections: Collection[] }) {
  const [compact, setCompact] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const path = usePathname();
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => setCompact(y > 24));
  useEffect(() => setMenu(false), [path]);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-yellow-400 focus:px-4 focus:py-2 focus:font-bold">تخطي إلى المحتوى</a>
      <div className="bg-navy-900 text-white">
        <p className="mx-auto flex max-w-shell flex-wrap items-center justify-center gap-x-8 px-[var(--gutter)] py-2 text-center text-caption">
          <span>توصيل لكل محافظات مصر</span>
          <span className="hidden sm:inline">الدفع عند الاستلام</span>
          <span className="hidden md:inline">استبدال خلال 14 يوم</span>
        </p>
      </div>
      <header className={cn("sticky top-0 z-header border-b bg-white/95 backdrop-blur transition-[border-color] duration-base ease-out",
        compact ? "border-line" : "border-transparent")}>
        <div className={cn("relative mx-auto flex max-w-shell items-center gap-4 px-[var(--gutter)] transition-[height] duration-base ease-out", compact ? "h-14" : "h-16 md:h-[4.5rem]")}>
          <IconButton aria-label="القائمة" className="md:hidden" onClick={() => setMenu(true)}><IconMenu /></IconButton>
          <Link href="/" dir="ltr" aria-label="X5 الرئيسية" className="absolute start-1/2 flex h-11 -translate-x-1/2 items-center px-2 font-display text-[2rem] font-black leading-none text-navy-900 rtl:translate-x-1/2">X<span className="text-yellow-400">5</span></Link>
          <nav aria-label="الأقسام" className="hidden items-center gap-6 md:flex">
            {collections.map((c) => {
              const active = path === `/collections/${c.slug}`;
              return (
                <Link key={c.id} href={`/collections/${c.slug}`} aria-current={active ? "page" : undefined}
                  className={cn("py-2 text-[0.9375rem] transition-colors hover:text-ink", active ? "font-bold text-ink underline decoration-yellow-400 decoration-2 underline-offset-[10px]" : "text-ink-muted")}>
                  {c.name_ar}
                </Link>
              );
            })}
          </nav>
          <div className="ms-auto flex items-center gap-1">
            <IconButton aria-label="بحث" onClick={() => setSearch(true)}><IconSearch /></IconButton>
            <Link href="/login" aria-label="حسابي" className="hidden h-11 w-11 place-items-center rounded-md hover:bg-neutral-100 md:grid"><IconUser /></Link>
            <Link href="/cart" aria-label="السلة" data-cart-target className="relative grid h-11 w-11 place-items-center rounded-xs text-navy-900 hover:bg-neutral-100"><IconCart /><CartCount /></Link>
          </div>
        </div>
      </header>

      <Sheet open={menu} onClose={() => setMenu(false)} title="القائمة" side="end">
        <ul className="-mx-2">
          {collections.map((c) => (
            <li key={c.id}><Link href={`/collections/${c.slug}`} className="block rounded-md px-3 py-3 text-lg font-bold hover:bg-neutral-100">{c.name_ar}</Link></li>
          ))}
          <li className="mt-2 border-t border-line pt-2"><Link href="/size-guide" className="block rounded-md px-3 py-3 hover:bg-neutral-100">دليل المقاسات</Link></li>
          <li><Link href="/shipping" className="block rounded-md px-3 py-3 hover:bg-neutral-100">الشحن والتوصيل</Link></li>
          <li><Link href="/returns" className="block rounded-md px-3 py-3 hover:bg-neutral-100">الاستبدال والاسترجاع</Link></li>
          <li><Link href="/contact" className="block rounded-md px-3 py-3 hover:bg-neutral-100">تواصل معنا</Link></li>
        </ul>
      </Sheet>
      <SearchSheet open={search} onClose={() => setSearch(false)} />
    </>
  );
}
