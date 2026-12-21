import type { CatalogFacets, CatalogModelDetail, CatalogPage, VehicleFamily } from "./types";

type ApiResult<T> = { data: T | null; unavailable: boolean };

const apiBaseUrl = process.env.API_BASE_URL?.replace(/\/$/, "");
const requestTimeoutMs = 5000;

async function getJson<T>(path: string): Promise<ApiResult<T>> {
  if (!apiBaseUrl) return { data: null, unavailable: true };
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);
  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return { data: null, unavailable: response.status >= 500 };
    return { data: (await response.json()) as T, unavailable: false };
  } catch {
    return { data: null, unavailable: true };
  } finally {
    clearTimeout(timeout);
  }
}

function params(values: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && String(value).trim() !== "") search.set(key, String(value));
  }
  return search.toString();
}

export async function getCatalogFacets(family?: VehicleFamily) {
  return getJson<CatalogFacets>(`/api/catalog/facets${family ? `?family=${family}` : ""}`);
}

export async function getCatalogModels(input: {
  family?: VehicleFamily;
  categoryCode?: string;
  brandCode?: string;
  search?: string;
  page?: number;
  featured?: boolean;
  pageSize?: number;
}) {
  const query = params({ family: input.family, categoryCode: input.categoryCode, brandCode: input.brandCode,
    q: input.search, page: input.page ?? 1, pageSize: input.pageSize ?? 12, featured: input.featured ? "true" : undefined });
  return getJson<CatalogPage>(`/api/catalog/models?${query}`);
}

export async function getCatalogModel(code: string) {
  return getJson<CatalogModelDetail>(`/api/catalog/models/${encodeURIComponent(code)}`);
}

