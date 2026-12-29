using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Notifications;
using SangRental.Infrastructure.Security;
using SangRental.Domain.Notifications;
using Microsoft.AspNetCore.DataProtection;
using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifySePayPaymentsAsync(bool withNotifications = false)
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected host");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        await using var workerGuard = new SqlConnection(connection.ConnectionString);
        if (withNotifications)
        {
            await workerGuard.OpenAsync();
            await using var guardCommand = workerGuard.CreateCommand();
            guardCommand.CommandText = "DECLARE @result int; EXEC @result = sp_getapplock @Resource = 'SangRental:Notifications:Outbox', @LockOwner = 'Session', @LockMode = 'Exclusive', @LockTimeout = 10000; SELECT @result";
            if (Convert.ToInt32(await guardCommand.ExecuteScalarAsync()) < 0) throw new InvalidOperationException("Unable to block outbox worker during synthetic tests");
        }
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        var suffix = Guid.NewGuid().ToString("N")[..12];
        var modelId = Guid.CreateVersion7(); var vehicleId = Guid.CreateVersion7();
        var bookingIds = new List<Guid>();
        var notificationIds = new ConcurrentBag<Guid>();
        var notificationConfig = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> {
            ["Notifications:BookingEmailsEnabled"] = "true", ["Brevo:SenderEmail"] = "admin@example.test" }).Build();
        var protection = new EphemeralDataProtectionProvider();
        using var http = new HttpClient();
        var environment = new BrevoTestEnvironment();
        var secrets = new DevelopmentBrevoSecretStore(environment, Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"), "secrets.json"));
        var sender = new BrevoEmailSender(http, notificationConfig, environment, secrets);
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
            async Task<Booking> CreateBooking(int day, bool payFull = false)
            {
                await using var db = new SangRentalDbContext(options);
                var start = DateTimeOffset.UtcNow.AddDays(day);
                var hold = await new BookingInventoryService(db, TimeProvider.System).HoldAsync(modelId, start, start.AddHours(2), CancellationToken.None)
                    ?? throw new InvalidOperationException("Synthetic hold unavailable");
                var booking = new Booking { HoldId = hold.Id, PaymentReference = "SR" + Guid.NewGuid().ToString("N")[..20].ToUpperInvariant(),
                    RequestFingerprint = new byte[32], CustomerName = "Test", Phone = "0900000000", Email = "customer@example.test", PickupLocation = "Test store", ReturnLocation = "Test store",
                    DailyRate = 200000, ChargeableDays = 1, RentalAmount = 200000, DiscountAmount = 0, DeliveryFee = 0,
                    TotalAmount = 200000, DueNow = payFull ? 200000 : 100000, DueAtPickup = payFull ? 0 : 100000, PaymentChoice = payFull ? "Full" : "Advance", CreatedAtUtc = DateTime.UtcNow };
                db.Add(booking); await db.SaveChangesAsync(); bookingIds.Add(booking.Id); return booking;
            }
            async Task<SePayProcessingResult> Process(long id, Booking booking, decimal amount = 100000, string account = "TESTACCOUNT")
            {
                await using var db = new SangRentalDbContext(options);
                var notifications = withNotifications ? new BookingConfirmationNotifications(new NotificationOutboxService(db, protection, sender, TimeProvider.System), notificationConfig, environment, secrets) : null;
                var result = await new SePayPaymentService(db, TimeProvider.System, notifications).ProcessAsync(
                    new SePayIncomingTransaction(id, account, booking.PaymentReference, "in", amount), "TESTACCOUNT", CancellationToken.None);
                foreach (var entry in db.ChangeTracker.Entries<NotificationOutbox>()) notificationIds.Add(entry.Entity.Id);
                return result;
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
            if (withNotifications)
            {
                var manual = await CreateBooking(17);
                var manualFull = await CreateBooking(19, payFull: true);
                await using var app = CreateFactory(connection.ConnectionString).WithWebHostBuilder(builder =>
                {
                    builder.ConfigureAppConfiguration((_, cfg) => cfg.AddInMemoryCollection(new Dictionary<string, string?> {
                        ["ManualPayments:Enabled"] = "true", ["Handover:Enabled"] = "true", ["Notifications:BookingEmailsEnabled"] = "true",
                        ["Notifications:OutboxEnabled"] = "false", ["Brevo:SenderEmail"] = "admin@example.test" }));
                    builder.ConfigureServices(services =>
                    {
                        services.RemoveAll<DevelopmentBrevoSecretStore>(); services.AddSingleton(secrets);
                        services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "ManualAdmin"; o.DefaultChallengeScheme = "ManualAdmin"; })
                            .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("ManualAdmin", _ => { });
                    });
                });
                Guid[] baseline;
                await using (var before = new SangRentalDbContext(options)) baseline = await before.Set<NotificationOutbox>().Select(x => x.Id).ToArrayAsync();
                try
                {
                    using var admin = Client(app);
                    await using var staffApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                        services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "ManualStaff"; o.DefaultChallengeScheme = "ManualStaff"; })
                            .AddScheme<AuthenticationSchemeOptions, BookingStaffTestHandler>("ManualStaff", _ => { })));
                    using var staff = Client(staffApp);
                    using var staffAttempt = await staff.PostAsync($"/api/admin/bookings/{manual.Id}/confirm-payment", new ByteArrayContent([]));
                    Check(staffAttempt.StatusCode == HttpStatusCode.Forbidden, "Staff without order permission cannot confirm manual payment");
                    await using var grantedStaffApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                        services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "ManualGrantedStaff"; o.DefaultChallengeScheme = "ManualGrantedStaff"; })
                            .AddScheme<AuthenticationSchemeOptions, PageGuardHandler>("ManualGrantedStaff", _ => { })));
                    using var grantedStaff = Client(grantedStaffApp);
                    grantedStaff.DefaultRequestHeaders.Add("X-Test-Role", "Staff");
                    grantedStaff.DefaultRequestHeaders.Add("X-Test-Permission", AdminIdentityServices.ManageOrders);
                    using (var granted = await SendAsync(grantedStaff, HttpMethod.Post, $"/api/admin/bookings/{manual.Id}/confirm-payment", null))
                        Check(granted.StatusCode == HttpStatusCode.NoContent, "Granted staff can confirm the amount due now");
                    using var noCsrf = await admin.PostAsync($"/api/admin/bookings/{manual.Id}/confirm-payment", new ByteArrayContent([]));
                    Check(noCsrf.StatusCode == HttpStatusCode.BadRequest, "Manual payment requires CSRF");
                    using var csrf = await admin.GetAsync("/auth/csrf");
                    var token = (await csrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
                    var cookie = csrf.Headers.GetValues("Set-Cookie").Single(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
                    async Task<HttpStatusCode> SubmitManual()
                    {
                        using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/admin/bookings/{manual.Id}/confirm-payment");
                        request.Headers.Add("Cookie", cookie); request.Headers.Add("X-CSRF-TOKEN", token);
                        using var response = await admin.SendAsync(request); return response.StatusCode;
                    }
                    var outcomes = await Task.WhenAll(SubmitManual(), SubmitManual());
                    Check(outcomes.All(x => x == HttpStatusCode.NoContent), "Concurrent manual confirmations are idempotent");
                    var qrList = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/bookings?search={suffix}&paymentType=Qr");
                    var manualList = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/bookings?search={suffix}&paymentType=Admin");
                    Check(qrList.GetProperty("paymentFilterSupported").GetBoolean() && qrList.GetProperty("total").GetInt32() == 1
                        && qrList.GetProperty("items")[0].GetProperty("id").GetGuid() == normal.Id, "QR filter selects only verified QR payment");
                    Check(manualList.GetProperty("total").GetInt32() == 1 && manualList.GetProperty("items")[0].GetProperty("id").GetGuid() == manual.Id,
                        "Admin filter selects only manually confirmed payment");
                    Check(manualList.GetProperty("items")[0].GetProperty("manualDueNowRecorded").GetBoolean(), "Manual advance is distinguished from historical confirmations");
                    using var invalidFilter = await admin.GetAsync("/api/admin/bookings?paymentType=invalid");
                    Check(invalidFilter.StatusCode == HttpStatusCode.BadRequest, "Unknown payment filter is rejected");
                    await using var verify = new SangRentalDbContext(options);
                    Check(await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityId == manual.Id && x.ActionCode == "ManualPaymentConfirmed") == 1, "Manual confirmation has one audit");
                    var manualAudit = await verify.Set<CatalogFleetAuditEvent>().SingleAsync(x => x.EntityId == manual.Id && x.ActionCode == "ManualPaymentConfirmed");
                    Check(decimal.Parse(manualAudit.Reason!, System.Globalization.CultureInfo.InvariantCulture) == manual.DueNow, "Manual confirmation records the amount due now");
                    Check(await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityId == manual.Id && x.ActionCode == "ManualPaymentDueNowConfirmed") == 1, "Manual amount marker is idempotent");
                    async Task<HttpStatusCode> ConfirmBalance()
                    {
                        using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/admin/bookings/{manual.Id}/confirm-handover-balance");
                        request.Headers.Add("Cookie", cookie); request.Headers.Add("X-CSRF-TOKEN", token);
                        using var response = await admin.SendAsync(request); return response.StatusCode;
                    }
                    var balanceOutcomes = await Task.WhenAll(ConfirmBalance(), ConfirmBalance());
                    Check(balanceOutcomes.All(x => x == HttpStatusCode.NoContent), "Concurrent balance confirmations are idempotent");
                    var balanceAudit = await verify.Set<CatalogFleetAuditEvent>().AsNoTracking().SingleAsync(x => x.EntityId == manual.Id && x.ActionCode == "HandoverBalanceConfirmed");
                    Check(decimal.Parse(balanceAudit.Reason!, System.Globalization.CultureInfo.InvariantCulture) == manual.DueAtPickup, "Balance confirmation records the outstanding amount once");
                    var newItems = await verify.Set<NotificationOutbox>().Where(x => !baseline.Contains(x.Id)).ToListAsync();
                    using var scope = app.Services.CreateScope();
                    var outbox = scope.ServiceProvider.GetRequiredService<NotificationOutboxService>();
                    var recipients = newItems.Select(x => outbox.GetRecipientForReconciliation(x.EncryptedPayload)).Order().ToArray();
                    foreach (var item in newItems) notificationIds.Add(item.Id);
                    Check(recipients.SequenceEqual(new[] { "admin@example.test", "customer@example.test" }), "Manual confirmation queues exactly two emails");
                    var emailProtector = scope.ServiceProvider.GetRequiredService<IDataProtectionProvider>().CreateProtector("SangRental.NotificationOutbox.v1");
                    var confirmationEmails = newItems.Select(x => JsonSerializer.Deserialize<BrevoEmail>(emailProtector.Unprotect(x.EncryptedPayload))!).ToArray();
                    var expectedAdvance = manual.DueNow.ToString("N2", System.Globalization.CultureInfo.GetCultureInfo("vi-VN"));
                    Check(confirmationEmails.All(x => x.TextContent.Contains(expectedAdvance)), "Manual confirmation emails report the actual advance");
                    using (var fullResponse = await SendAsync(admin, HttpMethod.Post, $"/api/admin/bookings/{manualFull.Id}/confirm-payment", null))
                        Check(fullResponse.StatusCode == HttpStatusCode.NoContent, "Manual full payment confirms successfully");
                    var fullAudit = await verify.Set<CatalogFleetAuditEvent>().AsNoTracking().SingleAsync(x => x.EntityId == manualFull.Id && x.ActionCode == "ManualPaymentConfirmed");
                    Check(decimal.Parse(fullAudit.Reason!, System.Globalization.CultureInfo.InvariantCulture) == manualFull.TotalAmount, "Full manual payment records the total amount");
                    var allManualItems = await verify.Set<NotificationOutbox>().Where(x => !baseline.Contains(x.Id)).ToListAsync();
                    foreach (var item in allManualItems) notificationIds.Add(item.Id);
                    var fullEmails = allManualItems.Select(x => JsonSerializer.Deserialize<BrevoEmail>(emailProtector.Unprotect(x.EncryptedPayload))!).Where(x => x.Subject.Contains(manualFull.PaymentReference)).ToArray();
                    var expectedFull = manualFull.TotalAmount.ToString("N2", System.Globalization.CultureInfo.GetCultureInfo("vi-VN"));
                    Check(fullEmails.Length == 2 && fullEmails.All(x => x.TextContent.Contains(expectedFull)), "Full payment confirmation emails report the total amount");
                }
                finally
                {
                    await using var clean = new SangRentalDbContext(options);
                    using var scope = app.Services.CreateScope();
                    var outbox = scope.ServiceProvider.GetRequiredService<NotificationOutboxService>();
                    foreach (var item in await clean.Set<NotificationOutbox>().Where(x => !baseline.Contains(x.Id)).ToListAsync())
                    {
                        try
                        {
                            if (outbox.GetRecipientForReconciliation(item.EncryptedPayload) is "admin@example.test" or "customer@example.test"
                                && !notificationIds.Contains(item.Id)) notificationIds.Add(item.Id);
                        }
                        catch (System.Security.Cryptography.CryptographicException) { }
                    }
                    await clean.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == manual.Id && (x.ActionCode == "ManualPaymentConfirmed" || x.ActionCode == "ManualPaymentDueNowConfirmed" || x.ActionCode == "HandoverBalanceConfirmed")).ExecuteDeleteAsync();
                    await clean.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == manualFull.Id && (x.ActionCode == "ManualPaymentConfirmed" || x.ActionCode == "ManualPaymentDueNowConfirmed")).ExecuteDeleteAsync();
                }
            }
            var unavailable = await CreateBooking(15);
            await using (var db = new SangRentalDbContext(options))
            {
                var vehicle = await db.Set<PhysicalVehicle>().SingleAsync(x => x.Id == vehicleId);
                vehicle.OperationalStatus = "Suspended"; await db.SaveChangesAsync();
            }
            await Process(eventId + 5, unavailable);
            Check(await State(unavailable, eventId + 5) == ("Held", "Reconcile"), "Unavailable vehicle does not confirm");
            if (withNotifications)
            {
                await using var verify = new SangRentalDbContext(options);
                var ids = notificationIds.ToArray();
                ids = ids.Distinct().ToArray();
                Check(ids.Length == 6 && await verify.Set<NotificationOutbox>().CountAsync(x => ids.Contains(x.Id)) == 6,
                    "QR, manual advance and full confirmations each create two emails despite retries and invalid events");
            }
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
            var outboxIds = notificationIds.ToArray();
            await db.Set<NotificationOutbox>().Where(x => outboxIds.Contains(x.Id)).ExecuteDeleteAsync();
            await db.Set<SePayTransaction>().Where(x => x.BookingId != null && bookingIds.Contains(x.BookingId.Value)).ExecuteDeleteAsync();
            await db.Set<Booking>().Where(x => bookingIds.Contains(x.Id)).ExecuteDeleteAsync();
            await db.Set<BookingHold>().Where(x => x.VehicleModelId == modelId && x.PhysicalVehicleId == vehicleId).ExecuteDeleteAsync();
            await db.Set<PhysicalVehicle>().Where(x => x.Id == vehicleId && x.CreatedByReference == "payment-test").ExecuteDeleteAsync();
            await db.Set<VehicleModel>().Where(x => x.Id == modelId && x.CreatedByReference == "payment-test").ExecuteDeleteAsync();
            await transaction.CommitAsync();
            if (await db.Set<NotificationOutbox>().AnyAsync(x => outboxIds.Contains(x.Id))
                || await db.Set<SePayTransaction>().AnyAsync(x => x.BookingId != null && bookingIds.Contains(x.BookingId.Value))
                || await db.Set<Booking>().AnyAsync(x => bookingIds.Contains(x.Id)) || await db.Set<BookingHold>().AnyAsync(x => x.VehicleModelId == modelId)
                || await db.Set<PhysicalVehicle>().AnyAsync(x => x.Id == vehicleId) || await db.Set<VehicleModel>().AnyAsync(x => x.Id == modelId))
                throw new InvalidOperationException("Synthetic fixture cleanup verification failed");
            Console.WriteLine("PASS synthetic payment fixture cleanup verified.");
        }
    }
}
