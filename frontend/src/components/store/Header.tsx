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
  IconCash,
  IconChevronDown,
  IconChevronLeft,
  IconHeart,
  IconLogout,
  IconMenu,
  IconReturn,
  IconSearch,
  IconTruck,
  IconUser,
  IconWhatsapp,
  Sheet,
} from "@/components/ui";
import { MegaMenu } from "@/components/store/MegaMenu";
import { SearchBox } from "@/components/store/SearchBox";
import { shortPhone, useCustomer } from "@/hooks/useAuth";
import { BRAND } from "@/lib/brand";
import { waLink } from "@/lib/data";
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
            "num absolute -end-1 -top-1 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-[#F2C443] px-1 text-[10px] font-black text-[#222338] ring-2 ring-white",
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
            "num absolute -end-1 -top-1 grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-danger px-1 text-[10px] font-black text-white ring-2 ring-white",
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
  return <Sheet open={open} onClose={onClose} title="بحث">{open && <SearchBox onDone={onClose} />}</Sheet>;
}

/** شريط العروض العلوي: صف واضح للديسكتوب، وتدوير تلقائي أنيق وسطر واحد على الموبايل. */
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

  return (
    <div
      role="region"
      aria-label="العروض الحالية"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative border-b border-[#222338]/12 bg-gradient-to-l from-[#F7D674] via-[#F2C443] to-[#E9B936] text-[#222338]"
    >
      <div className="mx-auto max-w-shell px-[var(--gutter)]">
        {/* ديسكتوب وتابلت: جميع العروض واضحة ومتوازنة */}
        <div className="hidden flex-wrap items-center justify-center gap-y-1.5 divide-x divide-x-reverse divide-[#222338]/15 py-2 md:flex">
          {promotions.map((p) => (
            <Link
              key={p.id}
              href={p.href || "/search?on_sale=1"}
              className="group inline-flex items-center gap-2 px-4 text-[12.5px] font-semibold transition-opacity hover:opacity-85 first:ps-0 last:pe-0"
            >
              <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden>
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#222338] opacity-40" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#222338]" />
              </span>
              <span className="font-bold group-hover:underline group-hover:underline-offset-4">{p.name}</span>
              {p.text && p.text !== p.name && (
                <span className="rounded-full bg-[#222338] px-2 py-0.5 text-[11px] font-black leading-none text-[#F2C443]">
                  <span dir={p.type === "percentage" ? "ltr" : "rtl"} className="inline-block">{p.text}</span>
                </span>
              )}
              <span className="num text-[11.5px] font-medium text-[#222338]/75">حتى {dateAr(p.end_at)}</span>
            </Link>
          ))}
        </div>

        {/* موبايل: إعلان واحد أنيق متغيّر تلقائيًا لمنع تكدّس السطور */}
        <div className="flex h-9 items-center justify-between gap-2 md:hidden">
          <div className="min-w-0 flex-1 overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
              >
                <Link
                  href={active.href || "/search?on_sale=1"}
                  className="flex items-center justify-center gap-2 truncate text-xs font-bold"
                >
                  <span className="truncate">{active.name}</span>
                  {active.text && active.text !== active.name && (
                    <span className="shrink-0 rounded-full bg-[#222338] px-2 py-0.5 text-[10px] font-black leading-none text-[#F2C443]">
                      <span dir={active.type === "percentage" ? "ltr" : "rtl"} className="inline-block">{active.text}</span>
                    </span>
                  )}
                  <span className="num hidden shrink-0 text-[11px] font-medium text-[#222338]/75 xs:inline sm:inline">
                    حتى {dateAr(active.end_at)}
                  </span>
                </Link>
              </motion.div>
            </AnimatePresence>
          </div>
          {count > 1 && (
            <div className="flex shrink-0 items-center gap-1" aria-label="تبديل العرض">
              {promotions.map((p, k) => (
                <button
                  key={p.id}
                  type="button"
                  aria-label={`عرض ${k + 1}`}
                  onClick={() => setIdx(k)}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    k === idx % count ? "w-4 bg-[#222338]" : "w-1.5 bg-[#222338]/30",
                  )}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** شريط الخدمات العلوي بأيقونات موحّدة ورابط واتساب تفاعلي. */
function ServiceUtilityBar() {
  return (
    <div className="border-b border-white/10 bg-[#222338] text-white/90">
      <div className="mx-auto flex max-w-shell items-center justify-between gap-3 px-[var(--gutter)] py-1.5 text-[11.5px] sm:justify-center sm:gap-7 sm:text-[12px]">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
          <IconTruck size={14} className="shrink-0 text-[#F2C443]" />
          <span>توصيل لكل محافظات مصر</span>
        </span>
        <span aria-hidden className="hidden text-white/20 sm:inline">|</span>
        <span className="hidden items-center gap-1.5 whitespace-nowrap font-medium sm:inline-flex">
          <IconCash size={14} className="shrink-0 text-[#F2C443]" />
          <span>الدفع عند الاستلام</span>
        </span>
        <span aria-hidden className="hidden text-white/20 md:inline">|</span>
        <span className="hidden items-center gap-1.5 whitespace-nowrap font-medium md:inline-flex">
          <IconReturn size={14} className="shrink-0 text-[#F2C443]" />
          <span>استبدال سهل</span>
        </span>
        <span aria-hidden className="hidden text-white/20 sm:inline">|</span>
        <a
          href={waLink("أهلاً X5، محتاج مساعدة")}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-[#F2C443] transition-colors hover:text-white"
        >
          <IconWhatsapp size={14} className="shrink-0 transition-transform group-hover:scale-110" />
          <span className="hidden sm:inline">واتساب:</span>
          <span dir="ltr" className="num">{BRAND.phoneLocal}</span>
        </a>
      </div>
    </div>
  );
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
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[100] focus:rounded-md focus:bg-[#F2C443] focus:px-4 focus:py-2 focus:font-bold focus:text-[#222338]"
      >
        تخطي إلى المحتوى
      </a>

      <AnnouncementBar promotions={promotions} />
      <ServiceUtilityBar />

      <header
        onMouseLeave={() => setMega(null)}
        onKeyDown={(e) => { if (e.key === "Escape") { setMega(null); setAcctOpen(false); } }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setMega(null); }}
        className={cn(
          "sticky top-0 z-header border-b bg-white/95 backdrop-blur-md transition-[border-color,box-shadow] duration-base ease-out",
          compact ? "border-line shadow-sm" : "border-line/70",
        )}
      >
        <div
          className={cn(
            "mx-auto grid max-w-shell grid-cols-[1fr_auto_1fr] items-center gap-2 px-[var(--gutter)] transition-[height] duration-base ease-out sm:gap-4",
            compact ? "h-14 md:h-16" : "h-16 md:h-[4.5rem]",
          )}
        >
          {/* Start (يمين في RTL): قائمة+بحث للموبايل، والشعار للديسكتوب */}
          <div className="flex items-center gap-1 justify-self-start">
            <IconButton aria-label="القائمة" className="rounded-full lg:hidden" onClick={() => setMenu(true)}>
              <IconMenu />
            </IconButton>
            <IconButton aria-label="بحث" className="rounded-full lg:hidden" onClick={() => setSearch(true)}>
              <IconSearch />
            </IconButton>
            <Link
              href="/"
              dir="ltr"
              aria-label="X5 الرئيسية"
              className="hidden items-center py-1 text-[#222338] transition-transform duration-fast hover:scale-[1.03] lg:inline-flex"
            >
              <Logo className="h-7 md:h-8" aria-hidden />
            </Link>
          </div>

          {/* Center: الشعار على الموبايل/التابلت، وروابط الأقسام على الديسكتوب */}
          <div className="justify-self-center">
            <Link
              href="/"
              dir="ltr"
              aria-label="X5 الرئيسية"
              className="inline-flex h-11 items-center px-2 text-[#222338] transition-transform hover:scale-[1.03] lg:hidden"
            >
              <Logo className="h-6 sm:h-7" aria-hidden />
            </Link>

            <nav aria-label="الأقسام" className="hidden items-center gap-1 lg:flex">
              {collections.map((c) => {
                const active = path === `/collections/${c.slug}`;
                const hovering = mega === c.slug;
                return (
                  <Link
                    key={c.id}
                    href={`/collections/${c.slug}`}
                    aria-current={active ? "page" : undefined}
                    aria-expanded={hovering}
                    onMouseEnter={() => setMega(c.slug)}
                    onFocus={() => setMega(c.slug)}
                    className={cn(
                      "group relative whitespace-nowrap px-3.5 py-2 text-[0.9375rem] transition-colors duration-fast",
                      active || hovering ? "font-bold text-[#222338]" : "font-medium text-ink-muted hover:text-[#222338]",
                    )}
                  >
                    <span>{c.name_ar}</span>
                    <span
                      aria-hidden
                      className={cn(
                        "absolute inset-x-3.5 -bottom-[1px] h-0.5 rounded-full bg-[#F2C443] transition-transform duration-base origin-center",
                        active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
                      )}
                    />
                  </Link>
                );
              })}
              <Link
                href="/search?on_sale=1"
                className={cn(
                  "group relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[0.9rem] font-bold transition-all duration-fast",
                  path === "/search"
                    ? "bg-[#222338] text-[#F2C443]"
                    : "bg-[#F2C443]/20 text-[#222338] hover:bg-[#F2C443]",
                )}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
                <span>العروض</span>
              </Link>
            </nav>
          </div>

          {/* End (شمال في RTL): البحث، المفضلة، السلة، والحساب */}
          <div className="flex items-center gap-1 justify-self-end sm:gap-1.5">
            <button
              type="button"
              onClick={() => setSearch(true)}
              aria-label="بحث"
              className="hidden h-10 w-52 items-center gap-2 rounded-full border border-line bg-[#FAF9F6] px-3.5 text-sm text-ink-muted transition-all hover:border-[#222338]/30 hover:bg-white hover:text-[#222338] xl:flex"
            >
              <IconSearch size={16} className="shrink-0 text-[#222338]/70" />
              <span className="truncate">ابحث عن منتج أو كوليكشن…</span>
            </button>
            <IconButton aria-label="بحث" className="hidden rounded-full lg:grid xl:hidden" onClick={() => setSearch(true)}>
              <IconSearch />
            </IconButton>

            {/* المفضلة */}
            <Link
              href="/wishlist"
              aria-label="المفضلة"
              className={cn(
                "relative grid h-10 w-10 place-items-center rounded-full text-[#222338] transition-colors hover:bg-neutral-100",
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
                "relative grid h-10 w-10 place-items-center rounded-full text-[#222338] transition-colors hover:bg-neutral-100",
                path === "/cart" && "bg-[#222338]/8",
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
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#222338] px-3.5 text-sm font-bold text-white transition-colors hover:bg-[#2E304B]"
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
                        <div className="mb-1 rounded-lg bg-[#FAF9F6] px-3 py-2.5">
                          <Badge tone="success" className="mb-1">مسجل الدخول</Badge>
                          {me?.name && <div className="text-sm font-bold text-ink">{me.name}</div>}
                          <div dir="ltr" className="num text-caption text-ink-muted">{me?.phone}</div>
                        </div>
                        <Link href="/wishlist" role="menuitem" onClick={() => setAcctOpen(false)} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium hover:bg-[#FAF9F6]">
                          <span className="flex items-center gap-2"><IconHeart size={16} /> المفضلة</span>
                          {wishCount > 0 && <span className="num rounded-full bg-danger-bg px-2 py-0.5 text-[11px] font-bold text-danger-fg">{wishCount}</span>}
                        </Link>
                        <Link href="/cart" role="menuitem" onClick={() => setAcctOpen(false)} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium hover:bg-[#FAF9F6]">
                          <span className="flex items-center gap-2"><IconCart size={16} /> السلة</span>
                          {cartCount > 0 && <span className="num rounded-full bg-yellow-100 px-2 py-0.5 text-[11px] font-bold text-[#222338]">{cartCount}</span>}
                        </Link>
                        <Link href="/account" role="menuitem" onClick={() => setAcctOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-[#FAF9F6]">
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
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#222338]/20 bg-white px-4 text-sm font-bold text-[#222338] transition-colors hover:border-[#222338] hover:bg-[#222338] hover:text-white"
                >
                  <IconUser size={16} />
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

      {/* قائمة الموبايل والتابلت */}
      <Sheet open={menu} onClose={() => setMenu(false)} title="القائمة" side="end">
        <div className="mb-4 rounded-xl border border-line bg-[#FAF9F6] p-4">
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
              <Link href="/account" onClick={() => setMenu(false)} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#222338] text-sm font-bold text-white hover:bg-[#2E304B]">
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
            <Link href="/login" onClick={() => setMenu(false)} className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#222338] text-sm font-bold text-white hover:bg-[#2E304B]">
              <IconUser size={18} /> تسجيل الدخول
            </Link>
          )}
        </div>

        <ul className="space-y-1">
          {collections.map((c) => (
            <li key={c.id}>
              <Link
                href={`/collections/${c.slug}`}
                onClick={() => setMenu(false)}
                className="flex items-center justify-between rounded-lg px-3.5 py-3 text-base font-bold text-[#222338] transition-colors hover:bg-[#FAF9F6]"
              >
                <span>{c.name_ar}</span>
                <IconChevronLeft size={16} className="text-ink-muted" />
              </Link>
            </li>
          ))}
          <li className="mt-3 border-t border-line pt-3">
            <Link href="/wishlist" onClick={() => setMenu(false)} className="flex items-center justify-between rounded-lg px-3.5 py-2.5 font-bold hover:bg-danger-bg/50">
              <span className="flex items-center gap-2"><IconHeart size={18} className="text-danger" /> المفضلة</span>
              {wishCount > 0 && <span className="num rounded-full bg-danger px-2 py-0.5 text-[11px] font-black text-white">{wishCount}</span>}
            </Link>
          </li>
          <li><Link href="/search?sort=new" onClick={() => setMenu(false)} className="block rounded-lg px-3.5 py-2.5 font-medium hover:bg-[#FAF9F6]">وصل حديثًا</Link></li>
          <li>
            <Link href="/search?on_sale=1" onClick={() => setMenu(false)} className="flex items-center justify-between rounded-lg px-3.5 py-2.5 font-bold text-[#222338] hover:bg-yellow-50">
              <span>عروض وتخفيضات</span>
              <span className="rounded-full bg-[#F2C443] px-2.5 py-0.5 text-[11px] font-black text-[#222338]">خصم</span>
            </Link>
          </li>
          <li><Link href="/track" onClick={() => setMenu(false)} className="block rounded-lg px-3.5 py-2.5 font-medium hover:bg-[#FAF9F6]">تتبع طلبك</Link></li>
          <li className="mt-3 border-t border-line pt-3"><Link href="/about" onClick={() => setMenu(false)} className="block rounded-lg px-3.5 py-2.5 text-ink-muted hover:bg-[#FAF9F6] hover:text-ink">من نحن</Link></li>
          <li><Link href="/size-guide" onClick={() => setMenu(false)} className="block rounded-lg px-3.5 py-2.5 text-ink-muted hover:bg-[#FAF9F6] hover:text-ink">دليل المقاسات</Link></li>
          <li><Link href="/shipping" onClick={() => setMenu(false)} className="block rounded-lg px-3.5 py-2.5 text-ink-muted hover:bg-[#FAF9F6] hover:text-ink">الشحن والتوصيل</Link></li>
          <li><Link href="/returns" onClick={() => setMenu(false)} className="block rounded-lg px-3.5 py-2.5 text-ink-muted hover:bg-[#FAF9F6] hover:text-ink">الاستبدال والاسترجاع</Link></li>
          <li><Link href="/contact" onClick={() => setMenu(false)} className="block rounded-lg px-3.5 py-2.5 text-ink-muted hover:bg-[#FAF9F6] hover:text-ink">تواصل معنا</Link></li>
        </ul>
      </Sheet>
      <SearchSheet open={search} onClose={() => setSearch(false)} />
    </>
  );
}
