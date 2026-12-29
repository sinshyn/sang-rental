import { NextResponse } from "next/server";
import { createHash } from "node:crypto";

export async function POST(request: Request) {
  const noStore = { "Cache-Control": "no-store" };
  try {
    const origin = new URL(request.headers.get("origin") ?? "");
    if (origin.host !== request.headers.get("host") || !["https:", "http:"].includes(origin.protocol)) return new NextResponse(null, { status: 403, headers: noStore });
    if (process.env.BOOKING_UI_ENABLED !== "true" || !process.env.API_BASE_URL) return new NextResponse(null, { status: 503, headers: noStore });
    const body = await request.json();
    if (typeof body?.modelCode !== "string" || body.modelCode.length > 64) return new NextResponse(null, { status: 400, headers: noStore });
    const key = createHash("sha256").update(body.modelCode).digest("hex").slice(0, 24);
    const prefix = `booking-resume-${key}=`;
    const cookie = request.headers.get("cookie")?.split(";").map(part => part.trim()).find(part => part.startsWith(prefix));
    if (!cookie) return new NextResponse(null, { status: 404, headers: noStore });
    const token = cookie.slice(prefix.length);
    const headers = new Headers({ "X-Booking-Resume": token });
    const customerCookie = request.headers.get("cookie")?.split(";").map(part => part.trim()).find(part => part.startsWith("__Host-SangRental.Customer="));
    if (customerCookie) headers.set("Cookie", customerCookie);
    const response = await fetch(`${process.env.API_BASE_URL.replace(/\/$/, "")}/api/bookings/resume`, { method: "POST", headers, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000) });
    if (!response.ok) return new NextResponse(null, { status: response.status, headers: noStore });
    return NextResponse.json(await response.json(), { headers: noStore });
  } catch { return new NextResponse(null, { status: 503, headers: noStore }); }
}
