import Link from "next/link";
import { Container, IconWhatsapp } from "@/components/ui";
import { BRAND, FULL_ADDRESS } from "@/lib/brand";
import { waLink } from "@/lib/data";
import type { Collection } from "@/types";

export function Footer({ collections }: { collections: Collection[] }) {
  const h = "mb-3 text-base font-medium text-white";
  const a = "py-1.5 text-sm text-navy-100 hover:text-white hover:underline flex min-h-11 items-center";
  return (
    <footer className="on-dark mt-section border-t border-white/10 bg-navy-900 pb-24 pt-14 text-white md:pb-10">
      <Container>
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <div className="font-display text-4xl font-black text-white">X<span className="text-yellow-400">5</span></div>
            <p className="mt-3 max-w-xs text-sm text-navy-100">ملابس بتقدر تلبسها كل يوم. توصيل لكل محافظات مصر والدفع عند الاستلام.</p>
            <p className="mt-2 max-w-xs text-sm text-navy-100">{FULL_ADDRESS} · <span dir="ltr" className="inline-block">{BRAND.phoneLocal}</span></p>
            <a href={waLink("أهلاً X5، عندي استفسار")} target="_blank" rel="noopener" className="mt-4 inline-flex h-11 items-center gap-2 rounded-xs bg-yellow-400 px-4 text-sm font-medium text-navy-900 hover:bg-yellow-300">
              <IconWhatsapp size={18} /> كلمنا على واتساب
            </a>
          </div>
          <nav aria-label="الأقسام"><h3 className={h}>تسوّق</h3>
            {collections.map((c) => <Link key={c.id} href={`/collections/${c.slug}`} className={a}>{c.name_ar}</Link>)}
          </nav>
          <nav aria-label="مساعدة"><h3 className={h}>مساعدة</h3>
            <Link href="/shipping" className={a}>الشحن والتوصيل</Link>
            <Link href="/returns" className={a}>الاستبدال والاسترجاع</Link>
            <Link href="/size-guide" className={a}>دليل المقاسات</Link>
            <Link href="/about" className={a}>من نحن</Link>
            <Link href="/contact" className={a}>تواصل معنا</Link>
          </nav>
          <div><h3 className={h}>الدفع</h3>
            <p className="text-sm text-navy-100">الدفع عند الاستلام، إنستا باي، أو فودافون كاش. أول طلب بعربون بسيط لتأكيد الحجز.</p>
          </div>
        </div>
        <p className="num mt-10 border-t border-white/15 pt-5 text-caption text-navy-200">© {new Date().getFullYear()} X5. جميع الحقوق محفوظة.</p>
      </Container>
    </footer>
  );
}
