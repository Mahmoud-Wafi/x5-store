import type { ReactNode } from "react";
import { PageEnter } from "@/components/motion";
import { Breadcrumbs, Container } from "@/components/ui";

export function PolicyPage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <PageEnter>
      <Container narrow className="py-6 md:py-12">
        <Breadcrumbs items={[{ label: "الرئيسية", href: "/" }, { label: title }]} />
        <h1 className="mb-3">{title}</h1>
        {intro && <p className="mb-8 max-w-prose text-lg text-ink-muted">{intro}</p>}
        <div className="max-w-prose space-y-8 [&_h2]:mb-2 [&_h2]:text-2xl [&_li]:ms-5 [&_li]:list-disc [&_li]:py-0.5 [&_p]:text-ink-muted [&_ul]:text-ink-muted">{children}</div>
      </Container>
    </PageEnter>
  );
}
