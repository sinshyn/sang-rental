export type RentalPage = { items: { id: string; physicalVehicleId: string }[]; hasNext: boolean };

export async function findCurrentRental(vehicleId: string, loadPage: (page: number) => Promise<RentalPage>): Promise<string | null> {
  let bookingId: string | null = null;
  for (let page = 1; page <= 100000; page++) {
    const result = await loadPage(page);
    if (!result || !Array.isArray(result.items) || typeof result.hasNext !== "boolean" || result.items.some(item => typeof item.id !== "string" || typeof item.physicalVehicleId !== "string")) throw new Error("Invalid rental response");
    for (const item of result.items) {
      if (item.physicalVehicleId.toLowerCase() !== vehicleId.toLowerCase()) continue;
      if (bookingId && bookingId !== item.id) throw new Error("Multiple active rentals");
      bookingId = item.id;
    }
    if (!result.hasNext) return bookingId;
  }
  throw new Error("Rental pagination limit exceeded");
}
