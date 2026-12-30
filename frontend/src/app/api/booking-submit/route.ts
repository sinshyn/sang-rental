import { NextResponse } from "next/server";
import { createHash } from "node:crypto";

const noStore = { "Cache-Control": "no-store" };
const bookingErrors = new Set(["booking.unavailable", "booking.no_physical_vehicles", "booking.delivery_unavailable", "booking.delivery_policy_changed", "booking.model_unavailable", "booking.request_conflict", "booking.invalid_payment_amount", "pricing.voucher_not_eligible", "pricing.duplicate_voucher", "pricing.invalid_quote", "resource.duplicate", "resource.constraint_violation", "concurrency.retry_request", "auth.forbidden", "request.invalid"]);
export async function POST(request: Request) {
  if (process.env.BOOKING_UI_ENABLED !== "true") return new NextResponse(null, { status: 503, headers: noStore });
  try {
    const origin = new URL(request.headers.get("origin") ?? "");
    if (!request.headers.get("host") || origin.host !== request.headers.get("host") || !["https:", "http:"].includes(origin.protocol))
      return new NextResponse(null, { status: 403, headers: noStore });
  } catch { return new NextResponse(null, { status: 403, headers: noStore }); }
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return new NextResponse(null, { status: 400, headers: noStore });
  const base = process.env.API_BASE_URL?.replace(/\/$/, "");
  if (!base || !request.body) return new NextResponse(null, { status: 503, headers: noStore });
  const reader = request.body.getReader(); const chunks: Uint8Array[] = []; let length = 0;
  try {
    while (true) {
      const part = await reader.read(); if (part.done) break;
      length += part.value.byteLength;
      if (length > 8192) { await reader.cancel(); return new NextResponse(null, { status: 413, headers: noStore }); }
      chunks.push(part.value);
    }
    const body = new Uint8Array(length); let offset = 0;
    for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.length; }
    let submitted: unknown;
    try { submitted = JSON.parse(new TextDecoder().decode(body)); }
    catch { return new NextResponse(null, { status: 400, headers: noStore }); }
    if (typeof submitted === "object" && submitted !== null && "identityNumber" in submitted && typeof submitted.identityNumber === "string" && submitted.identityNumber.trim() && (new URL(request.url).protocol !== "https:" || new URL(base).protocol !== "https:"))
      return new NextResponse(null, { status: 400, headers: noStore });
    if (typeof submitted === "object" && submitted !== null && "vat" in submitted && submitted.vat != null && (new URL(request.url).protocol !== "https:" || new URL(base).protocol !== "https:"))
      return new NextResponse(null, { status: 400, headers: noStore });
    const headers = new Headers({ "Content-Type": "application/json" });
    if (process.env.CUSTOMER_IDENTITY_UI_ENABLED === "true") {
      const cookies = request.headers.get("cookie")?.split(";").map(value => value.trim()).filter(value =>
        value.startsWith("__Host-SangRental.Customer=") || value.startsWith("__Host-SangRental.Antiforgery=")) ?? [];
      if (cookies.some(value => value.startsWith("__Host-SangRental.Customer="))) {
        if (new URL(request.url).protocol !== "https:" || new URL(base).protocol !== "https:")
          return new NextResponse(null, { status: 400, headers: noStore });
        const csrf = request.headers.get("x-csrf-token");
        if (!csrf) {
          // A stale customer cookie must not prevent an otherwise anonymous booking.
          // Only a confirmed 401 permits dropping it; all other failures remain closed.
          const session = await fetch(`${base}/api/customer/auth/session`, { headers: { cookie: cookies.join("; ") }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000) });
          if (session.status !== 401) return new NextResponse(null, { status: session.ok ? 400 : 503, headers: noStore });
        } else {
          headers.set("cookie", cookies.join("; "));
          headers.set("x-csrf-token", csrf);
        }
      }
    }
    const response = await fetch(`${base}/api/bookings`, { method: "POST", body, headers,
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000) });
    if (!response.ok) {
      if (response.status === 400 || response.status === 409) {
        try {
          const body: unknown = await response.json();
          const code = typeof body === "object" && body !== null && "code" in body ? body.code : null;
          if (typeof code === "string" && bookingErrors.has(code)) return NextResponse.json({ code }, { status: response.status, headers: noStore });
        } catch { /* Unknown error bodies are not forwarded. */ }
      }
      return new NextResponse(null, { status: response.status, headers: noStore });
    }
    const data = await response.json();
    const resumeToken = data.resumeToken;
    delete data.resumeToken;
    const result = NextResponse.json(data, { headers: noStore });
    if (typeof resumeToken === "string" && typeof submitted === "object" && submitted !== null && "modelCode" in submitted && typeof submitted.modelCode === "string") {
      const key = createHash("sha256").update(submitted.modelCode).digest("hex").slice(0, 24);
      result.cookies.set(`booking-resume-${key}`, resumeToken, { httpOnly: true, sameSite: "strict", secure: new URL(request.url).protocol === "https:", path: "/api/booking-resume", maxAge: 30 * 24 * 60 * 60 });
    }
    return result;
  } catch { return new NextResponse(null, { status: 503, headers: noStore }); }
}
