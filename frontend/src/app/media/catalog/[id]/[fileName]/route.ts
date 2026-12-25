export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string; fileName: string }> }) {
  const { id, fileName } = await context.params;
  const base = process.env.API_BASE_URL?.replace(/\/$/, "");
  if (!base || !/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(id) || !/^[a-z\d][a-z\d._-]{0,127}$/i.test(fileName)) return new Response(null, { status: 404 });
  try {
    const upstream = await fetch(`${base}/media/catalog/${id}/${encodeURIComponent(fileName)}`, { cache: "no-store", redirect: "error", signal: request.signal });
    const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    for (const name of ["content-type", "content-length"]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
