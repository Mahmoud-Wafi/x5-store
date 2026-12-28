"use client";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { Button, Dialog, Input, Textarea } from "@/components/ui";
import { cn } from "@/lib/cn";

export const Title = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
    <h1 className="font-display text-2xl font-black text-navy-900">{children}</h1>
    {right}
  </div>
);
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block text-sm"><span className="mb-1.5 block font-semibold text-ink-muted">{label}</span>{children}</label>
);
export const inp = "h-11 w-full rounded-md border border-line-control bg-surface px-3.5 text-base shadow-xs transition-[border-color,box-shadow] hover:border-navy-400 focus:border-navy-900";
export const Btn = ({ kind = "primary", className, ...p }: any) => (
  <button {...p} className={cn("inline-flex min-h-11 items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-all duration-fast active:scale-[0.98] disabled:opacity-50",
    kind === "primary" && "bg-navy-900 text-white shadow-xs hover:bg-navy-700", kind === "danger" && "bg-danger text-white shadow-xs hover:brightness-95",
    (kind === "ghost" || kind === "secondary") && "border border-line-strong bg-surface text-navy-900 hover:border-navy-900 hover:bg-neutral-50", className)} />
);
export const Err = ({ msg }: { msg?: string }) => (msg ? <p role="alert" className="rounded-md border border-danger/25 bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-danger-fg">{msg}</p> : null);
export const Badge = ({ children, tone = "gray" }: { children: ReactNode; tone?: string }) => (
  <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset",
    tone === "green" && "bg-success-bg text-success-fg ring-success/20",
    tone === "red" && "bg-danger-bg text-danger-fg ring-danger/20",
    tone === "yellow" && "bg-yellow-100 text-warning-fg ring-yellow-400/40",
    tone === "gray" && "bg-neutral-100 text-neutral-700 ring-neutral-200")}>{children}</span>
);
export const toLocalInput = (iso?: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);
export const STATUS_AR: Record<string, string> = {
  pending: "بانتظار", paid: "مدفوع", ready: "جاهز", shipped: "اتشحن", delivered: "اتسلم", cancelled: "ملغي", returned: "مرتجع",
};

export type Column<T> = { key: string; label: string; render?: (row: T) => ReactNode; className?: string; hideOnCard?: boolean };

/** جدول على الديسكتوب، وكروت متراصّة تحت 768px (كل عمود بيبقى سطر label/value). */
export function ResponsiveTable<T>({ columns, rows, rowKey, onRowClick, selectedKey, actions, empty }: {
  columns: Column<T>[]; rows: T[] | null | undefined; rowKey: (r: T) => string | number; onRowClick?: (r: T) => void; selectedKey?: string | number | null;
  actions?: (r: T) => ReactNode; empty?: string;
}) {
  if (!rows) return <div className="skeleton h-40 rounded-xl" aria-busy />;
  if (!rows.length) return <p className="rounded-xl border border-dashed border-line-strong bg-surface-muted/60 p-8 text-center text-ink-muted">{empty ?? "مفيش بيانات"}</p>;
  const cell = (c: Column<T>, r: T) => (c.render ? c.render(r) : (r as any)[c.key]);
  return (
    <>
      <div className="hidden overflow-x-auto rounded-xl border border-line bg-surface shadow-xs md:block">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted"><tr className="border-b border-line text-start text-ink-muted">{columns.map((c) => <th key={c.key} scope="col" className="px-4 py-3 text-start text-xs font-bold uppercase">{c.label}</th>)}{actions && <th className="px-4 py-3" />}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={rowKey(r)} onClick={onRowClick && (() => onRowClick(r))} tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={onRowClick && ((e) => e.key === "Enter" && onRowClick(r))}
                className={cn("border-t border-line/80 transition-colors", onRowClick && "cursor-pointer hover:bg-surface-muted", selectedKey === rowKey(r) && "bg-yellow-50")}>
                {columns.map((c) => <td key={c.key} className={cn("px-4 py-3", c.className)}>{cell(c, r)}</td>)}
                {actions && <td className="whitespace-nowrap px-4 py-3 text-end" onClick={(e) => e.stopPropagation()}>{actions(r)}</td>}
              </tr>))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((r) => (
          <li key={rowKey(r)} className={cn("rounded-xl border border-line bg-surface p-4 text-sm shadow-xs", selectedKey === rowKey(r) && "border-navy-600 bg-yellow-50")}>
            <div role={onRowClick ? "button" : undefined} tabIndex={onRowClick ? 0 : undefined} onClick={onRowClick && (() => onRowClick(r))} onKeyDown={onRowClick && ((e) => e.key === "Enter" && onRowClick(r))}>
              <dl className="space-y-1.5">
                {columns.filter((c) => !c.hideOnCard).map((c) => (
                  <div key={c.key} className="flex items-baseline justify-between gap-3"><dt className="shrink-0 text-ink-muted">{c.label}</dt><dd className="min-w-0 flex-1 text-end font-medium [&_span.flex]:justify-end">{cell(c, r)}</dd></div>))}
              </dl>
            </div>
            {actions && <div className="mt-3 flex flex-wrap justify-end gap-2 border-t border-line pt-3">{actions(r)}</div>}
          </li>))}
      </ul>
    </>
  );
}

