export function bookingStatus(booking: { status: string; handedOver?: boolean; returned?: boolean }): string {
  if (booking.returned) return "Returned";
  if (booking.handedOver && booking.status === "Confirmed") return "Handover";
  return booking.status === "Expired" ? "Cancelled" : booking.status;
}
