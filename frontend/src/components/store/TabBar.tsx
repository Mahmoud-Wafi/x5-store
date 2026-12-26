"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartCount } from "./Header";
import { IconCart, IconGrid, IconHome, IconUser } from "@/components/ui";
import { cn } from "@/lib/cn";

const tabs = [
  { href: "/", label: "الرئيسية", Icon: IconHome },
  { href: "/collections", label: "الأقسام", Icon: IconGrid },
  { href: "/cart", label: "السلة", Icon: IconCart, cart: true },
  { href: "/login", label: "حسابي", Icon: IconUser },
];

export function TabBar() {
  const path = usePathname();
  // بنخفيه في الشيك أوت وصفحة المنتج عشان شريط الإضافة للسلة ياخد مكانه
  if (path.startsWith("/checkout") || path.startsWith("/products/")) return null;
  return (
    <nav aria-label="التنقل السريع" className="safe-bottom fixed inset-x-0 bottom-0 z-tabbar border-t border-line bg-white/90 backdrop-blur-md md:hidden">
      <ul className="grid h-16 grid-cols-4">
        {tabs.map(({ href, label, Icon, cart }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined}
                className={cn("relative flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-bold", active ? "text-navy-600" : "text-neutral-500")}>
                <span className="relative"><Icon size={22} />{cart && <CartCount />}</span>
                {label}
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-yellow-400" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
