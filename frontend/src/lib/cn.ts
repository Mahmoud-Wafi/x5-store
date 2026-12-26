type Cls = string | false | null | undefined | Cls[];
export function cn(...c: Cls[]): string {
  return c.flat(Infinity as 1).filter(Boolean).join(" ");
}
