using System.Security.Cryptography;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class HandoverReadinessEndpoints
{
    public static void MapHandoverReadinessEndpoints(this WebApplication app)
    {
        app.MapGet("/api/admin/bookings/{bookingId:guid}/handover/{part}", async (Guid bookingId, string part,
            HttpContext context, IConfiguration config, SangRentalDbContext db, ICatalogFleetActorSource actors,
            IMediaStorage storage, IDataProtectionProvider protection, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            context.Response.Headers.XContentTypeOptions = "nosniff";
            if (!config.GetValue<bool>("Handover:Enabled")) return Results.StatusCode(503);
            var actor = actors.GetRequiredActor();
            if (part is not ("receipt" or "signature")) return Results.NotFound();
            var record = await db.Set<HandoverRecord>().AsNoTracking().SingleOrDefaultAsync(x => x.BookingId == bookingId, ct);
            if (record is null) return Results.NotFound();
            byte[] bytes;
            try
            {
                if (part == "receipt") bytes = new HandoverReceiptProtection(protection).Unprotect(bookingId, record.ProtectedReceiptSnapshot, record.ReceiptSnapshotHash);
                else
                {
                    bytes = await storage.ReadPrivateOriginalAsync(record.CustomerSignatureStorageKey, ct);
                    if (!CryptographicOperations.FixedTimeEquals(SHA256.HashData(bytes), record.CustomerSignatureHash))
                        return Results.Problem(statusCode: 500);
                }
            }
            catch (Exception error) when (error is CryptographicException or FileNotFoundException or DirectoryNotFoundException or MediaValidationException)
            {
                return Results.Problem(statusCode: 500);
            }
            db.Add(new CatalogFleetAuditEvent { EntityType = "HandoverRecord", EntityId = record.Id, ActionCode = "HandoverEvidenceViewed", ActorReference = actor.Reference, OccurredAtUtc = clock.GetUtcNow().UtcDateTime, CorrelationId = Guid.NewGuid(), Reason = part });
            await db.SaveChangesAsync(ct);
            return Results.File(bytes, part == "receipt" ? "application/json" : "image/png");
        }).RequireAuthorization(AdminIdentityServices.ManageOrders);

        app.MapGet("/api/admin/bookings/{bookingId:guid}/handover-readiness", async (Guid bookingId,
            HttpContext context, IConfiguration config, SangRentalDbContext db, ICatalogFleetActorSource actors,
            TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            if (!config.GetValue<bool>("Handover:Enabled")) return Results.StatusCode(503);
            var item = await (from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join vehicle in db.Set<PhysicalVehicle>().AsNoTracking() on hold.PhysicalVehicleId equals vehicle.Id
                where booking.Id == bookingId
                select new { booking.Id, booking.TotalAmount, booking.DueNow, hold.Status, hold.VehicleModelId,
                    hold.PhysicalVehicleId, hold.ReservedStartUtc, hold.ReservedEndUtc,
                    vehicle.RecordLifecycle, vehicle.OperationalStatus, AssignedModelId = vehicle.VehicleModelId }).SingleOrDefaultAsync(ct);
            if (item is null) return Results.NotFound();

            var now = clock.GetUtcNow().UtcDateTime;
            var returned = await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "VehicleReturned", ct);
            var handedOver = await db.Set<HandoverRecord>().AnyAsync(h => h.BookingId == bookingId, ct);
            var maintenance = await db.Set<MaintenanceEpisode>().AnyAsync(m => m.PhysicalVehicleId == item.PhysicalVehicleId
                && m.StatusCode != "Cancelled" && m.ScheduledStartUtc < item.ReservedEndUtc
                && (m.ActualEndUtc != null ? m.ActualEndUtc > item.ReservedStartUtc : m.ScheduledEndUtc == null || m.ScheduledEndUtc <= now || m.ScheduledEndUtc > item.ReservedStartUtc), ct);
            var previousOverdue = await (from previous in db.Set<Booking>().AsNoTracking()
                join previousHold in db.Set<BookingHold>().AsNoTracking() on previous.HoldId equals previousHold.Id
                where previous.Id != bookingId && previousHold.PhysicalVehicleId == item.PhysicalVehicleId
                    && previousHold.Status == "Confirmed" && previousHold.ReturnUtc < now
                    && previousHold.ReservedStartUtc < item.ReservedStartUtc
                    && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == previous.Id && a.ActionCode == "VehicleReturned")
                orderby previousHold.ReturnUtc
                select new { orderCode = previous.PaymentReference, returnUtc = previousHold.ReturnUtc }).FirstOrDefaultAsync(ct);
            var onlineAmount = await db.Set<SePayTransaction>().Where(t => t.BookingId == bookingId && t.Disposition == "Confirmed")
                .SumAsync(t => (decimal?)t.Amount, ct) ?? 0m;
            var manuallyPaid = await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "ManualPaymentConfirmed", ct);
            var documentKinds = await db.Set<BookingDocument>().Where(d => d.BookingId == bookingId && d.IsStored && d.DeletedAtUtc == null
                && (d.DeleteAfterUtc == null || d.DeleteAfterUtc > now)).Select(d => d.Kind).Distinct().ToListAsync(ct);
            var asset = await db.Set<CompanySigningAsset>().AsNoTracking().OrderByDescending(x => x.CreatedAtUtc).ThenByDescending(x => x.Id).FirstOrDefaultAsync(ct);
            var plate = await db.Set<VehicleRegistration>().AsNoTracking().Where(x => x.PhysicalVehicleId == item.PhysicalVehicleId && x.ValidFromUtc <= now && (x.ValidToUtc == null || x.ValidToUtc > now)).OrderByDescending(x => x.ValidFromUtc).Select(x => x.PlateDisplay).FirstOrDefaultAsync(ct);
            var dueNowRecorded = manuallyPaid && await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "ManualPaymentDueNowConfirmed", ct);
            var balancePaid = await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "HandoverBalanceConfirmed", ct);
            var verifiedAmount = RecordedBookingPayment.Amount(item.TotalAmount, item.DueNow, onlineAmount, manuallyPaid, dueNowRecorded, balancePaid);
            HandoverConfirmationEndpoints.ReceiptPreview? preview = null;
            if (asset is not null && !string.IsNullOrEmpty(plate))
            {
                var booking = await db.Set<Booking>().AsNoTracking().SingleAsync(x => x.Id == bookingId, ct);
                var hold = await db.Set<BookingHold>().AsNoTracking().SingleAsync(x => x.Id == booking.HoldId, ct);
                var vehicle = await db.Set<PhysicalVehicle>().AsNoTracking().SingleAsync(x => x.Id == hold.PhysicalVehicleId, ct);
                if (verifiedAmount.HasValue) preview = await HandoverConfirmationEndpoints.CreatePreviewAsync(db, booking, hold, vehicle, plate, verifiedAmount.Value, asset, ct);
            }
            return Results.Ok(new {
                bookingConfirmed = item.Status == "Confirmed" && !returned && !handedOver,
                handedOver,
                returned,
                vehicleAvailable = item.RecordLifecycle == "Active" && item.OperationalStatus == "Ready"
                    && item.AssignedModelId == item.VehicleModelId && !maintenance,
                verifiedAmount,
                amountDue = verifiedAmount.HasValue ? Math.Max(0m, item.TotalAmount - verifiedAmount.Value) : (decimal?)null,
                paymentNeedsReview = !verifiedAmount.HasValue,
                identityImageStored = documentKinds.Contains("IdentityDocument"),
                licenseImageStored = documentKinds.Contains("DrivingLicense"),
                signingAssetConfigured = asset is not null,
                confirmationEnabled = config.GetValue<bool>("Handover:ConfirmationEnabled"),
                plateAvailable = !string.IsNullOrEmpty(plate),
                maintenanceConflict = maintenance,
                previousOverdue,
                preview,
                previewHash = preview is null ? null : HandoverConfirmationEndpoints.PreviewHash(preview),
                canFinalize = config.GetValue<bool>("Handover:ConfirmationEnabled") && preview is not null && item.Status == "Confirmed" && !returned && !handedOver && item.RecordLifecycle == "Active" && item.OperationalStatus == "Ready" && item.AssignedModelId == item.VehicleModelId && !maintenance && verifiedAmount >= item.TotalAmount
            });
        }).RequireAuthorization(AdminIdentityServices.ManageOrders);
    }
}