// ---- بدائل confirm()/prompt(): نوافذ حقيقية بتتوعد بـPromise ----
type ConfirmOpts = { title: string; message?: string; confirmLabel?: string; danger?: boolean };
type PromptOpts = { title: string; label: string; placeholder?: string; required?: boolean; multiline?: boolean; inputMode?: "text" | "numeric"; confirmLabel?: string; initial?: string; hint?: string };
type Api = { confirm: (o: ConfirmOpts) => Promise<boolean>; prompt: (o: PromptOpts) => Promise<string | null> };
const Ctx = createContext<Api | null>(null);
export const useDialogs = () => { const c = useContext(Ctx); if (!c) throw new Error("useDialogs خارج DialogProvider"); return c; };

export function DialogProvider({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<null | { kind: "confirm"; o: ConfirmOpts } | { kind: "prompt"; o: PromptOpts }>(null);
  const [val, setVal] = useState("");
  const [err, setErr] = useState("");
  const resolver = useRef<(v: any) => void>(() => {});
  const close = useCallback((v: any) => { resolver.current(v); setSt(null); setErr(""); }, []);
  const api = useMemo<Api>(() => ({
    confirm: (o) => new Promise((res) => { resolver.current = res; setSt({ kind: "confirm", o }); }),
    prompt: (o) => new Promise((res) => { resolver.current = res; setVal(o.initial ?? ""); setErr(""); setSt({ kind: "prompt", o }); }),
  }), []);
  const o = st?.o as any;
  const submit = () => {
    if (st?.kind === "prompt" && o.required && !val.trim()) { setErr("الحقل ده مطلوب"); return; }
    close(st?.kind === "confirm" ? true : val);
  };
  return (
    <Ctx.Provider value={api}>
      {children}
      <Dialog open={!!st} onClose={() => close(st?.kind === "confirm" ? false : null)} title={o?.title ?? ""}
        footer={<>
          <Button variant="ghost" onClick={() => close(st?.kind === "confirm" ? false : null)}>إلغاء</Button>
          <Button variant={o?.danger ? "danger" : "primary"} onClick={submit}>{o?.confirmLabel ?? (st?.kind === "confirm" ? "تأكيد" : "حفظ")}</Button>
        </>}>
        {st?.kind === "confirm" && o.message && <p className="text-ink-muted">{o.message}</p>}
        {st?.kind === "prompt" && (
          <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <label className="block text-sm font-bold">{o.label}
              {o.multiline
                ? <Textarea data-autofocus className="mt-1.5 font-normal" value={val} onChange={(e) => { setVal(e.target.value); setErr(""); }} placeholder={o.placeholder} invalid={!!err} />
                : <Input data-autofocus className="mt-1.5 font-normal" value={val} inputMode={o.inputMode} onChange={(e) => { setVal(e.target.value); setErr(""); }} placeholder={o.placeholder} invalid={!!err} />}
            </label>
            {o.hint && !err && <p className="mt-1.5 text-caption text-ink-muted">{o.hint}</p>}
            {err && <p role="alert" className="mt-1.5 text-caption font-medium text-danger">{err}</p>}
          </form>
        )}
      </Dialog>
    </Ctx.Provider>
  );
}
