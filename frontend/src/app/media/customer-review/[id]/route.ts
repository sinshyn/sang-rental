export const dynamic = "force-dynamic";
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const base = process.env.API_BASE_URL?.replace(/\/$/, "");
  if (!base || !/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(id)) return new Response(null, { status: 404 });
  try {
    const upstream = await fetch(`${base}/api/customer-reviews/${id}/avatar`, { cache: "no-store", redirect: "error", signal: request.signal });
    const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    const type = upstream.headers.get("content-type"); if (type) headers.set("content-type", type);
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch { return new Response(null, { status: 503 }); }
}
