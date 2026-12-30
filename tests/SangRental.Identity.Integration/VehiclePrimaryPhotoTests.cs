using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyPrimaryVehiclePhotoAsync(DbContextOptions<SangRentalDbContext> options, Guid vehicleId)
    {
        step = "primary vehicle photo";
        var primaryId = Guid.NewGuid(); var additionalId = Guid.NewGuid(); var replacementId = Guid.NewGuid();
        async Task<byte[]> Version()
        {
            await using var db = new SangRentalDbContext(options);
            return await db.Set<PhysicalVehicle>().Where(x => x.Id == vehicleId).Select(x => x.RowVersion).SingleAsync();
        }
        async Task Add(Guid id, string action, byte[] version)
        {
            await using var db = new SangRentalDbContext(options);
            await new CatalogFleetCommandService(db, new BookingTestActor(), TimeProvider.System).AddVehicleMediaAsync(vehicleId, id, action, new VehicleIntakeMedia("VehiclePhoto", "test/" + id, "image/png", action == "primary"), version, default);
        }
        async Task Retire(Guid id, byte[] version)
        {
            await using var db = new SangRentalDbContext(options);
            await new CatalogFleetCommandService(db, new BookingTestActor(), TimeProvider.System).RetireVehicleMediaAsync(vehicleId, id, version, default);
        }
        await Add(primaryId, "primary", await Version());
        await Add(additionalId, "photo", await Version());
        var before = await Version();
        async Task<bool> TryRetire()
        {
            try { await Retire(primaryId, before); return true; }
            catch (DbUpdateConcurrencyException) { return false; }
        }
        var attempts = await Task.WhenAll(TryRetire(), TryRetire());
        Check(attempts.Count(success => success) == 1, "Concurrent primary removal commits once");
        await ExpectAsync<DbUpdateConcurrencyException>(() => Retire(additionalId, before));
        await using (var db = new SangRentalDbContext(options))
        {
            var photos = await db.Set<PhysicalVehicleMedia>().AsNoTracking().Where(x => x.PhysicalVehicleId == vehicleId).ToListAsync();
            Check(photos.Single(x => x.Id == primaryId).RetiredAtUtc != null && photos.Single(x => x.Id == additionalId).RetiredAtUtc == null, "Retiring primary preserves history and other photos");
            Check(await db.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityId == vehicleId && x.ActionCode == "PhotoRetired" && x.Reason == primaryId.ToString()) == 1, "Primary removal is audited once");
        }
        await Add(replacementId, "primary", await Version());
        await using (var db = new SangRentalDbContext(options))
        {
            var active = await db.Set<PhysicalVehicleMedia>().Where(x => x.PhysicalVehicleId == vehicleId && x.RetiredAtUtc == null).ToListAsync();
            Check(active.Count == 2 && active.Single(x => x.IsPrimary).Id == replacementId, "A new primary can be added without losing additional photo");
        }
        Console.WriteLine("PASS primary photo removal, history, audit, version and replacement checks.");
    }
}
