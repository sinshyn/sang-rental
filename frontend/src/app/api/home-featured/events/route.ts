export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const base = process.env.API_BASE_URL?.replace(/\/$/, "");
  if (!base) return new Response(null, { status: 503 });
  try {
    const upstream = await fetch(`${base}/api/site-change-events`, {
      cache: "no-store", signal: request.signal, headers: { Accept: "text/event-stream" },
    });
    if (!upstream.ok || !upstream.body) return new Response(null, { status: 503 });
    return new Response(upstream.body, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" } });
  } catch { return new Response(null, { status: 503 }); }
}
