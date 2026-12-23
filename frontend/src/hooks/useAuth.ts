"use client";
import { api } from "@/lib/api";

export const requestOtp = (phone: string) =>
  api("/api/auth/otp/request", { method: "POST", body: JSON.stringify({ phone }) });
export const verifyOtp = (phone: string, code: string) =>
  api("/api/auth/otp/verify", { method: "POST", body: JSON.stringify({ phone, code }) });
