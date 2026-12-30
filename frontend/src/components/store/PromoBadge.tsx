export function PromoBadge({ text }: { text: string }) {
  return <span className="inline-flex items-center rounded-xs bg-navy-900 px-2 py-0.5 text-xs font-bold text-white">{text}</span>;
}
