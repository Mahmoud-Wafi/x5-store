import Link from "next/link";
import { Container, IconWhatsapp } from "@/components/ui";
import { BRAND, FULL_ADDRESS } from "@/lib/brand";
import { waLink } from "@/lib/data";
import type { Collection } from "@/types";

export function Footer({ collections }: { collections: Collection[] }) {
  const h = "mb-4 font-display text-sm font-bold text-yellow-400";
  const a = "flex min-h-10 items-center py-1 text-sm text-navy-100 transition-colors hover:text-white";
  return (
    <footer className="on-dark relative mt-section overflow-hidden bg-navy-900 pb-24 pt-16 text-white md:pb-12">
      <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-yellow-400 via-yellow-300 to-navy-600" />
      <div aria-hidden className="hero-grid-pattern pointer-events-none absolute inset-0 opacity-40" />
      <Container className="relative">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:pe-4">
            <div dir="ltr" className="w-fit font-display text-4xl font-black tracking-tight text-white">X<span className="text-yellow-400">5</span></div>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-navy-100">ملابس بتقدر تلبسها كل يوم. توصيل لكل محافظات مصر والدفع عند الاستلام.</p>
            <p className="mt-2.5 max-w-xs text-caption text-navy-200">{FULL_ADDRESS} · <span dir="ltr" className="inline-block">{BRAND.phoneLocal}</span></p>
            <a href={waLink("أهلاً X5، عندي استفسار")} target="_blank" rel="noopener" className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-yellow-400 px-5 text-sm font-bold text-navy-900 shadow-sm transition-all hover:bg-yellow-300 hover:shadow-md">
              <IconWhatsapp size={18} /> كلمنا على واتساب
            </a>
          </div>
          <nav aria-label="الأقسام"><h3 className={h}>تسوّق</h3>
            {collections.map((c) => <Link key={c.id} href={`/collections/${c.slug}`} className={a}>{c.name_ar}</Link>)}
            <Link href="/search?on_sale=1" className={a}>عروض وتخفيضات</Link>
          </nav>
          <nav aria-label="مساعدة"><h3 className={h}>مساعدة</h3>
            <Link href="/shipping" className={a}>الشحن والتوصيل</Link>
            <Link href="/returns" className={a}>الاستبدال والاسترجاع</Link>
            <Link href="/size-guide" className={a}>دليل المقاسات</Link>
            <Link href="/about" className={a}>من نحن</Link>
            <Link href="/contact" className={a}>تواصل معنا</Link>
          </nav>
          <div>
            <h3 className={h}>طرق الدفع</h3>
            <p className="text-sm leading-relaxed text-navy-100">أول طلب بعربون بسيط لتأكيد الحجز، والباقي عند الاستلام.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["الدفع عند الاستلام", "إنستا باي", "فودافون كاش"].map((m) => (
                <span key={m} className="rounded-full bg-white/10 px-3 py-1 text-caption font-medium text-white ring-1 ring-inset ring-white/15">{m}</span>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-caption text-navy-200">
          <p className="num">© {new Date().getFullYear()} X5. جميع الحقوق محفوظة.</p>
          <p>صُنع بعناية لتجربة تسوق أسهل</p>
        </div>
      </Container>
    </footer>
  );
}
