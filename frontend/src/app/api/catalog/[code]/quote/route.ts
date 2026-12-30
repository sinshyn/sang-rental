import { NextRequest, NextResponse } from "next/server";
import { fetchQuoteWithSessionFallback } from "@/lib/catalog/quote-fetch";

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const base = process.env.API_BASE_URL?.replace(/\/$/, "");
  if (!base || !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(code)) return NextResponse.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  const query = new URLSearchParams();
  for (const key of ["start", "end", "paymentMethod"]) {
    if (request.nextUrl.searchParams.getAll(key).length > 1)
      return NextResponse.json({ error: "invalid_query" }, { status: 400, headers: { "Cache-Control": "no-store" } });
    const value = request.nextUrl.searchParams.get(key);
    if (value) query.set(key, value);
  }
  const vouchers = request.nextUrl.searchParams.getAll("voucher");
  if (vouchers.length > 50)
    return NextResponse.json({ error: "invalid_query" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  for (const voucher of vouchers) query.append("voucher", voucher);
  try {
    const headers = new Headers({ Accept: "application/json" });
    const customerCookie = request.headers.get("cookie")?.split(";").map(value => value.trim()).find(value => value.startsWith("__Host-SangRental.Customer="));
    if (customerCookie) {
      if (new URL(request.url).protocol !== "https:" || new URL(base).protocol !== "https:") return new NextResponse(null, { status: 400, headers: { "Cache-Control": "no-store" } });
      headers.set("Cookie", customerCookie);
    }
    const url = `${base}/api/catalog/models/${encodeURIComponent(code)}/quote?${query}`;
    const response = await fetchQuoteWithSessionFallback(url, headers, !!customerCookie);
    const body = await response.text();
    return new NextResponse(body, { status: response.status, headers: { "Content-Type": response.headers.get("Content-Type") ?? "application/json", "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
