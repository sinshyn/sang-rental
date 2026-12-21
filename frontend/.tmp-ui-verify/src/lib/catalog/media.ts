export function catalogMediaUrl(imageId: string, fileName: string) {
  const base = process.env.CATALOG_MEDIA_BASE_URL?.replace(/\/$/, "");
  if (!base) return null;
  return `${base}/media/catalog/${imageId}/${encodeURIComponent(fileName)}`;
}

