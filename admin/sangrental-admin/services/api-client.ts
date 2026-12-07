"use client";

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly body: unknown) {
    super(`HTTP ${status}`);
  }
}

// Requests are relative to the admin origin; the HTTPS reverse proxy must route
// /auth and /api to ASP.NET Core without changing cookie or CSRF headers.
export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!path.startsWith("/api/") && !path.startsWith("/auth/")) throw new Error("Invalid API path");
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrf = await fetch("/auth/csrf", { credentials: "same-origin", cache: "no-store" });
    if (!csrf.ok) throw new ApiError(csrf.status, null);
    const data: { requestToken: string } = await csrf.json();
    headers.set("X-CSRF-TOKEN", data.requestToken);
  }
  const response = await fetch(path, { ...init, headers, credentials: "same-origin", cache: "no-store" });
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    throw new ApiError(response.status, body);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
