

const allowed = new Map([
  ["csrf", ["GET", "/auth/csrf"]],
  ["auth/register", ["POST", "/api/customer/auth/register"]],
  ["auth/confirm", ["POST", "/api/customer/auth/confirm"]],
  ["auth/forgot-password", ["POST", "/api/customer/auth/forgot-password"]],
  ["auth/reset-password", ["POST", "/api/customer/auth/reset-password"]],
  ["auth/login", ["POST", "/api/customer/auth/login"]],
  ["auth/google", ["POST", "/api/customer/auth/google"]],
  ["auth/logout", ["POST", "/api/customer/auth/logout"]],
  ["auth/session", ["GET", "/api/customer/auth/session"]],
  ["bookings", ["GET", "/api/customer/bookings"]],
]);
const noStore = { "Cache-Control": "no-store" };

async function forward(request: Request, context: { params: Promise<{ path: string[] }> }) {
  if (process.env.CUSTOMER_IDENTITY_UI_ENABLED !== "true") return new Response(null, { status: 503, headers: { ...noStore, "X-Customer-Identity-Disabled": "1" } });
  const entry = allowed.get((await context.params).path.join("/"));
  if (!entry || entry[0] !== request.method) return new Response(null, { status: 404, headers: noStore });
  if (request.method === "POST") {
    try {
      const origin = new URL(request.headers.get("origin") ?? "");
      if (origin.protocol !== "https:" || origin.host !== request.headers.get("host")) throw new Error();
    } catch { return new Response(null, { status: 403, headers: noStore }); }
    if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
      return new Response(null, { status: 400, headers: noStore });
  }
  try {
    const base = new URL(process.env.API_BASE_URL ?? "");
    if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash || base.pathname !== "/") throw new Error();
    const headers = new Headers();
    const cookie = request.headers.get("cookie")?.split(";").map(value => value.trim()).filter(value =>
      value.startsWith("__Host-SangRental.Customer=") || value.startsWith("__Host-SangRental.Antiforgery=")).join("; ");
    if (cookie) headers.set("cookie", cookie);
    const csrf = request.headers.get("x-csrf-token");
    if (csrf) headers.set("x-csrf-token", csrf);
    let body: Uint8Array<ArrayBuffer> | undefined;
    if (request.method === "POST") {
      if (!request.body) return new Response(null, { status: 400, headers: noStore });
      const reader = request.body.getReader(); const chunks: Uint8Array[] = []; let size = 0;
      while (true) {
        const part = await reader.read(); if (part.done) break;
        size += part.value.byteLength;
        if (size > 16384) { await reader.cancel(); return new Response(null, { status: 413, headers: noStore }); }
        chunks.push(part.value);
      }
      body = new Uint8Array(size); let offset = 0;
      for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
      headers.set("content-type", "application/json");
    }
    const upstreamUrl = new URL(entry[1], base);
    if (entry[1] === "/api/customer/bookings") {
      const page = new URL(request.url).searchParams.get("page");
      if (page !== null) {
        if (!/^\d{1,6}$/.test(page) || Number(page) < 1 || Number(page) > 100000) return new Response(null, { status: 400, headers: noStore });
        upstreamUrl.searchParams.set("page", page);
      }
    }
    const upstream = await fetch(upstreamUrl, { method: request.method, headers, body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000) });
    const result = new Response(upstream.body, { status: upstream.status, headers: noStore });
    const contentType = upstream.headers.get("content-type");
    if (contentType) result.headers.set("content-type", contentType);
    for (const value of upstream.headers.getSetCookie())
      if (value.startsWith("__Host-SangRental.Customer=") || value.startsWith("__Host-SangRental.Antiforgery="))
        result.headers.append("set-cookie", value);
    return result;
  } catch { return new Response(null, { status: 503, headers: noStore }); }
}

export const GET = forward;
export const POST = forward;

