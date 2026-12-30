type RentalPage = { items: { physicalVehicleId: string | null; returnUtc: string }[]; hasNext: boolean; nowUtc: string };

function utcTime(value: string): number {
  if (typeof value !== "string") return NaN;
  return Date.parse(/(?:Z|[+-]\d\d:\d\d)$/i.test(value) ? value : `${value}Z`);
}

export async function loadOverdueVehicles(loadPage: (page: number) => Promise<RentalPage>): Promise<Set<string>> {
  const overdue = new Set<string>();
  for (let page = 1; page <= 100000; page++) {
    const result = await loadPage(page);
    if (!result || !Array.isArray(result.items) || typeof result.hasNext !== "boolean") throw new Error("Invalid rental response");
    const now = utcTime(result.nowUtc);
    if (!Number.isFinite(now)) throw new Error("Invalid server time");
    for (const rental of result.items) {
      if (rental.physicalVehicleId === null) continue;
      if (typeof rental.physicalVehicleId !== "string" || !rental.physicalVehicleId || !Number.isFinite(utcTime(rental.returnUtc))) throw new Error("Invalid rental data");
      if (utcTime(rental.returnUtc) < now) overdue.add(rental.physicalVehicleId.toLowerCase());
    }
    if (!result.hasNext) return overdue;
  }
  throw new Error("Rental pagination limit exceeded");
}
