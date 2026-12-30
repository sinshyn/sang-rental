export async function countFleetPages(loadPage: (page: number) => Promise<unknown[]>): Promise<number> {
  let total = 0;
  for (let page = 1; page <= 100000; page++) {
    const vehicles = await loadPage(page);
    total += vehicles.length;
    if (vehicles.length < 50) return total;
  }
  throw new Error("Fleet count exceeded pagination limit");
}

export async function summarizeFleetPages<T>(loadPage: (page: number) => Promise<T[]>, statusOf: (vehicle: T) => string): Promise<{ total: number; byStatus: Record<string, number> }> {
  let total = 0;
  const byStatus: Record<string, number> = {};
  for (let page = 1; page <= 100000; page++) {
    const vehicles = await loadPage(page);
    total += vehicles.length;
    for (const vehicle of vehicles) {
      const status = statusOf(vehicle);
      byStatus[status] = (byStatus[status] ?? 0) + 1;
    }
    if (vehicles.length < 50) return { total, byStatus };
  }
  throw new Error("Fleet statistics exceeded pagination limit");
}
