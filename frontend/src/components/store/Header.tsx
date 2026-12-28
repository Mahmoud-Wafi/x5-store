"use client";
import { Logo } from "@/components/ui/Logo";
import { motion, useMotionValueEvent, useScroll, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Badge, IconButton, IconCart, IconChevronDown, IconHeart, IconLogout, IconMenu, IconSearch, IconUser, Sheet } from "@/components/ui";
import { MegaMenu } from "@/components/store/MegaMenu";
import { SearchBox } from "@/components/store/SearchBox";
import { shortPhone, useCustomer } from "@/hooks/useAuth";
import { useCart } from "@/store/cart";
import { useWishlist } from "@/store/wishlist";
import { cn } from "@/lib/cn";
import { dateAr } from "@/lib/format";
import type { ActivePromotion, Collection } from "@/types";

function useCartTotal() {
  const n = useCart((s) => s.items.reduce((a, i) => a + i.qty, 0));
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? n : 0; // بدون mismatch للـhydration (السلة في localStorage)
}

function useWishlistTotal() {
  const n = useWishlist((s) => s.items.length);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? n : 0;
}

export function CartCount({ className }: { className?: string }) {
  const n = useCartTotal();
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {n > 0 && (
        <motion.span key={n} data-cart-count initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 20 }}
          className={cn("num absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-yellow-400 px-1 text-[11px] font-black text-navy-900 ring-2 ring-white", className)}>
          {n}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export function WishlistCount({ className }: { className?: string }) {
  const n = useWishlistTotal();
  return (
    <AnimatePresence initial={false} mode="popLayout">
      {n > 0 && (
        <motion.span key={n} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 20 }}
          className={cn("num absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-black text-white ring-2 ring-white", className)}>
          {n}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export function SearchSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return <Sheet open={open} onClose={onClose} title="بحث">{open && <SearchBox onDone={onClose} />}</Sheet>;
}

export function Header({ collections, promotions = [] }: { collections: Collection[]; promotions?: ActivePromotion[] }) {
  const [compact, setCompact] = useState(false);
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [mega, setMega] = useState<string | null>(null);
  const [acctOpen, setAcctOpen] = useState(false);
  const acctRef = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const { scrollY } = useScroll();
  const { me, logout } = useCustomer();
  const wishCount = useWishlistTotal();
  const cartCount = useCartTotal();

  useMotionValueEvent(scrollY, "change", (y) => setCompact(y > 24));
  useEffect(() => { setMenu(false); setMega(null); setAcctOpen(false); }, [path]);
  useEffect(() => {
    if (!acctOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!acctRef.current?.contains(e.target as Node)) setAcctOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [acctOpen]);

  const loggedIn = !!me?.logged_in;
  const userLabel = me?.name?.trim() || shortPhone(me?.phone);

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-yellow-400 focus:px-4 focus:py-2 focus:font-bold">تخطي إلى المحتوى</a>

      {promotions.length > 0 && (
        <div role="region" aria-label="العروض الحالية" className="promo-surface text-navy-900">
          <div className="mx-auto flex max-w-shell flex-wrap items-center justify-center gap-x-6 gap-y-1 px-[var(--gutter)] py-2 text-center text-caption font-bold">
            {promotions.map((p) => (
              <Link key={p.id} href={p.href || "/search?on_sale=1"} className="group inline-flex flex-wrap items-center justify-center gap-x-2">
                <span className="relative flex h-2 w-2" aria-hidden>
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-navy-900 opacity-40" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-navy-900" />
                </span>
                <span className="group-hover:underline">{p.name}</span>
                {p.text && p.text !== p.name && (
                  <span className="rounded-full bg-navy-900 px-2 py-0.5 text-[11px] font-black text-white shadow-xs" dir={p.type === "percentage" ? "ltr" : "rtl"}>{p.text}</span>
                )}
                <span className="text-[12px] font-medium text-navy-900/80">لحد {dateAr(p.end_at)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="bg-navy-900 text-white/90">
        <p className="mx-auto flex max-w-shell flex-wrap items-center justify-center gap-x-6 px-[var(--gutter)] py-1.5 text-center text-[12px]">
          <span>توصيل لكل محافظات مصر</span>
          <span aria-hidden className="hidden text-yellow-400/70 sm:inline">•</span>
          <span className="hidden sm:inline">الدفع عند الاستلام</span>
          <span aria-hidden className="hidden text-yellow-400/70 md:inline">•</span>
          <span className="hidden md:inline">استبدال سهل</span>
        </p>
      </div>

      <header
        onMouseLeave={() => setMega(null)}
        onKeyDown={(e) => { if (e.key === "Escape") { setMega(null); setAcctOpen(false); } }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setMega(null); }}
        className={cn(
          "surface-glass sticky top-0 z-header border-b transition-[border-color,box-shadow] duration-base ease-out",
          compact ? "border-line shadow-sm" : "border-line/60",
        )}
      >
        <div className={cn(
          "mx-auto flex max-w-shell items-center justify-between gap-2 px-[var(--gutter)] transition-[height] duration-base ease-out sm:gap-4",
          compact ? "h-14" : "h-16 md:h-[4.5rem]",
        )}>
          {/* المنطقة 1: زر القائمة (موبايل/تابلت) + الشعار */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <IconButton aria-label="القائمة" className="rounded-full lg:hidden" onClick={() => setMenu(true)}>
              <IconMenu />
            </IconButton>
            <Link
              href="/"
              dir="ltr"
              aria-label="X5 الرئيسية"
              className="group inline-flex h-11 items-center gap-1.5 rounded-full px-1 font-display text-[1.8rem] font-black leading-none text-navy-900 transition-transform hover:scale-[1.03] sm:text-[2rem]"
            >
              <Logo className="h-6" aria-hidden />
            </Link>
          </div>

          {/* المنطقة 2: روابط الأقسام في الوسط */}
          <nav aria-label="الأقسام" className="hidden items-center gap-1 rounded-full bg-surface-muted/90 p-1 ring-1 ring-inset ring-line/80 lg:flex">
            {collections.map((c) => {
              const active = path === `/collections/${c.slug}`;
              return (
                <Link
                  key={c.id}
                  href={`/collections/${c.slug}`}
                  aria-current={active ? "page" : undefined}
                  aria-expanded={mega === c.slug}
                  onMouseEnter={() => setMega(c.slug)}
                  onFocus={() => setMega(c.slug)}
                  className={cn(
                    "whitespace-nowrap rounded-full px-4 py-1.5 text-[0.9rem] transition-all duration-fast",
                    active
                      ? "bg-navy-900 font-bold text-white shadow-xs"
                      : "text-ink-muted hover:bg-white hover:text-navy-900",
                  )}
                >
                  {c.name_ar}
                </Link>
              );
            })}
            <Link
              href="/search?on_sale=1"
              className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-1.5 text-[0.9rem] font-bold transition-all duration-fast",
                path === "/search"
                  ? "bg-yellow-400 text-navy-900 shadow-xs"
                  : "text-navy-900 hover:bg-yellow-100",
              )}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-yellow-500" aria-hidden />
              <span>العروض</span>
            </Link>
          </nav>

          {/* المنطقة 3: البحث + المفضلة + السلة + حالة الحساب */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
            {/* زر البحث العريض على الشاشات الكبيرة */}
            <button
              type="button"
              onClick={() => setSearch(true)}
              aria-label="بحث"
              className="hidden h-10 items-center gap-2 rounded-full border border-line bg-surface-muted px-3.5 text-sm text-ink-muted transition-colors hover:border-line-strong hover:bg-white hover:text-ink xl:flex"
            >
              <IconSearch size={17} />
              <span className="pe-4">ابحث عن منتج…</span>
            </button>
            <IconButton aria-label="بحث" className="rounded-full xl:hidden" onClick={() => setSearch(true)}>
              <IconSearch />
            </IconButton>

            {/* المفضلة */}
            <Link
              href="/wishlist"
              aria-label="المفضلة"
              className={cn(
                "relative grid h-10 w-10 place-items-center rounded-full text-navy-900 transition-colors hover:bg-neutral-100 sm:h-11 sm:w-11",
                path === "/wishlist" && "bg-danger-bg text-danger",
              )}
            >
              <IconHeart size={20} className={path === "/wishlist" ? "fill-danger" : ""} />
              <WishlistCount />
            </Link>

            {/* السلة */}
            <Link
              href="/cart"
              aria-label="السلة"
              data-cart-target
              className={cn(
                "relative grid h-10 w-10 place-items-center rounded-full text-navy-900 transition-colors hover:bg-neutral-100 sm:h-11 sm:w-11",
                path === "/cart" && "bg-navy-900/6",
              )}
            >
              <IconCart size={20} />
              <CartCount />
            </Link>

            {/* حالة الدخول / الحساب */}
            <div ref={acctRef} className="relative hidden sm:block">
              {loggedIn ? (
                <>
                  <button
                    type="button"
                    aria-expanded={acctOpen}
                    aria-haspopup="menu"
                    onClick={() => setAcctOpen((v) => !v)}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-navy-900 px-3.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-navy-700"
                  >
                    <span className="h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-emerald-400/30" aria-hidden />
                    <span className="max-w-[7rem] truncate" dir={me?.name ? undefined : "ltr"}>{userLabel}</span>
                    <IconChevronDown size={15} className={cn("transition-transform duration-fast", acctOpen && "rotate-180")} />
                  </button>
                  <AnimatePresence>
                    {acctOpen && (
                      <motion.div
                        role="menu"
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.98 }}
                        transition={{ duration: 0.16 }}
                        className="absolute end-0 top-[calc(100%+0.5rem)] z-50 w-60 overflow-hidden rounded-xl border border-line bg-white p-2 shadow-lift"
                      >
                        <div className="mb-1 rounded-lg bg-surface-muted px-3 py-2.5">
                          <Badge tone="success" className="mb-1">مسجل الدخول</Badge>
                          {me?.name && <div className="text-sm font-bold text-ink">{me.name}</div>}
                          <div dir="ltr" className="num text-caption text-ink-muted">{me?.phone}</div>
                        </div>
                        <Link href="/wishlist" role="menuitem" onClick={() => setAcctOpen(false)} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface-muted">
                          <span className="flex items-center gap-2"><IconHeart size={16} /> المفضلة</span>
                          {wishCount > 0 && <span className="num rounded-full bg-danger-bg px-2 py-0.5 text-[11px] font-bold text-danger-fg">{wishCount}</span>}
                        </Link>
                        <Link href="/cart" role="menuitem" onClick={() => setAcctOpen(false)} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface-muted">
                          <span className="flex items-center gap-2"><IconCart size={16} /> السلة</span>
                          {cartCount > 0 && <span className="num rounded-full bg-yellow-100 px-2 py-0.5 text-[11px] font-bold text-navy-900">{cartCount}</span>}
                        </Link>
                        <Link href="/account" role="menuitem" onClick={() => setAcctOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface-muted">
                          <IconUser size={16} /> حسابي وطلباتي
                        </Link>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={async () => { setAcctOpen(false); await logout(); }}
                          className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-line px-3 py-2 pt-2.5 text-sm font-bold text-danger hover:bg-danger-bg/60"
                        >
                          <IconLogout size={16} /> تسجيل الخروج
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong bg-white px-4 text-sm font-bold text-navy-900 transition-colors hover:border-navy-900 hover:bg-navy-900 hover:text-white"
                >
                  <IconUser size={17} />
                  <span>دخول</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {mega && (() => {
          const c = collections.find((x) => x.slug === mega);
          return c ? <div className="absolute inset-x-0 top-full hidden lg:block"><MegaMenu collection={c} onNavigate={() => setMega(null)} /></div> : null;
        })()}
      </header>

      <Sheet open={menu} onClose={() => setMenu(false)} title="القائمة" side="end">
        {/* كارت حالة الحساب في القائمة الجانبية */}
        <div className="mb-4 rounded-xl border border-line bg-surface-muted p-4">
          {loggedIn ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <Badge tone="success" className="mb-1">مسجل الدخول</Badge>
                  <div className="truncate text-sm font-bold text-ink">{me?.name || "عميل X5"}</div>
                  <div dir="ltr" className="num text-caption text-ink-muted">{me?.phone}</div>
                </div>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 ring-4 ring-emerald-500/20" aria-hidden />
              </div>
              <Link href="/account" onClick={() => setMenu(false)} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-navy-900 text-sm font-bold text-white hover:bg-navy-700">
                حسابي وطلباتي
              </Link>
              <button
                type="button"
                onClick={async () => { await logout(); setMenu(false); }}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-danger/25 bg-white text-sm font-bold text-danger hover:bg-danger-bg"
              >
                <IconLogout size={16} /> تسجيل الخروج
              </button>
            </div>
          ) : (
            <Link href="/login" className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-navy-900 text-sm font-bold text-white hover:bg-navy-700">
              <IconUser size={18} /> تسجيل الدخول
            </Link>
          )}
        </div>

        <ul className="space-y-1">
          {collections.map((c) => (
            <li key={c.id}><Link href={`/collections/${c.slug}`} className="flex items-center justify-between rounded-lg px-3.5 py-3 text-lg font-bold transition-colors hover:bg-neutral-100">{c.name_ar}</Link></li>
          ))}
          <li className="mt-3 border-t border-line pt-3">
            <Link href="/wishlist" className="flex items-center justify-between rounded-lg px-3.5 py-2.5 font-bold hover:bg-danger-bg/50">
              <span className="flex items-center gap-2"><IconHeart size={18} className="text-danger" /> المفضلة</span>
              {wishCount > 0 && <span className="num rounded-full bg-danger px-2 py-0.5 text-[11px] font-black text-white">{wishCount}</span>}
            </Link>
          </li>
          <li><Link href="/search?sort=new" className="block rounded-lg px-3.5 py-2.5 font-medium hover:bg-neutral-100">وصل حديثًا</Link></li>
          <li><Link href="/search?on_sale=1" className="flex items-center justify-between rounded-lg px-3.5 py-2.5 font-bold text-navy-900 hover:bg-yellow-50"><span>عروض وتخفيضات</span><span className="rounded-full bg-yellow-400 px-2 py-0.5 text-[11px]">خصم</span></Link></li>
          <li className="mt-3 border-t border-line pt-3"><Link href="/about" className="block rounded-lg px-3.5 py-2.5 text-ink-muted hover:bg-neutral-100 hover:text-ink">من نحن</Link></li>
          <li><Link href="/size-guide" className="block rounded-lg px-3.5 py-2.5 text-ink-muted hover:bg-neutral-100 hover:text-ink">دليل المقاسات</Link></li>
          <li><Link href="/shipping" className="block rounded-lg px-3.5 py-2.5 text-ink-muted hover:bg-neutral-100 hover:text-ink">الشحن والتوصيل</Link></li>
          <li><Link href="/returns" className="block rounded-lg px-3.5 py-2.5 text-ink-muted hover:bg-neutral-100 hover:text-ink">الاستبدال والاسترجاع</Link></li>
          <li><Link href="/contact" className="block rounded-lg px-3.5 py-2.5 text-ink-muted hover:bg-neutral-100 hover:text-ink">تواصل معنا</Link></li>
        </ul>
      </Sheet>
      <SearchSheet open={search} onClose={() => setSearch(false)} />
    </>
  );
}
