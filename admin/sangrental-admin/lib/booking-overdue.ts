type BookingPeriod = { status: string; returned: boolean; pickupUtc: string; returnUtc: string };

function utcTime(value: string): number {
  return Date.parse(/(?:Z|[+-]\d\d:\d\d)$/i.test(value) ? value : `${value}Z`);
}

export function isBookingOverdue(booking: BookingPeriod, now: number): boolean {
  return booking.status === "Confirmed" && !booking.returned
    && utcTime(booking.pickupUtc) <= now && utcTime(booking.returnUtc) < now;
}
