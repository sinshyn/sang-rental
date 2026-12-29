using Microsoft.EntityFrameworkCore;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

internal static class BookingHoldAvailability
{
    // Keep the original reservation as history. A returned booking stops blocking only
    // after its post-return buffer and a passed return inspection have both completed.
    public static IQueryable<BookingHold> Blocking(SangRentalDbContext db, Guid vehicleId, DateTime start, DateTime end, DateTime now) =>
        db.Set<BookingHold>().Where(h => h.PhysicalVehicleId == vehicleId && h.ReservedStartUtc < end &&
            (h.Status == "Held" && h.ExpiresAtUtc > now && start < h.ReservedEndUtc ||
             h.Status == "Confirmed" &&
             ((from booking in db.Set<Booking>()
               join receipt in db.Set<CatalogFleetAuditEvent>() on booking.Id equals receipt.EntityId
               where booking.HoldId == h.Id && receipt.EntityType == "Booking" && receipt.ActionCode == "VehicleReturned" && receipt.OccurredAtUtc <= now
               select receipt.Id).Any()
                ? !(from booking in db.Set<Booking>()
                    join receipt in db.Set<CatalogFleetAuditEvent>() on booking.Id equals receipt.EntityId
                    where booking.HoldId == h.Id && receipt.EntityType == "Booking" && receipt.ActionCode == "VehicleReturned"
                        && receipt.OccurredAtUtc <= now
                        && receipt.OccurredAtUtc.AddMinutes(EF.Functions.DateDiffMinute(h.ReturnUtc, h.ReservedEndUtc)) <= start
                        && db.Set<VehicleInspection>().Any(inspection => inspection.PhysicalVehicleId == vehicleId
                            && inspection.InspectionTypeCode == "ReturnInspection" && inspection.ResultCode == "Passed"
                            && inspection.InspectedAtUtc >= receipt.OccurredAtUtc && inspection.InspectedAtUtc <= now
                            && inspection.InspectedAtUtc <= start)
                    select receipt.Id).Any()
                : start < h.ReservedEndUtc || h.PickupUtc <= now && h.ReservedEndUtc <= now)));
}
