import { CatalogFilters, CatalogPagination, CatalogResults } from "@/components/catalog/catalog-list";
import { getCatalogFacets, getCatalogModels } from "@/lib/catalog/api";
import type { VehicleFamily } from "@/lib/catalog/types";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
function one(value: string | string[] | undefined) { return Array.isArray(value) ? value[0] : value; }

export default async function CatalogPage({ searchParams }: { searchParams: SearchParams }) {
  const input = await searchParams;
  const familyValue = one(input.family);
  const family = familyValue === "Motorcycle" || familyValue === "Car" ? familyValue as VehicleFamily : undefined;
  const categoryCode = one(input.categoryCode);
  const brandCode = one(input.brandCode);
  const search = one(input.q);
  const pageValue = Number(one(input.page) ?? "1");
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const [facetsResult, modelsResult] = await Promise.all([getCatalogFacets(family), getCatalogModels({ family, categoryCode, brandCode, search, page })]);
  const query = new URLSearchParams();
  if (family) query.set("family", family); if (categoryCode) query.set("categoryCode", categoryCode); if (brandCode) query.set("brandCode", brandCode); if (search) query.set("q", search);
  return <main id="main-content" className="mx-auto max-w-6xl px-6 py-12"><p className="text-xs font-bold tracking-[0.2em] text-primary">CATALOG</p><h1 className="mt-3 text-4xl font-extrabold tracking-tight">Danh sách xe</h1><p className="mt-4 max-w-2xl text-muted-foreground">Lọc theo loại phương tiện, danh mục hoặc thương hiệu. Giá và khả dụng sẽ được bổ sung sau khi chính sách được phê duyệt.</p><div className="mt-8"><CatalogFilters facets={facetsResult.data ?? { categories: [], brands: [] }} family={family} categoryCode={categoryCode} brandCode={brandCode} search={search} /></div><div className="mt-8"><CatalogResults result={modelsResult.data} unavailable={facetsResult.unavailable || modelsResult.unavailable} /><CatalogPagination page={page} hasNext={modelsResult.data?.hasNext ?? false} query={query.toString()} /></div></main>;
}

