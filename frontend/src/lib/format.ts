export const egp = (v: string | number) =>
  new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 0 }).format(Number(v)) + " ج.م";
