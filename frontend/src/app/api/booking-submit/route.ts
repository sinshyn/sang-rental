import { NextResponse } from "next/server";

const noStore = { "Cache-Control": "no-store" };
const bookingErrors = new Set(["booking.unavailable", "booking.delivery_unavailable", "booking.delivery_policy_changed", "booking.model_unavailable", "booking.request_conflict", "request.invalid"]);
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
    const headers = new Headers({ "Content-Type": "application/json" });
    if (process.env.CUSTOMER_IDENTITY_UI_ENABLED === "true") {
      const cookies = request.headers.get("cookie")?.split(";").map(value => value.trim()).filter(value =>
        value.startsWith("__Host-SangRental.Customer=") || value.startsWith("__Host-SangRental.Antiforgery=")) ?? [];
      if (cookies.some(value => value.startsWith("__Host-SangRental.Customer="))) {
        if (new URL(request.url).protocol !== "https:" || new URL(base).protocol !== "https:")
          return new NextResponse(null, { status: 400, headers: noStore });
        const csrf = request.headers.get("x-csrf-token");
        if (!csrf) return new NextResponse(null, { status: 400, headers: noStore });
        headers.set("cookie", cookies.join("; "));
        headers.set("x-csrf-token", csrf);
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
    return NextResponse.json(await response.json(), { headers: noStore });
  } catch { return new NextResponse(null, { status: 503, headers: noStore }); }
}
