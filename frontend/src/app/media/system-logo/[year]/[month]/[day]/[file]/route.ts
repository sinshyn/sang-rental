export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ year: string; month: string; day: string; file: string }> }) {
  const { year, month, day, file } = await context.params;
  const base = process.env.API_BASE_URL?.replace(/\/$/, "");
  if (!base || !/^\d{4}$/.test(year) || !/^\d{2}$/.test(month) || !/^\d{2}$/.test(day) || !/^[a-f0-9]{32}\.(webp|jpg|ico)$/.test(file)) return new Response(null, { status: 404 });
  try {
    const upstream = await fetch(`${base}/media/system-logo/${year}/${month}/${day}/${file}`, { cache: "no-store", redirect: "error", signal: request.signal });
    const headers = new Headers({ "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
    const type = upstream.headers.get("content-type");
    if (type) headers.set("Content-Type", type);
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
