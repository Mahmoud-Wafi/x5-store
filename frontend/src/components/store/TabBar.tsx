"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CartCount, WishlistCount } from "./Header";
import { IconCart, IconGrid, IconHeart, IconHome, IconUser } from "@/components/ui";
import { useCustomer } from "@/hooks/useAuth";
import { cn } from "@/lib/cn";

const tabs = [
  { href: "/", label: "الرئيسية", Icon: IconHome },
  { href: "/collections", label: "الأقسام", Icon: IconGrid },
  { href: "/wishlist", label: "المفضلة", Icon: IconHeart, wish: true },
  { href: "/cart", label: "السلة", Icon: IconCart, cart: true },
  { href: "/login", label: "حسابي", Icon: IconUser, account: true },
];

export function TabBar() {
  const path = usePathname();
  const { me } = useCustomer();
  // بنخفيه في الشيك أوت وصفحة المنتج عشان شريط الإضافة للسلة ياخد مكانه
  if (path.startsWith("/checkout") || path.startsWith("/products/")) return null;
  return (
    <nav aria-label="التنقل السريع" className="safe-bottom surface-glass fixed inset-x-0 bottom-0 z-tabbar border-t border-line/80 shadow-[0_-8px_30px_-16px_rgb(35_36_56/0.18)] md:hidden">
      <ul className="grid h-16 grid-cols-5 px-1">
        {tabs.map(({ href, label, Icon, cart, wish, account }) => {
          const active = href === "/" ? path === "/" : account ? path.startsWith("/account") || path.startsWith("/login") : path.startsWith(href);
          return (
            <li key={href} className="flex items-center justify-center">
              <Link href={account && me?.logged_in ? "/account" : href} aria-current={active ? "page" : undefined}
                className={cn("relative flex h-12 w-full max-w-[4.5rem] flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-bold transition-colors duration-fast",
                  active ? "bg-navy-900/6 text-navy-900" : "text-neutral-500 hover:text-navy-900")}>
                <span className="relative">
                  <Icon size={20} className={wish && active ? "fill-danger text-danger" : ""} />
                  {cart && <CartCount className="!-end-2 !-top-1.5 !h-4 !min-w-4 !text-[10px]" />}
                  {wish && <WishlistCount className="!-end-2 !-top-1.5 !h-4 !min-w-4 !text-[10px]" />}
                  {account && me?.logged_in && (
                    <span aria-label="مسجل الدخول" className="absolute -end-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />
                  )}
                </span>
                {label}
                {active && <span className="absolute -top-2 h-1 w-6 rounded-full bg-yellow-400" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
