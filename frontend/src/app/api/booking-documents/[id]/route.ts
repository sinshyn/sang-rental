import { NextResponse } from "next/server";

const headers = { "Cache-Control": "no-store" };
const maxBodyBytes = 22 * 1024 * 1024;

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (process.env.BOOKING_UI_ENABLED !== "true" || process.env.NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED !== "true")
    return new NextResponse(null, { status: 503, headers });
  try {
    const origin = new URL(request.headers.get("origin") ?? "");
    const current = new URL(request.url);
    if (origin.origin !== current.origin || (current.protocol !== "https:" && current.hostname !== "localhost" && current.hostname !== "127.0.0.1"))
      return new NextResponse(null, { status: 403, headers });
  } catch { return new NextResponse(null, { status: 403, headers }); }
  const { id } = await params;
  const token = request.headers.get("x-booking-document-token");
  const type = request.headers.get("content-type");
  const base = process.env.API_BASE_URL?.replace(/\/$/, "");
  if (!/^[a-f0-9-]{36}$/i.test(id) || !token || token.length > 2048 || !type?.toLowerCase().startsWith("multipart/form-data;") || !request.body)
    return new NextResponse(null, { status: 400, headers });
  try { if (!base || new URL(base).protocol !== "https:") return new NextResponse(null, { status: 503, headers }); }
  catch { return new NextResponse(null, { status: 503, headers }); }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.byteLength;
      if (length > maxBodyBytes) { await reader.cancel(); return new NextResponse(null, { status: 413, headers }); }
      chunks.push(part.value);
    }
    const body = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.length; }
    const response = await fetch(`${base}/api/bookings/${encodeURIComponent(id)}/documents`, {
      method: "POST", body, headers: { "Content-Type": type, "X-Booking-Document-Token": token },
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(45000),
    });
    return new NextResponse(null, { status: response.status, headers });
  } catch { return new NextResponse(null, { status: 503, headers }); }
}
