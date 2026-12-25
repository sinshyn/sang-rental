import { NextResponse } from "next/server";

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const base = process.env.API_BASE_URL?.replace(/\/$/, "");
  const headers = { "Cache-Control": "no-store" };
  if (!base || !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(code)) return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  try {
    const response = await fetch(`${base}/api/catalog/models/${encodeURIComponent(code)}/vouchers`, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000) });
    if (response.status === 404) {
      // Older API versions expose visible vouchers through quote only. The interval
      // is used solely to obtain the public list; its eligibility must never be used.
      const query = new URLSearchParams({ start: "2099-01-01T06:00:00+07:00", end: "2099-01-02T06:00:00+07:00", paymentMethod: "Online" });
      const legacy = await fetch(`${base}/api/catalog/models/${encodeURIComponent(code)}/quote?${query}`, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000) });
      if (!legacy.ok) return new NextResponse(null, { status: legacy.status, headers });
      const quote: unknown = await legacy.json();
      if (typeof quote !== "object" || quote === null || !("vouchers" in quote) || !Array.isArray(quote.vouchers)) throw new Error("Invalid voucher response");
      return NextResponse.json(quote.vouchers.map((item: { code: string; groupName: string; eligibilityKind?: string; percent: number; minimumDays: number }) => ({ code: item.code, groupName: item.groupName, ...(item.eligibilityKind ? { eligibilityKind: item.eligibilityKind } : {}), percent: item.percent, minimumDays: item.minimumDays, eligible: false, unavailableReason: null, remainingChargeableDays: "0" })), { headers });
    }
    if (!response.ok) return new NextResponse(null, { status: response.status, headers });
    return NextResponse.json(await response.json(), { headers });
  } catch { return new NextResponse(null, { status: 503, headers }); }
}
