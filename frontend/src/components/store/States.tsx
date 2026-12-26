"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Container, EmptyState, IconAlert, IconSearch, Skeleton } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { buttonClasses } from "@/components/ui/buttonStyles";
import { ProductGridSkeleton } from "./ProductGrid";

export function ErrorView({ error, reset, home = "/" }: { error: Error & { digest?: string }; reset: () => void; home?: string }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <Container className="py-16">
      <EmptyState icon={<IconAlert size={30} />} title="حصلت مشكلة" description="جرّب تاني. لو المشكلة فضلت، كلمنا على واتساب."
        action={<div className="flex gap-2"><Button onClick={reset}>حاول تاني</Button><Link href={home} className={buttonClasses({ variant: "ghost" })}>الرئيسية</Link></div>} />
    </Container>
  );
}
export function NotFoundView({ title = "الصفحة مش موجودة", href = "/", cta = "ارجع للرئيسية" }: { title?: string; href?: string; cta?: string }) {
  return (
    <Container className="py-16">
      <EmptyState icon={<IconSearch size={30} />} title={title} description="الرابط ممكن يكون اتغيّر أو المنتج مبقاش متاح."
        action={<Link href={href} className={buttonClasses()}>{cta}</Link>} />
    </Container>
  );
}
export function ListingLoading() {
  return <Container className="py-10"><Skeleton className="mb-8 h-10 w-56" /><ProductGridSkeleton n={8} /></Container>;
}
export function ProductLoading() {
  return (
    <Container className="py-8">
      <Skeleton className="mb-6 h-5 w-64" />
      <div className="grid gap-8 md:grid-cols-[1.1fr_1fr] md:gap-12">
        <Skeleton className="aspect-[3/4] rounded-lg" />
        <div className="space-y-4"><Skeleton className="h-10 w-3/4" /><Skeleton className="h-8 w-40" /><Skeleton className="h-10 w-1/2" /><Skeleton className="h-12 w-full" /><Skeleton className="h-14 w-full" /></div>
      </div>
    </Container>
  );
}
