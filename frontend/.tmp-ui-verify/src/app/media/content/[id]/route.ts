export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const base = process.env.API_BASE_URL?.replace(/\/$/, "");
  if (!base || !/^[a-f0-9]{32}$/.test(id)) return new Response(null, { status: 404 });
  const headers = new Headers();
  const range = request.headers.get("range");
  if (range) headers.set("range", range);
  try {
    const upstream = await fetch(`${base}/media/content/${id}`, { headers, cache: "no-store", redirect: "error", signal: request.signal });
    const responseHeaders = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    for (const name of ["content-type", "content-length", "content-range", "accept-ranges"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
