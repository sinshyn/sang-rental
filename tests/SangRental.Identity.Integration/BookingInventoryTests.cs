using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyBookingInventoryAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436"))
            throw new InvalidOperationException("Unexpected database host");
        connection.DataSource = "tcp:127.0.0.1,1436";
        connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        Guid modelId, vehicleId;
        await using (var setup = new SangRentalDbContext(options))
        {
            var pending = (await setup.Database.GetPendingMigrationsAsync()).ToArray();
            if (pending.Any(x => x != "20261220122840_BookingSnapshots")) throw new InvalidOperationException("Unexpected pending migrations");
            var category = await setup.Set<VehicleCategory>().AsNoTracking().FirstAsync(x => x.Status == "Active");
            var brand = await setup.Set<VehicleBrand>().AsNoTracking().FirstAsync(x => x.LifecycleStatus == "Active");
            var suffix = Guid.NewGuid().ToString("N")[..12];
            var now = DateTime.UtcNow;
            var model = new VehicleModel { VehicleCategoryId = category.Id, VehicleBrandId = brand.Id,
                Code = "booking-test-" + suffix, CommercialName = "Booking test " + suffix, Status = "Active",
                CreatedAtUtc = now, CreatedByReference = "booking-test" };
            var vehicle = new PhysicalVehicle { VehicleModelId = model.Id, AssetCode = "booking-test-" + suffix,
                RecordLifecycle = "Active", OperationalStatus = "Ready", CreatedAtUtc = now, CreatedByReference = "booking-test" };
            modelId = model.Id; vehicleId = vehicle.Id;
            setup.Add(model); setup.Add(vehicle); await setup.SaveChangesAsync();
        }
        try
        {
        var pickup = DateTimeOffset.UtcNow.AddDays(7);
        await using (var db = new SangRentalDbContext(options))
        {
            await using var transaction = await db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
            var provisional = await new BookingInventoryService(db, TimeProvider.System)
                .HoldAsync(modelId, pickup.AddDays(4), pickup.AddDays(4).AddHours(2), CancellationToken.None);
            Check(provisional is not null, "Hold can participate in booking transaction");
            await transaction.RollbackAsync();
            db.ChangeTracker.Clear();
            Check(!await db.Set<BookingHold>().AnyAsync(x => x.Id == provisional!.Id), "Rolling back booking transaction also rolls back hold");
        }
        async Task<BookingHold?> Hold(DateTimeOffset start, DateTimeOffset end)
        {
            await using var db = new SangRentalDbContext(options);
            return await new BookingInventoryService(db, TimeProvider.System).HoldAsync(modelId, start, end, CancellationToken.None);
        }
        var attempts = await Task.WhenAll(Hold(pickup, pickup.AddHours(2)), Hold(pickup, pickup.AddHours(2)));
        Check(attempts.Count(x => x is not null) == 1, "Concurrent holds for last vehicle yield one reservation");
        var winner = attempts.Single(x => x is not null)!;
        Check(winner.ExpiresAtUtc - winner.CreatedAtUtc == TimeSpan.FromMinutes(15), "Hold lasts 15 minutes");
        Check(await Hold(pickup.AddHours(3).AddMinutes(29), pickup.AddHours(4)) is null, "Buffers prevent overlap");
        Check(await Hold(pickup.AddHours(3).AddMinutes(30), pickup.AddHours(4)) is not null, "Adjacent buffered windows are available");
        await using (var db = new SangRentalDbContext(options))
        {
            var service = new CatalogFleetCommandService(db, new BookingTestActor(), TimeProvider.System);
            await ExpectAsync<CatalogFleetRuleException>(() => service.ScheduleMaintenanceAsync(vehicleId,
                pickup.UtcDateTime, pickup.AddHours(1).UtcDateTime, "booking test", CancellationToken.None));
        }
        await using (var db = new SangRentalDbContext(options))
        {
            var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == winner.Id);
            hold.ExpiresAtUtc = DateTime.UtcNow.AddSeconds(-1);
            hold.CreatedAtUtc = hold.ExpiresAtUtc.AddMinutes(-15);
            await db.SaveChangesAsync();
        }
        Check(await Hold(pickup, pickup.AddHours(2)) is not null, "Expired hold releases inventory");
        var raceStart = pickup.AddDays(2);
        async Task<bool> Schedule()
        {
            await using var db = new SangRentalDbContext(options);
            try
            {
                await new CatalogFleetCommandService(db, new BookingTestActor(), TimeProvider.System)
                    .ScheduleMaintenanceAsync(vehicleId, raceStart.UtcDateTime, raceStart.AddHours(2).UtcDateTime, "booking test race");
                return true;
            }
            catch (CatalogFleetRuleException e) when (e.Message.Contains("maintenance.booking_overlap")) { return false; }
        }
        var holdRace = Hold(raceStart, raceStart.AddHours(2));
        var maintenanceRace = Schedule();
        await Task.WhenAll(holdRace, maintenanceRace);
        Check((await holdRace is not null) != await maintenanceRace, "Concurrent maintenance and hold cannot both reserve a vehicle");
        Console.WriteLine("PASS booking inventory SQL checks.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            await using var transaction = await db.Database.BeginTransactionAsync();
            var model = await db.Set<VehicleModel>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == modelId);
            var vehicle = await db.Set<PhysicalVehicle>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == vehicleId);
            if (model is null || vehicle is null || model.CreatedByReference != "booking-test"
                || vehicle.CreatedByReference != "booking-test" || vehicle.VehicleModelId != modelId
                || !model.Code.StartsWith("booking-test-", StringComparison.Ordinal)
                || !vehicle.AssetCode.StartsWith("booking-test-", StringComparison.Ordinal))
                throw new InvalidOperationException("Synthetic fixture ownership verification failed; cleanup stopped.");
            var episodeIds = await db.Set<MaintenanceEpisode>().Where(x => x.PhysicalVehicleId == vehicleId
                && x.CreatedByReference == "booking-test").Select(x => x.Id).ToListAsync();
            await db.Set<CatalogFleetAuditEvent>().Where(x => x.ActorReference == "booking-test"
                && (x.EntityId == modelId || x.EntityId == vehicleId || episodeIds.Contains(x.EntityId))).ExecuteDeleteAsync();
            await db.Set<BookingHold>().Where(x => x.VehicleModelId == modelId && x.PhysicalVehicleId == vehicleId).ExecuteDeleteAsync();
            await db.Set<MaintenanceEpisode>().Where(x => x.PhysicalVehicleId == vehicleId && x.CreatedByReference == "booking-test").ExecuteDeleteAsync();
            await db.Set<PhysicalVehicle>().Where(x => x.Id == vehicleId && x.VehicleModelId == modelId && x.CreatedByReference == "booking-test").ExecuteDeleteAsync();
            await db.Set<VehicleModel>().Where(x => x.Id == modelId && x.CreatedByReference == "booking-test").ExecuteDeleteAsync();
            await transaction.CommitAsync();
            if (await db.Set<VehicleModel>().AnyAsync(x => x.Id == modelId)
                || await db.Set<PhysicalVehicle>().AnyAsync(x => x.Id == vehicleId)
                || await db.Set<BookingHold>().AnyAsync(x => x.VehicleModelId == modelId || x.PhysicalVehicleId == vehicleId)
                || await db.Set<MaintenanceEpisode>().AnyAsync(x => x.PhysicalVehicleId == vehicleId)
                || await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.ActorReference == "booking-test"
                    && (x.EntityId == modelId || x.EntityId == vehicleId || episodeIds.Contains(x.EntityId))))
                throw new InvalidOperationException("Synthetic fixture cleanup verification failed.");
            Console.WriteLine("PASS synthetic booking fixture cleanup verified.");
        }
    }

    private sealed class BookingTestActor : ICatalogFleetActorSource
    {
        public CatalogFleetActor GetRequiredActor() => new("booking-test", true, true, true, true);
    }
}
