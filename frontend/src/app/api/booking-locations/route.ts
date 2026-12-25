import { NextResponse } from "next/server";

export async function GET() {
  const base = process.env.API_BASE_URL?.replace(/\/$/, "");
  if (!base) return new NextResponse(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  try {
    const response = await fetch(`${base}/api/booking-locations`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!response.ok) return new NextResponse(null, { status: 503, headers: { "Cache-Control": "no-store" } });
    const locations: unknown = await response.json();
    if (!Array.isArray(locations) || locations.length > 50 || locations.some(item => typeof item !== "string" || !item.trim() || item.length > 400)) throw new Error("Invalid locations");
    return NextResponse.json(locations, { headers: { "Cache-Control": "no-store" } });
  } catch { return new NextResponse(null, { status: 503, headers: { "Cache-Control": "no-store" } }); }
}
