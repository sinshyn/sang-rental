export function catalogMediaUrl(imageId: string, fileName: string) {
  if (!/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(imageId) || !/^[a-z\d][a-z\d._-]{0,127}$/i.test(fileName)) return null;
  return `/media/catalog/${imageId}/${encodeURIComponent(fileName)}`;
}

