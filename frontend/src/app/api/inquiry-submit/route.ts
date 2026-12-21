import { NextResponse } from "next/server";

const noStore = { "Cache-Control": "no-store" };
export async function POST(request: Request) {
  const host = request.headers.get("host");
  try {
    const origin = new URL(request.headers.get("origin") ?? "");
    if (!host || origin.host !== host || !["https:", "http:"].includes(origin.protocol)) return new NextResponse(null, { status: 403, headers: noStore });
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
    const data = new Uint8Array(length); let offset = 0;
    for (const chunk of chunks) { data.set(chunk, offset); offset += chunk.length; }
    const response = await fetch(`${base}/api/inquiries`, { method: "POST", body: data, headers: { "Content-Type": "application/json" }, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(10000) });
    return new NextResponse(null, { status: response.status, headers: noStore });
  } catch { return new NextResponse(null, { status: 503, headers: noStore }); }
}
