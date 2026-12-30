export function rentalStatus(returnTime: number, now: number): "overdue" | "dueSoon" | "renting" {
  if (returnTime < now) return "overdue";
  return returnTime < now + 24 * 60 * 60 * 1000 ? "dueSoon" : "renting";
}
