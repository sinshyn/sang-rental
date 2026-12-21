using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifySePayPaymentsAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected host");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        var suffix = Guid.NewGuid().ToString("N")[..12];
        var modelId = Guid.CreateVersion7(); var vehicleId = Guid.CreateVersion7();
        var bookingIds = new List<Guid>();
        await using (var db = new SangRentalDbContext(options))
        {
            if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Pending migrations");
            var category = await db.Set<VehicleCategory>().AsNoTracking().FirstAsync(x => x.Status == "Active");
            var brand = await db.Set<VehicleBrand>().AsNoTracking().FirstAsync(x => x.LifecycleStatus == "Active");
            var now = DateTime.UtcNow;
            db.Add(new VehicleModel { Id = modelId, VehicleCategoryId = category.Id, VehicleBrandId = brand.Id,
                Code = "payment-test-" + suffix, CommercialName = "Payment test " + suffix, Status = "Active", CreatedAtUtc = now, CreatedByReference = "payment-test" });
            db.Add(new PhysicalVehicle { Id = vehicleId, VehicleModelId = modelId, AssetCode = "payment-test-" + suffix,
                RecordLifecycle = "Active", OperationalStatus = "Ready", CreatedAtUtc = now, CreatedByReference = "payment-test" });
            await db.SaveChangesAsync();
        }
        try
        {
            async Task<Booking> CreateBooking(int day)
            {
                await using var db = new SangRentalDbContext(options);
                var start = DateTimeOffset.UtcNow.AddDays(day);
                var hold = await new BookingInventoryService(db, TimeProvider.System).HoldAsync(modelId, start, start.AddHours(2), CancellationToken.None)
                    ?? throw new InvalidOperationException("Synthetic hold unavailable");
                var booking = new Booking { HoldId = hold.Id, PaymentReference = "SR" + Guid.NewGuid().ToString("N")[..20].ToUpperInvariant(),
                    RequestFingerprint = new byte[32], CustomerName = "Test", Phone = "0900000000", PickupLocation = "Test store", ReturnLocation = "Test store",
                    DailyRate = 200000, ChargeableDays = 1, RentalAmount = 200000, DiscountAmount = 0, DeliveryFee = 0,
                    TotalAmount = 200000, DueNow = 100000, DueAtPickup = 100000, PaymentChoice = "Advance", CreatedAtUtc = DateTime.UtcNow };
                db.Add(booking); await db.SaveChangesAsync(); bookingIds.Add(booking.Id); return booking;
            }
            async Task<SePayProcessingResult> Process(long id, Booking booking, decimal amount = 100000, string account = "TESTACCOUNT")
            {
                await using var db = new SangRentalDbContext(options);
                return await new SePayPaymentService(db, TimeProvider.System).ProcessAsync(
                    new SePayIncomingTransaction(id, account, booking.PaymentReference, "in", amount), "TESTACCOUNT", CancellationToken.None);
            }
            async Task<(string Hold, string Payment)> State(Booking booking, long id)
            {
                await using var db = new SangRentalDbContext(options);
                return ((await db.Set<BookingHold>().SingleAsync(x => x.Id == booking.HoldId)).Status,
                    (await db.Set<SePayTransaction>().SingleAsync(x => x.Id == id)).Disposition);
            }
            var eventId = Random.Shared.NextInt64(1_000_000_000_000, long.MaxValue - 20);
            var normal = await CreateBooking(7);
            var duplicates = await Task.WhenAll(Process(eventId, normal), Process(eventId, normal));
            Check(duplicates.Count(x => x == SePayProcessingResult.Processed) == 1 && duplicates.Count(x => x == SePayProcessingResult.Duplicate) == 1,
                "Concurrent duplicate webhook is processed once");
            Check(await State(normal, eventId) == ("Confirmed", "Confirmed"), "Verified payment confirms an allocated hold");
            await Process(eventId + 1, normal);
            Check((await State(normal, eventId + 1)).Payment == "Reconcile", "Second transaction requires reconciliation");
            var wrongAmount = await CreateBooking(9); await Process(eventId + 2, wrongAmount, 99999);
            Check(await State(wrongAmount, eventId + 2) == ("Held", "Reconcile"), "Incorrect amount does not confirm");
            var wrongAccount = await CreateBooking(11); await Process(eventId + 3, wrongAccount, account: "OTHER");
            Check(await State(wrongAccount, eventId + 3) == ("Held", "Reconcile"), "Incorrect account does not confirm");
            var expired = await CreateBooking(13);
            await using (var db = new SangRentalDbContext(options))
            {
                var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == expired.HoldId);
                hold.ExpiresAtUtc = DateTime.UtcNow.AddSeconds(-1); hold.CreatedAtUtc = hold.ExpiresAtUtc.AddMinutes(-15);
                await db.SaveChangesAsync();
            }
            await Process(eventId + 4, expired);
            Check(await State(expired, eventId + 4) == ("Held", "Reconcile"), "Expired hold does not confirm");
            var unavailable = await CreateBooking(15);
            await using (var db = new SangRentalDbContext(options))
            {
                var vehicle = await db.Set<PhysicalVehicle>().SingleAsync(x => x.Id == vehicleId);
                vehicle.OperationalStatus = "Suspended"; await db.SaveChangesAsync();
            }
            await Process(eventId + 5, unavailable);
            Check(await State(unavailable, eventId + 5) == ("Held", "Reconcile"), "Unavailable vehicle does not confirm");
            Console.WriteLine("PASS SePay payment SQL checks.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            await using var transaction = await db.Database.BeginTransactionAsync();
            var model = await db.Set<VehicleModel>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == modelId);
            var vehicle = await db.Set<PhysicalVehicle>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == vehicleId);
            if (model is null || vehicle is null || model.CreatedByReference != "payment-test" || vehicle.CreatedByReference != "payment-test"
                || vehicle.VehicleModelId != modelId || model.Code != "payment-test-" + suffix || vehicle.AssetCode != "payment-test-" + suffix)
                throw new InvalidOperationException("Synthetic fixture ownership verification failed");
            await db.Set<SePayTransaction>().Where(x => x.BookingId != null && bookingIds.Contains(x.BookingId.Value)).ExecuteDeleteAsync();
            await db.Set<Booking>().Where(x => bookingIds.Contains(x.Id)).ExecuteDeleteAsync();
            await db.Set<BookingHold>().Where(x => x.VehicleModelId == modelId && x.PhysicalVehicleId == vehicleId).ExecuteDeleteAsync();
            await db.Set<PhysicalVehicle>().Where(x => x.Id == vehicleId && x.CreatedByReference == "payment-test").ExecuteDeleteAsync();
            await db.Set<VehicleModel>().Where(x => x.Id == modelId && x.CreatedByReference == "payment-test").ExecuteDeleteAsync();
            await transaction.CommitAsync();
            if (await db.Set<SePayTransaction>().AnyAsync(x => x.BookingId != null && bookingIds.Contains(x.BookingId.Value))
                || await db.Set<Booking>().AnyAsync(x => bookingIds.Contains(x.Id)) || await db.Set<BookingHold>().AnyAsync(x => x.VehicleModelId == modelId)
                || await db.Set<PhysicalVehicle>().AnyAsync(x => x.Id == vehicleId) || await db.Set<VehicleModel>().AnyAsync(x => x.Id == modelId))
                throw new InvalidOperationException("Synthetic fixture cleanup verification failed");
            Console.WriteLine("PASS synthetic payment fixture cleanup verified.");
        }
    }
}
