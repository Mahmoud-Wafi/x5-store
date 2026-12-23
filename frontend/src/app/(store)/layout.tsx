import Link from "next/link";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-10 bg-brand-navy text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="font-display text-2xl font-black text-brand-yellow">X5</Link>
          <nav className="flex gap-5 text-sm">
            <Link href="/">المتجر</Link>
            <Link href="/cart">السلة</Link>
            <Link href="/login">دخول</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </>
  );
}
