import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui";
import { getCollections } from "@/lib/data";

export const metadata: Metadata = { title: "الأقسام | X5" };

export default async function Collections() {
  const cols = await getCollections();
  return (
    <Container className="py-8 md:py-12">
      <h1 className="mb-8">كل الأقسام</h1>
      <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
        {cols.map((c) => (
          <li key={c.id}>
            <Link href={`/collections/${c.slug}`} className="flex h-24 items-center justify-between rounded-lg bg-navy-600 px-6 font-display text-2xl text-white shadow-sm transition-shadow hover:shadow-md">
              {c.name_ar}<span aria-hidden className="text-yellow-400">←</span>
            </Link>
          </li>
        ))}
      </ul>
    </Container>
  );
}
