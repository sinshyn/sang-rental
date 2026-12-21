using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Authentication;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyBookingCreationAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected host");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        var suffix = Guid.NewGuid().ToString("N")[..12]; var modelId = Guid.CreateVersion7(); var vehicleId = Guid.CreateVersion7();
        var code = "create-test-" + suffix; var requestId = Guid.NewGuid(); var secondId = Guid.NewGuid(); var httpId = Guid.NewGuid();
        var voucherId = Guid.NewGuid(); var voucherCode = "BOOK" + suffix.ToUpperInvariant();
        var voucherBookingIds = new[] { Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid() };
        await using (var db = new SangRentalDbContext(options))
        {
            if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Pending migrations");
            if (!await db.Set<SystemSettings>().AnyAsync(x => x.Id == 1)) throw new InvalidOperationException("System settings unavailable");
            var category = await (from c in db.Set<VehicleCategory>() join t in db.Set<VehicleCategoryTranslation>() on c.Id equals t.VehicleCategoryId
                where c.Status == "Active" && t.Locale == "vi" select c).FirstAsync();
            var brand = await db.Set<VehicleBrand>().FirstAsync(x => x.LifecycleStatus == "Active");
            var now = DateTime.UtcNow;
            db.Add(new VehicleModel { Id = modelId, VehicleCategoryId = category.Id, VehicleBrandId = brand.Id, Code = code,
                CommercialName = "Booking test " + suffix, Status = "Active", CreatedAtUtc = now, CreatedByReference = "booking-create-test" });
            db.Add(new PhysicalVehicle { Id = vehicleId, VehicleModelId = modelId, AssetCode = code,
                RecordLifecycle = "Active", OperationalStatus = "Ready", CreatedAtUtc = now, CreatedByReference = "booking-create-test" });
            db.Add(new VehicleModelTranslation { VehicleModelId = modelId, Locale = "vi", DisplayName = "Booking test", Slug = code,
                TranslationStatus = "Reviewed", SourceRevision = 1 });
            db.Add(new VehicleModelImage { VehicleModelId = modelId, StorageKey = "catalog/test/" + suffix + ".jpg", ContentHash = new byte[32],
                MediaType = "image/jpeg", Width = 1, Height = 1, IsVisible = true, IsPrimary = true,
                CreatedAtUtc = now, CreatedByReference = "booking-create-test" });
            db.Add(new ModelDailyPrice { VehicleModelId = modelId, DailyRate = 300000, EffectiveFromUtc = now.AddDays(-1), CreatedByReference = "booking-create-test" });
            db.Add(new Voucher { Id = voucherId, Code = voucherCode, GroupName = "Booking test", EligibilityKind = "Duration",
                DiscountPercent = 10, MinimumChargeableDays = 0, UsageLimit = 1, VehicleModelId = modelId,
                IsEnabled = true, IsVisible = true, CreatedAtUtc = now, CreatedByReference = "booking-create-test" });
            await db.SaveChangesAsync();
        }
        try
        {
            var start = DateTimeOffset.UtcNow.AddDays(7);
            var request = new BookingCreationRequest(requestId, code, "Test Customer", "0900000000", "booking@example.test", "Test pickup", "Test return",
                start, start.AddHours(2), BookingPaymentChoice.Advance, []);
            async Task<Booking?> Create(BookingCreationRequest input)
            {
                await using var db = new SangRentalDbContext(options);
                var catalog = new PublicCatalogQueryService(db);
                return await new BookingCreationService(db, new PublicPricingQueryService(db, catalog),
                    new BookingInventoryService(db, TimeProvider.System), new SyntheticDeliveryQuoteProvider(db), TimeProvider.System)
                    .CreateAsync(input, CancellationToken.None);
            }
            var results = await Task.WhenAll(Create(request), Create(request));
            Check(results.All(x => x?.Id == requestId), "Concurrent repeat returns same booking");
            Check(results[0]!.DeliveryFee == 20000 && results[0]!.DueNow == 100000
                && results[0]!.DueAtPickup == results[0]!.TotalAmount - 100000, "Booking stores server price and payment plan");
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { Phone = "0900000001" }));
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { Email = "other@example.test" }));
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => Create(request with { Email = "invalid" }));
            Check(results[0]!.Email == "booking@example.test", "Booking stores customer email");
            Check(await Create(request with { RequestId = secondId }) is null, "A separate booking cannot hold the last vehicle twice");
            await using var verify = new SangRentalDbContext(options);
            Check(await verify.Set<Booking>().CountAsync(x => x.Id == requestId) == 1, "One booking is persisted");
            Check(await verify.Set<BookingHold>().CountAsync(x => x.VehicleModelId == modelId) == 1, "One hold is persisted");
            var laterClock = new BookingTestClock(start.AddMinutes(1));
            var lateRetry = await new BookingCreationService(verify, new PublicPricingQueryService(verify, new PublicCatalogQueryService(verify)),
                new BookingInventoryService(verify, laterClock), new SyntheticDeliveryQuoteProvider(verify), laterClock)
                .CreateAsync(request, CancellationToken.None);
            Check(lateRetry?.Id == requestId, "Retry returns the existing booking after pickup time");
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() =>
                new BookingCreationService(verify, new PublicPricingQueryService(verify, new PublicCatalogQueryService(verify)),
                    new BookingInventoryService(verify, laterClock), new SyntheticDeliveryQuoteProvider(verify), laterClock)
                    .CreateAsync(request with { RequestId = Guid.NewGuid() }, CancellationToken.None));
            await using var factory = CreateFactory(connection.ConnectionString).WithWebHostBuilder(builder =>
            {
                builder.ConfigureAppConfiguration((_, configuration) => configuration.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["Booking:Enabled"] = "true", ["SePay:WebhookEnabled"] = "true", ["SePay:WebhookApiKey"] = "synthetic-test-secret",
                    ["SePay:AccountNumber"] = "TESTACCOUNT", ["SePay:BankCode"] = "TPBank"
                }));
                builder.ConfigureServices(services =>
                {
                    services.RemoveAll<IBookingDeliveryQuoteProvider>();
                    services.AddScoped<IBookingDeliveryQuoteProvider, SyntheticDeliveryQuoteProvider>();
                });
            });
            using var client = Client(factory);
            var httpStart = start.AddDays(2);
            var payload = new { requestId = httpId, modelCode = code, customerName = "Test Customer", phone = "0900000000", email = "booking@example.test",
                pickupLocation = "Test pickup", returnLocation = "Test return", pickup = httpStart, @return = httpStart.AddHours(2),
                paymentChoice = "Advance", voucherCodes = Array.Empty<string>() };
            using var createdResponse = await client.PostAsJsonAsync("/api/bookings", payload);
            Check(createdResponse.StatusCode == HttpStatusCode.OK, "Booking HTTP creates hold");
            var created = await createdResponse.Content.ReadFromJsonAsync<JsonElement>();
            Check(created.GetProperty("status").GetString() == "Held" && created.GetProperty("qrUrl").ValueKind == JsonValueKind.String,
                "HTTP booking returns pending status and payment QR");
            await using var adminFactory = factory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                services.AddAuthentication(options => { options.DefaultAuthenticateScheme = "BookingListAdmin"; options.DefaultChallengeScheme = "BookingListAdmin"; })
                    .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("BookingListAdmin", _ => { })));
            using var admin = Client(adminFactory);
            var list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/bookings?page=1&pageSize=100");
            var listed = list.GetProperty("items").EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == httpId);
            Check(listed.GetProperty("email").GetString() == "booking@example.test", "Admin booking list returns saved email");
            var paymentId = Random.Shared.NextInt64(1_000_000_000_000, long.MaxValue - 10);
            var payment = new { id = paymentId, accountNumber = "TESTACCOUNT", code = created.GetProperty("paymentReference").GetString(), transferType = "in", transferAmount = 100000 };
            using var denied = await client.PostAsJsonAsync("/api/payments/webhooks/sepay", payment);
            Check(denied.StatusCode == HttpStatusCode.Unauthorized, "Anonymous HTTP payment cannot confirm");
            client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "Apikey synthetic-test-secret");
            using var paid = await client.PostAsJsonAsync("/api/payments/webhooks/sepay", payment);
            using var duplicate = await client.PostAsJsonAsync("/api/payments/webhooks/sepay", payment);
            Check(paid.StatusCode == HttpStatusCode.Created && duplicate.StatusCode == HttpStatusCode.Created, "HTTP webhook accepts verified and duplicate event");
            using var refreshedResponse = await client.PostAsJsonAsync("/api/bookings", payload);
            var refreshed = await refreshedResponse.Content.ReadFromJsonAsync<JsonElement>();
            Check(refreshedResponse.StatusCode == HttpStatusCode.OK && refreshed.GetProperty("status").GetString() == "Confirmed"
                && refreshed.GetProperty("qrUrl").ValueKind == JsonValueKind.Null, "HTTP refresh returns confirmation without a new QR");
            async Task<Booking?> TryVoucher(int index)
            {
                var pickup = start.AddDays(4 + index * 2);
                try { return await Create(request with { RequestId = voucherBookingIds[index], Pickup = pickup, Return = pickup.AddHours(2), VoucherCodes = [voucherCode] }); }
                catch (CatalogFleetRuleException e) when (e.Code == "pricing.voucher_not_eligible") { return null; }
            }
            var competing = await Task.WhenAll(TryVoucher(0), TryVoucher(1));
            var winner = competing.Single(x => x is not null)!;
            Check(competing.Count(x => x is not null) == 1 && winner.DiscountAmount == 30000, "Concurrent bookings reserve the final voucher once");
            await using (var expiryDb = new SangRentalDbContext(options))
            {
                var expiredHold = await expiryDb.Set<BookingHold>().SingleAsync(x => x.Id == winner.HoldId);
                expiredHold.ExpiresAtUtc = DateTime.UtcNow.AddSeconds(-1);
                expiredHold.CreatedAtUtc = expiredHold.ExpiresAtUtc.AddMinutes(-15);
                await expiryDb.SaveChangesAsync();
            }
            var replacement = await TryVoucher(2);
            Check(replacement is not null, "Expired hold releases the voucher reservation");
            await using (var paymentDb = new SangRentalDbContext(options))
                await new SePayPaymentService(paymentDb, TimeProvider.System).ProcessAsync(
                    new SePayIncomingTransaction(paymentId + 1, "TESTACCOUNT", replacement!.PaymentReference, "in", replacement.DueNow), "TESTACCOUNT", CancellationToken.None);
            await using (var paymentDb = new SangRentalDbContext(options))
                Check(await new SePayPaymentService(paymentDb, TimeProvider.System).ProcessAsync(
                    new SePayIncomingTransaction(paymentId + 1, "TESTACCOUNT", replacement!.PaymentReference, "in", replacement.DueNow), "TESTACCOUNT", CancellationToken.None)
                    == SePayProcessingResult.Duplicate, "Duplicate webhook does not consume the voucher twice");
            await using (var checkDb = new SangRentalDbContext(options))
                Check(await checkDb.Set<VoucherUsage>().CountAsync(x => x.VoucherId == voucherId && x.BookingId == replacement!.Id) == 1,
                    "Verified payment records voucher usage");
            var loser = competing[0] is null ? 0 : 1;
            Check(await TryVoucher(loser) is null, "Confirmed voucher usage prevents another reservation");
            Console.WriteLine("PASS booking creation SQL checks.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            await using var transaction = await db.Database.BeginTransactionAsync();
            var model = await db.Set<VehicleModel>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == modelId);
            var vehicle = await db.Set<PhysicalVehicle>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == vehicleId);
            if (model is null || vehicle is null || model.Code != code || vehicle.AssetCode != code
                || model.CreatedByReference != "booking-create-test" || vehicle.CreatedByReference != "booking-create-test" || vehicle.VehicleModelId != modelId)
                throw new InvalidOperationException("Synthetic fixture ownership verification failed");
            await db.Set<SePayTransaction>().Where(x => x.BookingId == httpId || x.BookingId != null && voucherBookingIds.Contains(x.BookingId.Value)).ExecuteDeleteAsync();
            await db.Set<VoucherUsage>().Where(x => x.VoucherId == voucherId).ExecuteDeleteAsync();
            await db.Set<Booking>().Where(x => x.Id == requestId || x.Id == secondId || x.Id == httpId || voucherBookingIds.Contains(x.Id)).ExecuteDeleteAsync();
            await db.Set<BookingHold>().Where(x => x.VehicleModelId == modelId && x.PhysicalVehicleId == vehicleId).ExecuteDeleteAsync();
            await db.Set<PhysicalVehicle>().Where(x => x.Id == vehicleId && x.CreatedByReference == "booking-create-test").ExecuteDeleteAsync();
            await db.Set<VehicleModelTranslation>().Where(x => x.VehicleModelId == modelId).ExecuteDeleteAsync();
            await db.Set<VehicleModelImage>().Where(x => x.VehicleModelId == modelId && x.CreatedByReference == "booking-create-test").ExecuteDeleteAsync();
            await db.Set<ModelDailyPrice>().Where(x => x.VehicleModelId == modelId && x.CreatedByReference == "booking-create-test").ExecuteDeleteAsync();
            await db.Set<Voucher>().Where(x => x.Id == voucherId && x.CreatedByReference == "booking-create-test").ExecuteDeleteAsync();
            await db.Set<VehicleModel>().Where(x => x.Id == modelId && x.CreatedByReference == "booking-create-test").ExecuteDeleteAsync();
            await transaction.CommitAsync();
            if (await db.Set<SePayTransaction>().AnyAsync(x => x.BookingId == httpId)
                || await db.Set<Booking>().AnyAsync(x => x.Id == requestId || x.Id == secondId || x.Id == httpId)
                || await db.Set<BookingHold>().AnyAsync(x => x.VehicleModelId == modelId)
                || await db.Set<PhysicalVehicle>().AnyAsync(x => x.Id == vehicleId) || await db.Set<VehicleModel>().AnyAsync(x => x.Id == modelId)
                || await db.Set<VehicleModelImage>().AnyAsync(x => x.VehicleModelId == modelId) || await db.Set<ModelDailyPrice>().AnyAsync(x => x.VehicleModelId == modelId)
                || await db.Set<Voucher>().AnyAsync(x => x.Id == voucherId) || await db.Set<VoucherUsage>().AnyAsync(x => x.VoucherId == voucherId)
                || await db.Set<VehicleModelTranslation>().AnyAsync(x => x.VehicleModelId == modelId)) throw new InvalidOperationException("Synthetic cleanup verification failed");
            Console.WriteLine("PASS synthetic booking creation fixture cleanup verified.");
        }
    }

    private sealed class SyntheticDeliveryQuoteProvider(SangRentalDbContext db) : IBookingDeliveryQuoteProvider
    {
        public async Task<BookingDeliveryQuote?> QuoteAsync(string pickupLocation, string returnLocation, CancellationToken ct)
        {
            var version = await db.Set<SystemSettings>().Where(x => x.Id == 1).Select(x => x.RowVersion).SingleAsync(ct);
            return new BookingDeliveryQuote(20000, "{\"test\":true}", version, null, false);
        }
    }

    private sealed class BookingTestClock(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;
    }
}
