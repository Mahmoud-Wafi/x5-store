"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

export type CustomerMe = { logged_in: boolean; phone?: string; name?: string };

const AUTH_EVENT = "x5:auth-change";
export const notifyAuthChange = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUTH_EVENT));
};

export const requestOtp = (phone: string) =>
  api("/api/auth/otp/request", { method: "POST", body: JSON.stringify({ phone }) });
export const verifyOtp = (phone: string, code: string) =>
  api<{ ok: boolean; phone: string; name?: string }>("/api/auth/otp/verify", {
    method: "POST",
    body: JSON.stringify({ phone, code }),
  });
export const fetchMe = () =>
  api<CustomerMe>("/api/auth/me", { revalidate: false }).catch(() => ({ logged_in: false }) as CustomerMe);
export const logoutCustomer = async () => {
  await api("/api/auth/logout", { method: "POST" }).catch(() => {});
  notifyAuthChange();
};

export function shortPhone(phone?: string): string {
  if (!phone) return "حسابي";
  const local = phone.replace(/^\+20/, "0");
  return local.length >= 10 ? `${local.slice(0, 3)}••${local.slice(-4)}` : local;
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
