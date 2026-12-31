"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

export type CustomerMe = { logged_in: boolean; email?: string; phone?: string; name?: string };

const AUTH_EVENT = "x5:auth-change";
export const notifyAuthChange = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUTH_EVENT));
};

export const loginWithGoogle = (credential: string) =>
  api<{ ok: boolean; email: string; name?: string }>("/api/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
export const linkOldOrder = (number: string, phone: string) =>
  api<{ ok: boolean; moved_orders: number }>("/api/auth/link-order", {
    method: "POST",
    body: JSON.stringify({ number, phone }),
  });
export const fetchMe = () =>
  api<CustomerMe>("/api/auth/me", { revalidate: false }).catch(() => ({ logged_in: false }) as CustomerMe);
export const logoutCustomer = async () => {
  await api("/api/auth/logout", { method: "POST" }).catch(() => {});
  notifyAuthChange();
};

/** اسم العرض في الهيدر: الاسم، وإلا أول جزء من الإيميل */
export function accountLabel(me?: CustomerMe | null): string {
  const n = me?.name?.trim();
  if (n) return n.split(/\s+/)[0];
  const e = me?.email?.split("@")[0];
  return e || "حسابي";
}

export function useCustomer() {
  const [me, setMe] = useState<CustomerMe | null>(null);
  const load = useCallback(() => {
    fetchMe().then(setMe);
  }, []);
  useEffect(() => {
    load();
    window.addEventListener(AUTH_EVENT, load);
    return () => window.removeEventListener(AUTH_EVENT, load);
  }, [load]);
  return { me, reload: load, logout: logoutCustomer };
}
