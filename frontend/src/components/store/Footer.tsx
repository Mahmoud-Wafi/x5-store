import { Logo } from "@/components/ui/Logo";
import Link from "next/link";
import { Container, IconWhatsapp } from "@/components/ui";
import { BRAND, FULL_ADDRESS } from "@/lib/brand";
import { waLink } from "@/lib/data";
import type { Collection } from "@/types";

export function Footer({ collections }: { collections: Collection[] }) {
  const h = "mb-3 text-sm font-bold text-white";
  const a = "flex min-h-10 items-center py-1 text-sm text-navy-200 transition-colors hover:text-white";
  return (
    <footer className="on-dark mt-section bg-navy-900 pb-24 pt-12 text-white md:pb-10 md:pt-16">
      <Container>
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4 md:gap-10">
          <div className="col-span-2 md:col-span-1 md:pe-4">
            <Logo className="h-9 text-white" />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-navy-200">ملابس بتقدر تلبسها كل يوم. توصيل لكل محافظات مصر والدفع عند الاستلام.</p>
            <p className="mt-2.5 max-w-xs text-caption text-navy-300">{FULL_ADDRESS} · <span dir="ltr" className="inline-block">{BRAND.phoneLocal}</span></p>
            <a href={waLink("أهلاً X5، عندي استفسار")} target="_blank" rel="noopener" className="mt-5 inline-flex h-11 items-center gap-2 rounded-md border border-white/50 px-5 text-sm font-bold text-white transition-colors hover:bg-white hover:text-navy-900">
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
          <div className="col-span-2 md:col-span-1">
            <h3 className={h}>طرق الدفع</h3>
            <p className="text-sm leading-relaxed text-navy-200">أول طلب بعربون بسيط لتأكيد الحجز، والباقي عند الاستلام.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {["الدفع عند الاستلام", "إنستا باي", "فودافون كاش"].map((m) => (
                <span key={m} className="rounded-xs border border-white/25 px-2.5 py-1 text-caption font-medium text-white">{m}</span>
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
