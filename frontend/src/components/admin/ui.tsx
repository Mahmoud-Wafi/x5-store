"use client";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { Button, Dialog, Input, Textarea } from "@/components/ui";
import { cn } from "@/lib/cn";

export const Title = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h1 className="text-2xl font-bold">{children}</h1>{right}</div>
);
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block text-sm"><span className="mb-1 block font-medium text-ink-muted">{label}</span>{children}</label>
);
export const inp = "h-11 w-full rounded-xs border border-line-strong bg-surface px-3 text-base hover:border-neutral-500 focus:border-navy-900";
export const Btn = ({ kind = "primary", className, ...p }: any) => (
  <button {...p} className={cn("inline-flex min-h-11 items-center justify-center rounded-xs px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50",
    kind === "primary" && "bg-navy-900 text-white hover:bg-navy-600", kind === "danger" && "bg-danger text-white hover:brightness-95",
    (kind === "ghost" || kind === "secondary") && "border border-navy-900 text-navy-900 hover:bg-neutral-100", className)} />
);
export const Err = ({ msg }: { msg?: string }) => (msg ? <p role="alert" className="rounded-xs bg-danger-bg p-3 text-sm text-danger-fg">{msg}</p> : null);
export const Badge = ({ children, tone = "gray" }: { children: ReactNode; tone?: string }) => (
  <span className={cn("inline-block rounded-xs px-2 py-0.5 text-xs font-bold", tone === "green" && "bg-success-bg text-success-fg", tone === "red" && "bg-danger-bg text-danger-fg", tone === "yellow" && "bg-yellow-100 text-warning-fg", tone === "gray" && "bg-neutral-100 text-neutral-700")}>{children}</span>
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
  if (!rows) return <div className="skeleton h-40 rounded-xs" aria-busy />;
  if (!rows.length) return <p className="rounded-xs border border-dashed border-line-strong p-6 text-center text-ink-muted">{empty ?? "مفيش بيانات"}</p>;
  const cell = (c: Column<T>, r: T) => (c.render ? c.render(r) : (r as any)[c.key]);
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead><tr className="text-start text-ink-muted border-b border-line-strong">{columns.map((c) => <th key={c.key} scope="col" className="px-2 py-2 text-start font-medium">{c.label}</th>)}{actions && <th />}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={rowKey(r)} onClick={onRowClick && (() => onRowClick(r))} tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={onRowClick && ((e) => e.key === "Enter" && onRowClick(r))}
                className={cn("border-t border-line", onRowClick && "cursor-pointer hover:bg-neutral-50", selectedKey === rowKey(r) && "bg-yellow-50")}>
                {columns.map((c) => <td key={c.key} className={cn("px-2 py-2.5", c.className)}>{cell(c, r)}</td>)}
                {actions && <td className="whitespace-nowrap px-2 py-2.5 text-end" onClick={(e) => e.stopPropagation()}>{actions(r)}</td>}
              </tr>))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {rows.map((r) => (
          <li key={rowKey(r)} className={cn("rounded-xs border border-line bg-surface p-3 text-sm", selectedKey === rowKey(r) && "border-navy-600 bg-yellow-50")}>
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
