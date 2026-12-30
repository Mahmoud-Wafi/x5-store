"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { PageEnter } from "@/components/motion";
import { ProductGrid } from "@/components/store/ProductGrid";
import { Badge, Breadcrumbs, Button, Container, EmptyState, IconHeart, IconTrash, PaginationBar, Skeleton } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { useWishlist } from "@/store/wishlist";

const WISHLIST_PAGE_SIZE = 12;

export default function WishlistPage() {
  const { items, clear } = useWishlist();
  const [mounted, setMounted] = useState(false);
  const [page, setPage] = useState(1);
  useEffect(() => setMounted(true), []);

  const totalPages = Math.max(1, Math.ceil(items.length / WISHLIST_PAGE_SIZE));
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const pageItems = items.slice((page - 1) * WISHLIST_PAGE_SIZE, page * WISHLIST_PAGE_SIZE);

  if (!mounted) {
    return (
      <Container className="py-10">
        <Skeleton className="mb-6 h-10 w-48 rounded-lg" />
        <Skeleton className="h-72 rounded-xl" />
      </Container>
    );
  }

  return (
    <PageEnter>
      <Container className="py-6 md:py-10">
        <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, { label: "المفضلة" }]} />
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
          <div className="flex items-center gap-3">
            <h1 className="font-display text-3xl font-black md:text-4xl">المفضلة</h1>
            {items.length > 0 && <Badge tone="brand" className="num">{items.length}</Badge>}
          </div>
          {items.length > 0 && (
            <Button variant="ghost" size="sm" icon={<IconTrash size={16} />} onClick={() => { clear(); setPage(1); }}>
              مسح الكل
            </Button>
          )}
        </div>

        {items.length === 0 ? (
          <EmptyState
            icon={<IconHeart size={30} />}
            title="المفضلة فاضية"
            description="اضغط على القلب في أي منتج عشان تحفظه وترجع له في أي وقت."
            action={<Link href="/" className={buttonClasses()}>تصفّح المنتجات</Link>}
          />
        ) : (
          <>
            <ProductGrid products={pageItems} />
            <PaginationBar
              page={page}
              total={items.length}
              pageSize={WISHLIST_PAGE_SIZE}
              onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: "smooth" }); }}
            />
          </>
        )}
      </Container>
    </PageEnter>
  );
}
