"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Container, IconWhatsapp } from "@/components/ui";
import { Logo } from "@/components/ui/Logo";
import { BRAND, FULL_ADDRESS } from "@/lib/brand";
import { waLink } from "@/lib/data";
import { ease } from "@/lib/motion";
import type { Collection } from "@/types";

/**
 * قسم فوتر قابل للطي (Accordion) على الموبايل فقط، ومفتوح دائماً على الديسكتوب (md+).
 * مستوحى من أسلوب متاجر الأزياء (Town Team AR) لمنع طول الفوتر على الشاشات الصغيرة.
 */
function FooterGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-white/10 md:border-b-0">
      {/* عنوان قابل للضغط على الموبايل */}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-12 w-full items-center justify-between py-2 text-start text-sm font-bold tracking-wide text-white md:hidden"
      >
        <span>{title}</span>
        <span aria-hidden className="text-lg font-normal leading-none text-white/70">
          {open ? "−" : "+"}
        </span>
      </button>

      {/* عنوان ثابت على الديسكتوب */}
      <h3 className="mb-3.5 hidden text-sm font-bold tracking-wide text-white md:block">
        {title}
      </h3>

      {/* محتوى الموبايل (Accordion) */}
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: ease.out }}
            className="overflow-hidden md:hidden"
          >
            <div className="pb-4 pt-1">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* محتوى الديسكتوب */}
      <div className="hidden md:block">{children}</div>
    </div>
  );
}

export function Footer({ collections }: { collections: Collection[] }) {
  const linkCls =
    "flex min-h-9 items-center py-1 text-sm text-white/75 transition-colors hover:text-white";

  return (
    <footer className="on-dark mt-section bg-[#1B1D24] pb-24 pt-10 text-white md:pb-10 md:pt-16">
      <Container>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4 md:gap-10">
          {/* Brand Column */}
          <div className="pb-6 md:border-b-0 md:pb-0 md:pe-4 border-b border-white/10">
            <Link href="/" dir="ltr" className="inline-flex items-center">
              <Logo tone="light" className="h-7" />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">
              ملابس بتقدر تلبسها كل يوم بجودة عالية وتصميم عصري. توصيل لكل محافظات مصر والدفع عند الاستلام.
            </p>
            <p className="mt-3 max-w-xs text-caption text-white/55">
              {FULL_ADDRESS} ·{" "}
              <span dir="ltr" className="num inline-block text-white/80">
                {BRAND.phoneLocal}
              </span>
            </p>
            <a
              href={waLink("أهلاً، عندي استفسار")}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-md border border-white/30 px-5 text-sm font-bold text-white transition-colors hover:border-white hover:bg-white hover:text-[#1B1D24]"
            >
              <IconWhatsapp size={18} />
              <span>كلمنا على واتساب</span>
            </a>
          </div>

          {/* Shop Column (Accordion on mobile) */}
          <nav aria-label="الأقسام">
            <FooterGroup title="تسوّق">
              <Link href="/search?sort=new" className={linkCls}>
                وصل حديثًا
              </Link>
              {collections.map((c) => (
                <Link key={c.id} href={`/collections/${c.slug}`} className={linkCls}>
                  {c.name_ar}
                </Link>
              ))}
              <Link href="/search?on_sale=1" className={linkCls}>
                عروض وتخفيضات
              </Link>
            </FooterGroup>
          </nav>

          {/* Customer Service Column (Accordion on mobile) */}
          <nav aria-label="خدمة العملاء">
            <FooterGroup title="خدمة العملاء">
              <Link href="/track" className={linkCls}>
                تتبع طلبك
              </Link>
              <Link href="/shipping" className={linkCls}>
                الشحن والتوصيل
              </Link>
              <Link href="/returns" className={linkCls}>
                الاستبدال والاسترجاع
              </Link>
              <Link href="/size-guide" className={linkCls}>
                دليل المقاسات
              </Link>
              <Link href="/about" className={linkCls}>
                من نحن
              </Link>
              <Link href="/contact" className={linkCls}>
                تواصل معنا
              </Link>
            </FooterGroup>
          </nav>

          {/* Payment Methods Column (Accordion on mobile) */}
          <div>
            <FooterGroup title="طرق الدفع">
              <p className="text-sm leading-relaxed text-white/70">
                أول طلب بعربون بسيط لتأكيد الحجز، والباقي عند الاستلام.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["الدفع عند الاستلام", "إنستا باي", "فودافون كاش"].map((m) => (
                  <span
                    key={m}
                    className="rounded-xs border border-white/20 bg-white/5 px-2.5 py-1.5 text-caption font-medium text-white/90"
                  >
                    {m}
                  </span>
                ))}
              </div>
            </FooterGroup>
          </div>
        </div>

        {/* Bottom Legal & Copyright Bar */}
        <div className="mt-8 flex flex-col items-center justify-between gap-3 pt-6 text-center text-caption text-white/55 sm:flex-row sm:border-t sm:border-white/10 sm:text-start md:mt-12">
          <p className="num">© {new Date().getFullYear()} {BRAND.name}. جميع الحقوق محفوظة.</p>
          <p>توصيل لجميع محافظات مصر</p>
        </div>
      </Container>
    </footer>
  );
}
