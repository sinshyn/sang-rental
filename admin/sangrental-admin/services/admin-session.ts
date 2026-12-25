import "server-only";
import { cookies } from "next/headers";

export type AdminSession = { userId: string; roles: string[]; permissions: string[] };

export async function getAdminSession(): Promise<AdminSession | "forbidden" | null> {
  const cookie = (await cookies()).get("__Host-SangRental.Admin");
  if (!cookie) return null;
  const origin = process.env.SANGRENTAL_API_ORIGIN;
  if (!origin) throw new Error("SANGRENTAL_API_ORIGIN is required");
  const url = new URL(origin);
  if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.hash || url.username || url.password) {
    throw new Error("SANGRENTAL_API_ORIGIN must be an HTTPS origin");
  }
  const response = await fetch(new URL("/auth/session", url), {
    headers: { cookie: `__Host-SangRental.Admin=${cookie.value}` },
    cache: "no-store",
    redirect: "error",
  });
  if (response.status === 401) return null;
  if (response.status === 403) return "forbidden";
  if (!response.ok) throw new Error("Unable to verify the admin session");
  const session: AdminSession = await response.json();
  if (!Array.isArray(session.roles) || !Array.isArray(session.permissions) || !session.roles.some(role => ["Admin", "Manager", "Staff"].includes(role))) return "forbidden";
  return session;
}
