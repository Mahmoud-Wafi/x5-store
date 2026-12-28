export function PromoBadge({ text }: { text: string }) {
  return <span className="inline-flex items-center rounded-full bg-yellow-400 px-2.5 py-0.5 text-xs font-black text-navy-900 ring-1 ring-inset ring-yellow-500/30">{text}</span>;
}
