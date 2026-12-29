export type VehicleFamily = "Motorcycle" | "Car";

export type CatalogImage = {
  imageId: string;
  fileName: string;
  mediaType: string;
  width: number;
  height: number;
  altText: string;
};

export type CatalogCategory = { code: string; name: string; family: VehicleFamily };
export type CatalogBrand = { code: string; name: string; logoUrl?: string | null };

export type CatalogModelCard = {
  code: string;
  displayName: string;
  summary: string | null;
  family: VehicleFamily;
  category: CatalogCategory;
  brand: CatalogBrand;
  isFeatured: boolean;
  dailyRate?: string | null;
  seatCount?: number | null;
  engineDisplacementCc?: number | null;
  transmissionCode?: string | null;
  primaryImage: CatalogImage;
};

export type CatalogModelDetail = Omit<CatalogModelCard, "primaryImage"> & {
  dailyRate: string | null;
  description: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  images: CatalogImage[];
};

export type CatalogPage = {
  items: CatalogModelCard[];
  page: number;
  pageSize: number;
  hasNext: boolean;
};

export type CatalogFacets = { categories: CatalogCategory[]; brands: CatalogBrand[] };

