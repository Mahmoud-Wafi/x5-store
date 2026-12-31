"use client";
import { Logo } from "@/components/ui/Logo";
import { motion, useMotionValueEvent, useScroll, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Badge,
  IconButton,
  IconCart,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconClose,
  IconHeart,
  IconLogout,
  IconMenu,
  IconSearch,
  IconUser,
  Sheet,
} from "@/components/ui";
import { MegaMenu } from "@/components/store/MegaMenu";
import { MobileMenuDrawer } from "@/components/store/MobileMenuDrawer";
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
        <motion.span
          key={n}
          data-cart-count
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 20 }}
          className={cn(
            "num absolute -end-1 -top-1 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-navy-900 px-1 text-[10px] font-bold text-white ring-2 ring-white",
            className,
          )}
        >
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
        <motion.span
          key={n}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 20 }}
          className={cn(
            "num absolute -end-1 -top-1 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-white",
            className,
          )}
        >
          {n}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export function SearchSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="بحث">
      {open && <SearchBox onDone={onClose} />}
    </Sheet>
  );
}

/** شريط إعلانات نحيف علوي بأسلوب Town Team: رسالة واحدة واضحة وتدوير سلس. */
function AnnouncementBar({ promotions }: { promotions: ActivePromotion[] }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const count = promotions.length;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (count < 2 || paused || reduced) return;
    const id = setInterval(() => setIdx((x) => (x + 1) % count), 4500);
    return () => clearInterval(id);
  }, [count, paused, reduced]);

  if (!count) return null;
  const active = promotions[idx % count];
  const prev = () => setIdx((x) => (x - 1 + count) % count);
  const next = () => setIdx((x) => (x + 1) % count);

  return (
    <div
      role="region"
      aria-label="العروض الحالية"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative bg-[#1B1D24] text-white"
    >
      <div className="mx-auto flex h-9 max-w-shell items-center justify-between gap-2 px-[var(--gutter)]">
        {count > 1 ? (
          <button
            type="button"
            onClick={prev}
            aria-label="العرض السابق"
            className="hidden h-7 w-7 shrink-0 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white sm:grid"
          >
            <IconChevronRight size={14} />
          </button>
        ) : (
          <span className="hidden w-7 sm:block" aria-hidden />
        )}

        <div className="min-w-0 flex-1 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.2 }}
              className="text-center"
            >
              <Link
                href={active.href || "/search?on_sale=1"}
                className="inline-flex max-w-full items-center justify-center gap-2 text-[12px] font-medium tracking-wide text-white/95 transition-opacity hover:opacity-80 sm:text-[12.5px]"
              >
                <span className="truncate font-semibold">{active.name}</span>
                {active.text && active.text !== active.name && (
                  <span className="shrink-0 rounded-xs border border-white/30 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    <span dir={active.type === "percentage" ? "ltr" : "rtl"} className="inline-block">
                      {active.text}
                    </span>
                  </span>
                )}
                <span className="num hidden shrink-0 text-[11.5px] text-white/65 sm:inline">
                  حتى {dateAr(active.end_at)}
                </span>
              </Link>
            </motion.div>
          </AnimatePresence>
        </div>

        {count > 1 ? (
          <button
            type="button"
            onClick={next}
            aria-label="العرض التالي"
            className="hidden h-7 w-7 shrink-0 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white sm:grid"
          >
            <IconChevronLeft size={14} />
          </button>
        ) : (
          <span className="hidden w-7 sm:block" aria-hidden />
        )}
      </div>
    </div>
  );
}

