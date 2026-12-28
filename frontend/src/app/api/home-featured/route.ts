import { getCatalogModels } from "@/lib/catalog/api";

export async function GET(request: Request) {
  const page = Number(new URL(request.url).searchParams.get("page"));
  if (!Number.isSafeInteger(page) || page < 2 || page > 10000) return new Response(null, { status: 400 });
  const result = await getCatalogModels({ page, pageSize: 12, featured: true });
  if (!result.data) return new Response(null, { status: 503 });
  return Response.json(result.data, { headers: { "Cache-Control": "no-store" } });
}
