"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Badge,
  IconChevronLeft,
  IconClose,
  IconHeart,
  IconLogout,
  IconSearch,
  IconUser,
  IconWhatsapp,
} from "@/components/ui";
import { Logo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/brand";
import { waLink } from "@/lib/data";
import { cn } from "@/lib/cn";
import { dur, ease } from "@/lib/motion";
import type { Collection } from "@/types";

type CustomerMe = { logged_in: boolean; name?: string | null; email?: string | null; phone?: string | null } | null;

type Props = {
  open: boolean;
  onClose: () => void;
  onOpenSearch: () => void;
  collections: Collection[];
  me: CustomerMe;
  wishCount: number;
  cartCount: number;
  onLogout: () => Promise<void> | void;
};

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * قائمة موبايل جانبية بارتفاع الشاشة الكامل على نمط متاجر الأزياء (Town Team AR):
 * تنزلق من اليمين في RTL، تضم شريط بحث سريع، أقسام قابلة للتوسيع (Accordion)،
 * روابط المفضلة والعروض وتتبع الطلب، وشريط حساب/دعم ثابت في الأسفل.
 */
export function MobileMenuDrawer({
  open,
  onClose,
  onOpenSearch,
  collections,
  me,
  wishCount,
  cartCount,
  onLogout,
}: Props) {
  const [expandedSlug, setExpandedSlug] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const loggedIn = !!me?.logged_in;

  useEffect(() => {
    if (!open) {
      setExpandedSlug(null);
      return;
    }
    triggerRef.current = document.activeElement as HTMLElement | null;
    const { overflow, paddingRight } = document.body.style;
    const sbw = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (sbw > 0) document.body.style.paddingRight = `${sbw}px`;

    const focusTimer = setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    }, 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const els = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (!els.length) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      triggerRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  const toggle = (slug: string) => setExpandedSlug((cur) => (cur === slug ? null : slug));

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-sheet lg:hidden" role="presentation">
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-navy-900/55 backdrop-blur-[1px]"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: dur.base, ease: ease.out }}
          />

          {/* Full-height Side Drawer from Start (Right in RTL) */}
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 36 }}
            className="fixed inset-y-0 right-0 flex h-dvh w-[min(88vw,350px)] flex-col bg-white shadow-lift outline-none"
          >
            {/* Header */}
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
              <span id={titleId} className="sr-only">القائمة الرئيسية</span>
              <Link href="/" onClick={onClose} dir="ltr" className="inline-flex items-center">
                <Logo className="h-5" aria-hidden />
              </Link>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق القائمة"
                className="grid h-10 w-10 place-items-center rounded-full text-navy-900 transition-colors hover:bg-surface-muted"
              >
                <IconClose size={20} />
              </button>
            </div>

            {/* Quick Search Button */}
            <div className="shrink-0 border-b border-line px-5 py-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setTimeout(onOpenSearch, 120);
                }}
                className="flex h-11 w-full items-center gap-2.5 rounded-md border border-line bg-surface-muted/70 px-3.5 text-sm text-ink-muted transition-colors hover:border-line-control hover:bg-white"
              >
                <IconSearch size={17} className="shrink-0 text-navy-900" />
                <span>ابحث عن منتج أو قسم…</span>
              </button>
            </div>

            {/* Scrollable Navigation Body */}
            <nav aria-label="أقسام المتجر" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {/* Highlighted Primary Links */}
              <div className="border-b border-line">
                <Link
                  href="/search?sort=new"
                  onClick={onClose}
                  className="flex min-h-[3.25rem] items-center justify-between border-b border-line/70 px-5 text-[15px] font-bold text-navy-900 transition-colors hover:bg-surface-muted/60"
                >
                  <span>وصل حديثًا</span>
                  <IconChevronLeft size={16} className="text-ink-muted" />
                </Link>

                {/* Accordion Collections */}
                {collections.map((c) => {
                  const isOpen = expandedSlug === c.slug;
                  const base = `/collections/${c.slug}`;
                  return (
                    <div key={c.id} className="border-b border-line/70 last:border-b-0">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggle(c.slug)}
                        className="flex min-h-[3.25rem] w-full items-center justify-between px-5 text-start text-[15px] font-bold text-navy-900 transition-colors hover:bg-surface-muted/60"
                      >
                        <span>{c.name_ar}</span>
                        <span
                          aria-hidden
                          className={cn(
                            "grid h-7 w-7 place-items-center text-lg font-normal text-ink-muted transition-transform duration-fast",
                            isOpen && "text-navy-900",
                          )}
                        >
                          {isOpen ? "−" : "+"}
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: ease.out }}
                            className="overflow-hidden bg-surface-muted/60"
                          >
                            <ul className="py-1.5">
                              <li>
                                <Link
                                  href={base}
                                  onClick={onClose}
                                  className="flex min-h-11 items-center justify-between px-7 text-sm font-semibold text-navy-900 hover:bg-white/70"
                                >
                                  <span>عرض كل {c.name_ar}</span>
                                  <IconChevronLeft size={14} className="text-ink-muted" />
                                </Link>
                              </li>
                              <li>
                                <Link
                                  href={`${base}?sort=new`}
                                  onClick={onClose}
                                  className="flex min-h-11 items-center px-7 text-sm text-ink-muted hover:bg-white/70 hover:text-navy-900"
                                >
                                  أحدث المنتجات
                                </Link>
                              </li>
                              <li>
                                <Link
                                  href={`${base}?sort=best`}
                                  onClick={onClose}
                                  className="flex min-h-11 items-center px-7 text-sm text-ink-muted hover:bg-white/70 hover:text-navy-900"
                                >
                                  الأكثر مبيعًا
                                </Link>
                              </li>
                              <li>
                                <Link
                                  href={`${base}?on_sale=1`}
                                  onClick={onClose}
                                  className="flex min-h-11 items-center justify-between px-7 text-sm font-bold text-danger-fg hover:bg-white/70"
                                >
                                  <span>تخفيضات {c.name_ar}</span>
                                  <span className="rounded-xs bg-navy-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    خصم
                                  </span>
                                </Link>
                              </li>
                            </ul>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}

                <Link
                  href="/search?on_sale=1"
                  onClick={onClose}
                  className="flex min-h-[3.25rem] items-center justify-between border-t border-line/70 px-5 text-[15px] font-bold text-danger-fg transition-colors hover:bg-surface-muted/60"
                >
                  <span>عروض وتخفيضات</span>
                  <span className="rounded-xs bg-danger px-2 py-0.5 text-[11px] font-bold text-white">خصم</span>
                </Link>
              </div>

              {/* Utility & Quick Access Links */}
              <div className="border-b border-line py-2">
                <Link
                  href="/wishlist"
                  onClick={onClose}
                  className="flex min-h-11 items-center justify-between px-5 text-sm font-semibold text-ink hover:bg-surface-muted/60"
                >
                  <span className="flex items-center gap-2.5">
                    <IconHeart size={17} /> المفضلة
                  </span>
                  {wishCount > 0 && (
                    <span className="num rounded-full bg-navy-900 px-2 py-0.5 text-[11px] font-bold text-white">
                      {wishCount}
                    </span>
                  )}
                </Link>
                <Link
                  href="/cart"
                  onClick={onClose}
                  className="flex min-h-11 items-center justify-between px-5 text-sm font-semibold text-ink hover:bg-surface-muted/60"
                >
                  <span>سلة التسوق</span>
                  {cartCount > 0 && (
                    <span className="num rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-bold text-navy-900">
                      {cartCount}
                    </span>
                  )}
                </Link>
                <Link
                  href="/track"
                  onClick={onClose}
                  className="flex min-h-11 items-center justify-between px-5 text-sm font-semibold text-ink hover:bg-surface-muted/60"
                >
                  <span>تتبع طلبك</span>
                  <IconChevronLeft size={15} className="text-ink-muted" />
                </Link>
              </div>

              {/* Customer Service Links */}
              <div className="py-2 text-sm text-ink-muted">
                <Link href="/size-guide" onClick={onClose} className="flex min-h-10 items-center px-5 hover:text-navy-900">
                  دليل المقاسات
                </Link>
                <Link href="/shipping" onClick={onClose} className="flex min-h-10 items-center px-5 hover:text-navy-900">
                  الشحن والتوصيل
                </Link>
                <Link href="/returns" onClick={onClose} className="flex min-h-10 items-center px-5 hover:text-navy-900">
                  الاستبدال والاسترجاع
                </Link>
                <Link href="/about" onClick={onClose} className="flex min-h-10 items-center px-5 hover:text-navy-900">
                  من نحن
                </Link>
                <Link href="/contact" onClick={onClose} className="flex min-h-10 items-center px-5 hover:text-navy-900">
                  تواصل معنا
                </Link>
              </div>
            </nav>

            {/* Sticky Drawer Footer: Account + WhatsApp Support */}
            <div className="safe-bottom shrink-0 space-y-2.5 border-t border-line bg-surface-muted/50 px-5 py-3.5">
              {loggedIn ? (
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href="/account"
                    onClick={onClose}
                    className="flex min-w-0 flex-1 items-center gap-2.5"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-900 text-white">
                      <IconUser size={16} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-navy-900">
                          {me?.name || "حسابي"}
                        </span>
                        <Badge tone="success" className="!px-1.5 !py-0 !text-[10px]">متصل</Badge>
                      </div>
                      <div dir="ltr" className="num truncate text-[11px] text-ink-muted">
                        {me?.email}
                      </div>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      await onLogout();
                      onClose();
                    }}
                    aria-label="تسجيل الخروج"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-line bg-white text-danger hover:bg-danger-bg"
                  >
                    <IconLogout size={16} />
                  </button>
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={onClose}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-navy-900 text-sm font-bold text-white transition-colors hover:bg-navy-700"
                >
                  <IconUser size={17} />
                  <span>تسجيل الدخول / حساب جديد</span>
                </Link>
              )}

              <a
                href={waLink("أهلاً، محتاج مساعدة من خدمة العملاء")}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-line-control bg-white text-sm font-semibold text-navy-900 transition-colors hover:border-navy-900"
              >
                <IconWhatsapp size={17} />
                <span>خدمة العملاء</span>
                <span dir="ltr" className="num text-xs text-ink-muted">{BRAND.phoneLocal}</span>
              </a>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

