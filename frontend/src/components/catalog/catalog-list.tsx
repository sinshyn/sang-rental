import Link from "next/link";
import { CatalogCard } from "./catalog-card";
import type { CatalogFacets, CatalogPage, VehicleFamily } from "@/lib/catalog/types";

export function CatalogFilters({ facets, family, categoryCode, brandCode, search }: {
  facets: CatalogFacets; family?: VehicleFamily; categoryCode?: string; brandCode?: string; search?: string;
}) {
  const visibleCategories = family ? facets.categories.filter(category => category.family === family) : facets.categories;
  return <form method="get" className="grid gap-3 rounded-2xl border border-border bg-white p-4 md:grid-cols-[1.2fr_1fr_1fr_auto]">
    {family ? <input type="hidden" name="family" value={family} /> : null}
    <label className="text-sm font-semibold">Tìm mẫu xe<input name="q" defaultValue={search} className="mt-2 min-h-11 w-full rounded-xl border border-input px-3 font-normal outline-none focus:ring-2 focus:ring-ring" placeholder="Ví dụ: Vision, Corolla" /></label>
    <label className="text-sm font-semibold">Danh mục<select name="categoryCode" defaultValue={categoryCode} className="mt-2 min-h-11 w-full rounded-xl border border-input bg-white px-3 font-normal outline-none focus:ring-2 focus:ring-ring"><option value="">Tất cả</option>{visibleCategories.map(category => <option key={category.code} value={category.code}>{category.name}</option>)}</select></label>
    <label className="text-sm font-semibold">Thương hiệu<select name="brandCode" defaultValue={brandCode} className="mt-2 min-h-11 w-full rounded-xl border border-input bg-white px-3 font-normal outline-none focus:ring-2 focus:ring-ring"><option value="">Tất cả</option>{facets.brands.map(brand => <option key={brand.code} value={brand.code}>{brand.name}</option>)}</select></label>
    <button className="self-end rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground">Lọc xe</button>
  </form>;
}

export function CatalogResults({ result, unavailable }: { result: CatalogPage | null; unavailable: boolean }) {
  if (unavailable) return <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-muted-foreground">Danh mục tạm thời chưa kết nối được. Vui lòng thử lại sau.</div>;
  if (!result || result.items.length === 0) return <div className="rounded-2xl border border-dashed border-border bg-white p-8 text-center text-muted-foreground">Chưa có mẫu xe phù hợp với bộ lọc hiện tại.</div>;
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{result.items.map(model => <CatalogCard key={model.code} model={model} />)}</div>;
}

export function CatalogPagination({ page, hasNext, query }: { page: number; hasNext: boolean; query: string }) {
  const previous = page > 1 ? `/xe?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), page: String(page - 1) })}` : null;
  const next = hasNext ? `/xe?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(query)), page: String(page + 1) })}` : null;
  if (!previous && !next) return null;
  return <nav aria-label="Phân trang danh mục" className="flex justify-center gap-3 pt-8">{previous ? <Link href={previous} className="rounded-xl border border-border bg-white px-4 py-2 font-semibold">Trang trước</Link> : null}{next ? <Link href={next} className="rounded-xl bg-primary px-4 py-2 font-semibold text-primary-foreground">Trang sau</Link> : null}</nav>;
}

