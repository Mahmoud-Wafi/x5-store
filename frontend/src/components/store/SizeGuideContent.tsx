import Link from "next/link";
import type { Facets } from "@/lib/data";

/** صفوف المقاسات من /api/filters. مفيش قياسات مخترعة: القياسات بالسنتي هتتضاف لما نستلمها من العميل. */
export function SizeRows({ sizes }: { sizes: Facets["sizes"] }) {
  const groups = [
    { kind: "adult", title: "مقاسات الكبار" },
    { kind: "kids", title: "مقاسات الأطفال" },
  ] as const;
  return (
    <div className="space-y-6">
      {groups.map((g) => {
        const rows = sizes.filter((s) => s.size__kind === g.kind);
        if (!rows.length) return null;
        return (
          <section key={g.kind}>
            <h3 className="mb-2 text-base font-bold">{g.title}</h3>
            <div className="overflow-hidden rounded-md border border-line">
              <table className="w-full text-sm">
                <thead className="bg-surface-muted text-ink-muted"><tr><th scope="col" className="px-4 py-2.5 text-start font-medium">المقاس</th><th scope="col" className="px-4 py-2.5 text-start font-medium">عدد القطع المتاحة في المتجر</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.size__label} className="border-t border-line"><th scope="row" className="num px-4 py-2.5 text-start font-bold">{r.size__label}</th><td className="num px-4 py-2.5 text-ink-muted">{r.n} منتج</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
      <p className="text-sm text-ink-muted">مش متأكد من مقاسك؟ كلمنا على <Link href="/contact" className="font-bold text-navy-600 underline">واتساب</Link> وهنساعدك نختار.</p>
    </div>
  );
}
