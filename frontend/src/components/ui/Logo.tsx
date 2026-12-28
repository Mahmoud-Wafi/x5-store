/** لوجو X5: الـX بلون النص الحالي (currentColor) والـ5 أصفر. المقاس بالارتفاع: className="h-8". */
export function Logo({ className = "h-8", "aria-hidden": hidden }: { className?: string; "aria-hidden"?: boolean }) {
  return (
    <svg viewBox="0 0 176 100" className={className} role={hidden ? undefined : "img"} aria-label={hidden ? undefined : "X5"} aria-hidden={hidden} focusable="false" style={{ aspectRatio: "176 / 100" }}>
      <defs><clipPath id="x5-logo-clip"><rect width="176" height="100" /></clipPath></defs>
      <g clipPath="url(#x5-logo-clip)">
        <path d="M10 -6 L78 106 M78 -6 L10 106" fill="none" stroke="currentColor" strokeWidth="20" />
        <g fill="#F3C045" stroke="#F3C045">
          <rect x="106" y="0" width="70" height="18" stroke="none" />
          <rect x="106" y="0" width="18" height="47" stroke="none" />
          <path d="M121.3 47.6 A26 26 0 1 1 119 79.5" fill="none" strokeWidth="18" />
        </g>
      </g>
    </svg>
  );
}
