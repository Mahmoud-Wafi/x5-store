import type { ReactNode } from "react";

export const Title = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <div className="mb-4 flex items-center justify-between"><h1 className="text-xl text-brand-navy">{children}</h1>{right}</div>
);
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block text-sm"><span className="mb-1 block text-gray-600">{label}</span>{children}</label>
);
export const inp = "w-full rounded border border-gray-300 p-2";
export const Btn = ({ kind = "primary", ...p }: any) => (
  <button {...p} className={`rounded px-4 py-2 text-sm font-bold disabled:opacity-50 ${
    kind === "primary" ? "bg-brand-yellow text-brand-navy" : kind === "danger" ? "bg-red-600 text-white" : "border border-gray-300"} ${p.className ?? ""}`} />
);
export const Err = ({ msg }: { msg?: string }) => (msg ? <p className="rounded bg-red-50 p-2 text-sm text-red-700">{msg}</p> : null);
export const Badge = ({ children, tone = "gray" }: { children: ReactNode; tone?: string }) => (
  <span className={`rounded px-2 py-0.5 text-xs ${tone === "green" ? "bg-green-100 text-green-800" : tone === "red" ? "bg-red-100 text-red-800" : tone === "yellow" ? "bg-brand-yellow/40" : "bg-gray-100"}`}>{children}</span>
);
export const toLocalInput = (iso?: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);
export const STATUS_AR: Record<string, string> = {
  pending: "بانتظار", paid: "مدفوع", ready: "جاهز", shipped: "اتشحن", delivered: "اتسلم", cancelled: "ملغي", returned: "مرتجع",
};
