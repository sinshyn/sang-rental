using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Api;

public static class HandoverReadinessEndpoints
{
    public static void MapHandoverReadinessEndpoints(this WebApplication app)
    {
        app.MapGet("/api/admin/bookings/{bookingId:guid}/handover-readiness", async (Guid bookingId,
            HttpContext context, IConfiguration config, SangRentalDbContext db, ICatalogFleetActorSource actors,
            TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            if (!config.GetValue<bool>("Handover:Enabled")) return Results.StatusCode(503);
            if (!actors.GetRequiredActor().IsAdmin) return Results.Forbid();
            var item = await (from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join vehicle in db.Set<PhysicalVehicle>().AsNoTracking() on hold.PhysicalVehicleId equals vehicle.Id
                where booking.Id == bookingId
                select new { booking.Id, booking.TotalAmount, hold.Status, hold.VehicleModelId,
                    hold.PhysicalVehicleId, hold.ReservedStartUtc, hold.ReservedEndUtc,
                    vehicle.RecordLifecycle, vehicle.OperationalStatus, AssignedModelId = vehicle.VehicleModelId }).SingleOrDefaultAsync(ct);
            if (item is null) return Results.NotFound();

            var now = clock.GetUtcNow().UtcDateTime;
            var returned = await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "VehicleReturned", ct);
            var handedOver = await db.Set<HandoverRecord>().AnyAsync(h => h.BookingId == bookingId, ct);
            var maintenance = await db.Set<MaintenanceEpisode>().AnyAsync(m => m.PhysicalVehicleId == item.PhysicalVehicleId
                && m.StatusCode != "Cancelled" && m.ScheduledStartUtc < item.ReservedEndUtc
                && (m.ActualEndUtc != null ? m.ActualEndUtc > item.ReservedStartUtc : m.ScheduledEndUtc == null || m.ScheduledEndUtc <= now || m.ScheduledEndUtc > item.ReservedStartUtc), ct);
            var onlineAmount = await db.Set<SePayTransaction>().Where(t => t.BookingId == bookingId && t.Disposition == "Confirmed")
                .SumAsync(t => (decimal?)t.Amount, ct) ?? 0m;
            var manuallyPaid = await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "ManualPaymentConfirmed", ct);
            var documentKinds = await db.Set<BookingDocument>().Where(d => d.BookingId == bookingId && d.IsStored && d.DeletedAtUtc == null
                && (d.DeleteAfterUtc == null || d.DeleteAfterUtc > now)).Select(d => d.Kind).Distinct().ToListAsync(ct);
            var signingAssetConfigured = await db.Set<CompanySigningAsset>().AnyAsync(ct);
            return Results.Ok(new {
                bookingConfirmed = item.Status == "Confirmed" && !returned && !handedOver,
                handedOver,
                returned,
                vehicleAvailable = item.RecordLifecycle == "Active" && item.OperationalStatus == "Ready"
                    && item.AssignedModelId == item.VehicleModelId && !maintenance,
                verifiedAmount = manuallyPaid ? item.TotalAmount : onlineAmount,
                amountDue = manuallyPaid ? 0m : Math.Max(0m, item.TotalAmount - onlineAmount),
                identityImageStored = documentKinds.Contains("IdentityDocument"),
                licenseImageStored = documentKinds.Contains("DrivingLicense"),
                signingAssetConfigured,
                // Images alone do not prove document validity. Vehicle evidence and the
                // final, locked validation must be implemented before handover is enabled.
                canFinalize = false
            });
        }).RequireAuthorization("AdminAccess");
    }
}
