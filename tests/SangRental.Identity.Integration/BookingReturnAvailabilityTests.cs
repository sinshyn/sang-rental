using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyReturnedAvailabilityAsync(DbContextOptions<SangRentalDbContext> options,
        Guid bookingId, Guid holdId, Guid modelId, Guid vehicleId, DateTimeOffset pickup)
    {
        var returnTime = pickup.AddMinutes(1);
        var now = pickup.AddMinutes(10);
        var receiptId = Guid.NewGuid();
        var inspectionId = Guid.NewGuid();
        Guid? maintenanceId = null;
        async Task<BookingHold?> Hold(DateTimeOffset start, DateTimeOffset clockTime)
        {
            await using var db = new SangRentalDbContext(options);
            return await new BookingInventoryService(db, new BookingTestClock(clockTime)).HoldAsync(modelId, start, start.AddHours(2), CancellationToken.None);
        }
        try
        {
            await using (var db = new SangRentalDbContext(options))
            {
                var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId);
                hold.Status = "Confirmed";
                await db.SaveChangesAsync();
            }
            Check(await Hold(pickup.AddMinutes(91), now) is null, "Unreturned booking blocks overlapping rental");
            Check(await Hold(pickup.AddHours(4), pickup.AddHours(3)) is null, "Overdue unreturned vehicle remains unavailable");
            await using (var db = new SangRentalDbContext(options))
            {
                db.Add(new CatalogFleetAuditEvent { Id = receiptId, EntityType = "Booking", EntityId = bookingId,
                    ActionCode = "VehicleReturned", ActorReference = "booking-test", OccurredAtUtc = returnTime.UtcDateTime, CorrelationId = Guid.NewGuid() });
                await db.SaveChangesAsync();
            }
            Check(await Hold(pickup.AddMinutes(91), now) is null, "Return without passed inspection blocks rental");
            await using (var db = new SangRentalDbContext(options))
            {
                var inventory = new BookingInventoryService(db, new BookingTestClock(now));
                var before = await db.Set<BookingHold>().CountAsync(h => h.VehicleModelId == modelId);
                var blocked = await inventory.SuggestAsync(modelId, pickup.AddMinutes(91), pickup.AddMinutes(211), CancellationToken.None);
                Check(blocked.Count == 0, "Suggestions exclude returned vehicles without inspection");
                Check(await db.Set<BookingHold>().CountAsync(h => h.VehicleModelId == modelId) == before, "Suggestions do not create holds");
            }
            await using (var db = new SangRentalDbContext(options))
            {
                db.Add(new VehicleInspection { Id = inspectionId, PhysicalVehicleId = vehicleId, InspectionTypeCode = "ReturnInspection", ResultCode = "Failed",
                    InspectedAtUtc = returnTime.AddMinutes(5).UtcDateTime, InspectorReference = "booking-test", CreatedAtUtc = now.UtcDateTime, CreatedByReference = "booking-test" });
                await db.SaveChangesAsync();
            }
            Check(await Hold(pickup.AddMinutes(91), now) is null, "Failed return inspection blocks rental");
            await using (var db = new SangRentalDbContext(options))
            {
                db.Add(new VehicleInspection { Id = Guid.NewGuid(), PhysicalVehicleId = vehicleId, InspectionTypeCode = "ReturnInspection", ResultCode = "Passed",
                    InspectedAtUtc = returnTime.AddMinutes(6).UtcDateTime, InspectorReference = "booking-test", CreatedAtUtc = now.UtcDateTime, CreatedByReference = "booking-test" });
                await db.SaveChangesAsync();
            }
            Check(await Hold(pickup.AddMinutes(91).AddSeconds(-1), now) is null, "Return buffer blocks until exact boundary");
            await using (var db = new SangRentalDbContext(options))
            {
                var suggested = await new BookingInventoryService(db, new BookingTestClock(now))
                    .SuggestAsync(modelId, pickup.AddMinutes(91), pickup.AddMinutes(211), CancellationToken.None);
                Check(suggested.Count == 3 && suggested[0].Pickup == pickup.AddDays(1).AddMinutes(91)
                    && suggested[0].Return - suggested[0].Pickup == TimeSpan.FromHours(2), "Suggestions preserve duration and return available dates");
            }
            await using (var db = new SangRentalDbContext(options))
            {
                var service = new CatalogFleetCommandService(db, new BookingTestActor(), new BookingTestClock(now));
                await ExpectAsync<CatalogFleetRuleException>(() => service.ScheduleMaintenanceAsync(vehicleId, pickup.AddMinutes(60).UtcDateTime, pickup.AddMinutes(70).UtcDateTime, "availability fixture"));
                maintenanceId = await service.ScheduleMaintenanceAsync(vehicleId, pickup.AddMinutes(61).UtcDateTime, pickup.AddMinutes(70).UtcDateTime, "availability fixture");
            }
            await using (var db = new SangRentalDbContext(options))
            {
                await db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityId == maintenanceId && a.ActorReference == "booking-test").ExecuteDeleteAsync();
                await db.Set<MaintenanceEpisode>().Where(m => m.Id == maintenanceId && m.PhysicalVehicleId == vehicleId && m.CreatedByReference == "booking-test").ExecuteDeleteAsync();
                maintenanceId = null;
            }
            await using (var db = new SangRentalDbContext(options))
            {
                var service = new CatalogFleetCommandService(db, new BookingTestActor(), new BookingTestClock(now));
                maintenanceId = await service.ScheduleMaintenanceAsync(vehicleId, pickup.AddDays(1).AddMinutes(90).UtcDateTime, pickup.AddDays(1).AddHours(4).UtcDateTime, "availability fixture");
            }
            await using (var db = new SangRentalDbContext(options))
            {
                var suggested = await new BookingInventoryService(db, new BookingTestClock(now))
                    .SuggestAsync(modelId, pickup.AddMinutes(91), pickup.AddMinutes(211), CancellationToken.None);
                Check(suggested.Count == 3 && suggested[0].Pickup == pickup.AddDays(2).AddMinutes(91), "Suggestions skip maintenance overlap");
                await db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityId == maintenanceId && a.ActorReference == "booking-test").ExecuteDeleteAsync();
                await db.Set<MaintenanceEpisode>().Where(m => m.Id == maintenanceId && m.PhysicalVehicleId == vehicleId && m.CreatedByReference == "booking-test").ExecuteDeleteAsync();
                maintenanceId = null;
            }
            var concurrent = await Task.WhenAll(Hold(pickup.AddMinutes(91), now), Hold(pickup.AddMinutes(91), now));
            Check(concurrent.Count(x => x is not null) == 1, "One concurrent booking succeeds after returned vehicle is ready");
            Console.WriteLine("PASS returned availability, overdue, buffers, maintenance and concurrency SQL checks.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            if (maintenanceId is not null)
            {
                await db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityId == maintenanceId && a.ActorReference == "booking-test").ExecuteDeleteAsync();
                await db.Set<MaintenanceEpisode>().Where(m => m.Id == maintenanceId && m.PhysicalVehicleId == vehicleId && m.CreatedByReference == "booking-test").ExecuteDeleteAsync();
            }
            await db.Set<VehicleInspection>().Where(i => i.PhysicalVehicleId == vehicleId && i.CreatedByReference == "booking-test").ExecuteDeleteAsync();
            await db.Set<CatalogFleetAuditEvent>().Where(a => a.Id == receiptId && a.EntityId == bookingId && a.ActorReference == "booking-test").ExecuteDeleteAsync();
            Check(!await db.Set<VehicleInspection>().AnyAsync(i => i.Id == inspectionId) && !await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.Id == receiptId), "Return availability test records cleaned");
        }
    }
}
