import { CatalogFilters, CatalogPagination, CatalogResults } from "@/components/catalog/catalog-list";
import { getCatalogFacets, getCatalogModels } from "@/lib/catalog/api";
import type { VehicleFamily } from "@/lib/catalog/types";
import Link from "next/link";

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
  const title = family === "Motorcycle" ? "Khám phá xe máy" : family === "Car" ? "Khám phá ô tô" : "Khám phá các dòng xe";
  return <main id="main-content" className="bg-[#f5faff] text-[#001e2c]">
    <section className="bg-gradient-to-br from-[#e9f5ff] via-[#f5faff] to-[#d1ecff]"><div className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-8 lg:px-12 lg:pb-20 lg:pt-12">
      <nav aria-label="Đường dẫn" className="flex items-center gap-2 text-sm text-[#3f484e]"><Link href="/" className="hover:text-[#087ea4]">Trang chủ</Link><span aria-hidden="true">/</span><span aria-current="page">{title}</span></nav>
      <div className="mt-8 max-w-2xl"><p className="text-xs font-bold tracking-[.15em] text-[#087ea4]">HÀNH TRÌNH CÙNG SANGRENTAL</p><h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-5xl">{title}</h1><p className="mt-4 text-sm leading-7 text-[#3f484e] sm:text-base">Tìm phương tiện phù hợp để khám phá Đà Nẵng theo cách của bạn.</p></div>
      <nav aria-label="Loại phương tiện" className="mt-7 flex flex-wrap gap-2">{[{ label: "Tất cả", href: "/xe", active: !family }, { label: "Xe máy", href: "/xe?family=Motorcycle", active: family === "Motorcycle" }, { label: "Ô tô", href: "/xe?family=Car", active: family === "Car" }].map(item => <Link key={item.href} href={item.href} aria-current={item.active ? "page" : undefined} className={`rounded-full px-5 py-2.5 text-sm font-semibold ${item.active ? "bg-[#087ea4] text-white shadow-sm" : "bg-white text-[#006483] hover:bg-[#d1ecff]"}`}>{item.label}</Link>)}</nav>
    </div></section>
    <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-8 lg:px-12"><div className="relative -mt-6"><CatalogFilters facets={facetsResult.data ?? { categories: [], brands: [] }} family={family} categoryCode={categoryCode} brandCode={brandCode} search={search} /></div><section className="mt-12" aria-labelledby="catalog-heading"><div className="mb-6"><p className="text-xs font-bold tracking-[.15em] text-[#087ea4]">LỰA CHỌN CHO HÀNH TRÌNH</p><h2 id="catalog-heading" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Danh sách phương tiện</h2></div><CatalogResults result={modelsResult.data} unavailable={facetsResult.unavailable || modelsResult.unavailable} /><CatalogPagination page={page} hasNext={modelsResult.data?.hasNext ?? false} query={query.toString()} /></section></div>
  </main>;
}

