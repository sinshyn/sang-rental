import { getCatalogModel } from "@/lib/catalog/api";

export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const result = await getCatalogModel(code);
  if (!result.data) return new Response(null, { status: result.unavailable ? 503 : 404 });
  return Response.json(result.data, { headers: { "Cache-Control": "no-store" } });
}