export function Header({ collections, promotions = [] }: { collections: Collection[]; promotions?: ActivePromotion[] }) {
  const [compact, setCompact] = useState(false);
  const [menu, setMenu] = useState(false);
  const [searchSheet, setSearchSheet] = useState(false);
  const [searchBar, setSearchBar] = useState(false);
  const [mega, setMega] = useState<string | null>(null);
  const [acctOpen, setAcctOpen] = useState(false);
  const acctRef = useRef<HTMLDivElement>(null);
  const path = usePathname();
  const { scrollY } = useScroll();
  const { me, logout } = useCustomer();
  const wishCount = useWishlistTotal();
  const cartCount = useCartTotal();

  useMotionValueEvent(scrollY, "change", (y) => setCompact(y > 24));
  useEffect(() => {
    setMenu(false);
    setMega(null);
    setAcctOpen(false);
    setSearchBar(false);
  }, [path]);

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

  const navLinkCls = (active: boolean) =>
    cn(
      "group relative whitespace-nowrap px-3.5 py-2 text-[0.875rem] tracking-wide transition-colors duration-fast",
      active ? "font-bold text-navy-900" : "font-medium text-ink-muted hover:text-navy-900",
    );

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-navy-900 focus:px-4 focus:py-2 focus:font-bold focus:text-white"
      >
        تخطي إلى المحتوى
      </a>

      <AnnouncementBar promotions={promotions} />

      <header
        onMouseLeave={() => setMega(null)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setMega(null);
            setAcctOpen(false);
            setSearchBar(false);
          }
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setMega(null);
        }}
        className={cn(
          "sticky top-0 z-header border-b border-line bg-white/95 backdrop-blur-sm transition-shadow duration-base ease-out",
          compact && "shadow-sm",
        )}
      >
        <div
          className={cn(
            "mx-auto grid max-w-shell grid-cols-[1fr_auto_1fr] items-center gap-2 px-[var(--gutter)] transition-[height] duration-base ease-out lg:flex lg:justify-between lg:gap-6",
            compact ? "h-14 lg:h-16" : "h-[3.75rem] lg:h-[4.25rem]",
          )}
        >
          {/* Start (يمين في RTL): قائمة + بحث للموبايل، الشعار للديسكتوب */}
          <div className="flex items-center gap-0.5 justify-self-start lg:shrink-0">
            <IconButton
              aria-label="القائمة"
              className="lg:hidden"
              onClick={() => setMenu(true)}
            >
              <IconMenu size={22} />
            </IconButton>
            <IconButton
              aria-label="بحث"
              className="lg:hidden"
              onClick={() => setSearchSheet(true)}
            >
              <IconSearch size={20} />
            </IconButton>
            <Link
              href="/"
              dir="ltr"
              aria-label="Arabia Store الرئيسية"
              className="hidden items-center py-1 text-navy-900 lg:inline-flex"
            >
              <Logo className="h-6 xl:h-[1.65rem]" aria-hidden />
            </Link>
          </div>

          {/* Center: الشعار في منتصف الموبايل، وروابط التنقل في منتصف الديسكتوب */}
          <div className="justify-self-center lg:flex lg:flex-1 lg:justify-center">
            <Link
              href="/"
              dir="ltr"
              aria-label="Arabia Store الرئيسية"
              className="inline-flex h-11 items-center px-1 text-navy-900 lg:hidden"
            >
              <Logo className="h-5 sm:h-6" aria-hidden />
            </Link>

            <nav aria-label="الأقسام" className="hidden items-center gap-1 lg:flex">
              <Link
                href="/search?sort=new"
                onMouseEnter={() => setMega(null)}
                className={navLinkCls(false)}
              >
                <span>وصل حديثًا</span>
                <span
                  aria-hidden
                  className="absolute inset-x-3.5 -bottom-[1px] h-0.5 origin-center scale-x-0 bg-navy-900 transition-transform duration-base group-hover:scale-x-100"
                />
              </Link>

              {collections.map((c) => {
                const active = path === `/collections/${c.slug}`;
                const hovering = mega === c.slug;
                return (
                  <Link
                    key={c.id}
                    href={`/collections/${c.slug}`}
                    aria-current={active ? "page" : undefined}
                    aria-expanded={hovering}
                    onMouseEnter={() => {
                      setSearchBar(false);
                      setMega(c.slug);
                    }}
                    onFocus={() => setMega(c.slug)}
                    className={navLinkCls(active || hovering)}
                  >
                    <span>{c.name_ar}</span>
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-x-3.5 -bottom-[1px] h-0.5 origin-center bg-navy-900 transition-transform duration-base",
                        active || hovering ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                      )}
                    />
                  </Link>
                );
              })}

              <Link
                href="/search?on_sale=1"
                onMouseEnter={() => setMega(null)}
                className="group relative whitespace-nowrap px-3.5 py-2 text-[0.875rem] font-bold tracking-wide text-danger-fg transition-colors duration-fast hover:text-danger"
              >
                <span>تخفيضات</span>
                <span
                  aria-hidden
                  className="absolute inset-x-3.5 -bottom-[1px] h-0.5 origin-center scale-x-0 bg-danger transition-transform duration-base group-hover:scale-x-100"
                />
              </Link>
            </nav>
          </div>

          {/* End (شمال في RTL): أيقونات نظيفة بأسلوب Town Team */}
          <div className="flex items-center gap-0.5 justify-self-end sm:gap-1 lg:shrink-0">
            {/* بحث الديسكتوب (يفتح شريط بحث منسدل تحت الهيدر) */}
            <button
              type="button"
              aria-label={searchBar ? "إغلاق البحث" : "بحث"}
              aria-expanded={searchBar}
              onClick={() => {
                setMega(null);
                setAcctOpen(false);
                setSearchBar((v) => !v);
              }}
              className={cn(
                "hidden h-10 w-10 place-items-center rounded-full text-navy-900 transition-colors hover:bg-surface-muted lg:grid",
                searchBar && "bg-surface-muted",
              )}
            >
              {searchBar ? <IconClose size={20} /> : <IconSearch size={20} />}
            </button>

            {/* حسابي (ديسكتوب) */}
            <div ref={acctRef} className="relative hidden lg:block">
              {loggedIn ? (
                <>
                  <button
                    type="button"
                    aria-label="حسابي"
                    aria-expanded={acctOpen}
                    aria-haspopup="menu"
                    onClick={() => {
                      setSearchBar(false);
                      setAcctOpen((v) => !v);
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold text-navy-900 transition-colors hover:bg-surface-muted"
                  >
                    <span className="relative grid h-6 w-6 place-items-center">
                      <IconUser size={20} />
                      <span
                        className="absolute -end-0.5 -top-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white"
                        aria-hidden
                      />
                    </span>
                    <span className="hidden max-w-[6.5rem] truncate xl:inline" dir={me?.name ? undefined : "ltr"}>
                      {userLabel}
                    </span>
                    <IconChevronDown
                      size={14}
                      className={cn("hidden text-ink-muted transition-transform duration-fast xl:inline", acctOpen && "rotate-180")}
                    />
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
                        <Link
                          href="/account"
                          role="menuitem"
                          onClick={() => setAcctOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface-muted"
                        >
                          <IconUser size={16} /> حسابي وطلباتي
                        </Link>
                        <Link
                          href="/wishlist"
                          role="menuitem"
                          onClick={() => setAcctOpen(false)}
                          className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface-muted"
                        >
                          <span className="flex items-center gap-2"><IconHeart size={16} /> المفضلة</span>
                          {wishCount > 0 && (
                            <span className="num rounded-full bg-danger-bg px-2 py-0.5 text-[11px] font-bold text-danger-fg">
                              {wishCount}
                            </span>
                          )}
                        </Link>
                        <Link
                          href="/cart"
                          role="menuitem"
                          onClick={() => setAcctOpen(false)}
                          className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium hover:bg-surface-muted"
                        >
                          <span className="flex items-center gap-2"><IconCart size={16} /> السلة</span>
                          {cartCount > 0 && (
                            <span className="num rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-bold text-navy-900">
                              {cartCount}
                            </span>
                          )}
                        </Link>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={async () => {
                            setAcctOpen(false);
                            await logout();
                          }}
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
                  aria-label="تسجيل الدخول"
                  className="grid h-10 w-10 place-items-center rounded-full text-navy-900 transition-colors hover:bg-surface-muted"
                >
                  <IconUser size={20} />
                </Link>
              )}
            </div>

            {/* المفضلة (ديسكتوب فقط - الموبايل في الشريط السفلي والقائمة) */}
            <Link
              href="/wishlist"
              aria-label="المفضلة"
              className={cn(
                "relative hidden h-10 w-10 place-items-center rounded-full text-navy-900 transition-colors hover:bg-surface-muted lg:grid",
                path === "/wishlist" && "bg-surface-muted",
              )}
            >
              <IconHeart size={20} className={path === "/wishlist" ? "fill-navy-900" : ""} />
              <WishlistCount />
            </Link>

            {/* السلة (موبايل + ديسكتوب) */}
            <Link
              href="/cart"
              aria-label="السلة"
              data-cart-target
              className={cn(
                "relative grid h-10 w-10 place-items-center rounded-full text-navy-900 transition-colors hover:bg-surface-muted",
                path === "/cart" && "bg-surface-muted",
              )}
            >
              <IconCart size={20} />
              <CartCount />
            </Link>
          </div>
        </div>

        {/* شريط البحث المنسدل للديسكتوب (نمط Town Team) */}
        <AnimatePresence>
          {searchBar && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="hidden border-t border-line bg-white shadow-lift lg:block"
            >
              <div className="mx-auto max-w-3xl px-[var(--gutter)] py-5">
                <SearchBox onDone={() => setSearchBar(false)} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mega Menu للأقسام على الديسكتوب */}
        {mega && !searchBar && (() => {
          const c = collections.find((x) => x.slug === mega);
          return c ? (
            <div className="absolute inset-x-0 top-full hidden lg:block">
              <MegaMenu collection={c} onNavigate={() => setMega(null)} />
            </div>
          ) : null;
        })()}
      </header>

      {/* قائمة الموبايل الجانبية (Full-height Side Drawer) */}
      <MobileMenuDrawer
        open={menu}
        onClose={() => setMenu(false)}
        onOpenSearch={() => setSearchSheet(true)}
        collections={collections}
        me={me ?? null}
        wishCount={wishCount}
        cartCount={cartCount}
        onLogout={logout}
      />

      <SearchSheet open={searchSheet} onClose={() => setSearchSheet(false)} />
    </>
  );
}
