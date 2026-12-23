// السيرفر بس هو اللي بيحسب الفلوس. الواجهة بتعرض.
const SERVER_ORIGIN = process.env.API_ORIGIN || "http://localhost:8000";

function base() {
  // على السيرفر (RSC) نكلم Django مباشرة، وفي المتصفح نمشي من نفس الأصل (rewrite)
  return typeof window === "undefined" ? SERVER_ORIGIN : "";
}

function csrfToken() {
  if (typeof document === "undefined") return "";
  return document.cookie.split("; ").find((c) => c.startsWith("csrftoken="))?.split("=")[1] ?? "";
}

export async function ensureCsrf() {
  if (!csrfToken()) await fetch("/admin/api/auth/csrf", { credentials: "include" });
}

export async function api<T>(rawPath: string, init?: RequestInit & { revalidate?: number | false }): Promise<T> {
  const path = rawPath.replace(/\/(\?|$)/, "$1"); // Next بيشيل الـslash، والراوتر بيقبل الاتنين
  const method = (init?.method || "GET").toUpperCase();
  const isForm = typeof FormData !== "undefined" && init?.body instanceof FormData;
  const headers: Record<string, string> = { ...(isForm ? {} : { "Content-Type": "application/json" }) };
  if (method !== "GET") {
    await ensureCsrf();
    headers["X-CSRFToken"] = csrfToken();
  }
  const res = await fetch(`${base()}${path}`, {
    credentials: "include",
    ...init,
    headers: { ...headers, ...(init?.headers as Record<string, string> | undefined) },
    ...(method === "GET" && typeof window === "undefined"
      ? { next: { revalidate: init?.revalidate === undefined ? 60 : init.revalidate } }
      : { cache: "no-store" as const }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body.detail || (typeof body === "object" ? Object.values(body).flat().join(" · ") : "") || res.statusText;
    throw Object.assign(new Error(String(msg)), { status: res.status, body });
  }
  return res.status === 204 ? (undefined as T) : res.json();
}
