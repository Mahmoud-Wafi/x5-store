/**
 * قرار واحد لكل الموقع: أرقام لاتينية (1,250) مش هندية، والقروش بتظهر لما تكون موجودة بس.
 * السبب: أرقام اللاتيني أوضح في الأسعار ومتطابقة مع الواتساب وتحويلات انستاباي،
 * والـbackend ممكن يرجّع قروش (مثلاً 199.50) فمينفعش نقصّها.
 */
const LOCALE = "ar-EG-u-nu-latn";
const int = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const dec = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function num(v: string | number): string {
  const n = Number(v);
  if (!Number.isFinite(n)) return "—";
  return Number.isInteger(n) ? int.format(n) : dec.format(n);
}
export const egp = (v: string | number) => `${num(v)} ج.م`;

export const dateAr = (d: string | Date, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) =>
  new Date(d).toLocaleDateString(LOCALE, opts);
export const dateTimeAr = (d: string | Date) =>
  new Date(d).toLocaleString(LOCALE, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** نسبة الخصم المعروضة (عرض فقط): من السعر الأصلي والمخفض اللي جايين من الـAPI. مش حساب فلوس. */
export function discountPercent(base: string | number, sale: string | number | null | undefined): number {
  const b = Number(base), s = Number(sale);
  if (!sale || !(b > 0) || !(s < b)) return 0;
  return Math.round((1 - s / b) * 100);
}
