import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const base = process.env.API_BASE_URL?.replace(/\/$/, "");
  const headers = { "Cache-Control": "no-store" };
  const start = request.nextUrl.searchParams.getAll("start"), end = request.nextUrl.searchParams.getAll("end");
  if (!base || !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(code) || start.length !== 1 || end.length !== 1)
    return NextResponse.json({ error: "invalid_query" }, { status: 400, headers });
  try {
    const query = new URLSearchParams({ start: start[0], end: end[0] });
    const response = await fetch(`${base}/api/catalog/models/${encodeURIComponent(code)}/availability-suggestions?${query}`, {
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000), headers: { Accept: "application/json" },
    });
    return new NextResponse(await response.text(), { status: response.status, headers: { ...headers, "Content-Type": response.headers.get("Content-Type") ?? "application/json" } });
  } catch { return NextResponse.json({ error: "unavailable" }, { status: 503, headers }); }
}
