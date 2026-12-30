using Microsoft.AspNetCore.DataProtection;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using System.Security.Claims;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text;
using System.Security.Cryptography;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static readonly Microsoft.AspNetCore.DataProtection.IDataProtectionProvider bookingProtection = new Microsoft.AspNetCore.DataProtection.EphemeralDataProtectionProvider();
    private static async Task VerifyBookingCreationAsync(bool returnOnly = false, bool documentOnly = false, bool reminderOnly = false, bool cancelOnly = false, bool cancelReturnRace = false, bool cancelPaymentRace = false, bool availabilityOnly = false, bool handoverOnly = false, string? handoverRace = null, bool vehicleEngineOnly = false, bool maintenanceHistoryOnly = false, bool primaryMediaOnly = false)
    {
        step = "load test configuration";
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected host");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        var suffix = Guid.NewGuid().ToString("N")[..12]; var modelId = Guid.CreateVersion7(); var vehicleId = Guid.CreateVersion7();
        var code = "create-test-" + suffix; var requestId = Guid.NewGuid(); var secondId = Guid.NewGuid(); var httpId = Guid.NewGuid(); var ownedHttpId = Guid.NewGuid();
        var voucherId = Guid.NewGuid(); var voucherCode = "BOOK" + suffix.ToUpperInvariant();
        var voucherBookingIds = new[] { Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid() };
        var sequenceBookingIds = new[] { Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid() };
        var validationBookingIds = Enumerable.Range(0, 7).Select(_ => Guid.NewGuid()).ToArray();
        var customerId = Guid.NewGuid(); var otherCustomerId = Guid.NewGuid();
        var customerName = "bookingcustomer" + suffix; var otherName = "bookingother" + suffix;
        var customerStamp = Guid.NewGuid().ToString("N"); var otherStamp = Guid.NewGuid().ToString("N");
        step = "prepare synthetic fixture";
        await using (var db = new SangRentalDbContext(options))
        {
            step = "verify test migrations";
            if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Pending migrations");
            step = "verify test settings";
            if (!await db.Set<SystemSettings>().AnyAsync(x => x.Id == 1)) throw new InvalidOperationException("System settings unavailable");
            step = "find active test category";
            var category = await (from c in db.Set<VehicleCategory>() join t in db.Set<VehicleCategoryTranslation>() on c.Id equals t.VehicleCategoryId
                where c.Status == "Active" && t.Locale == "vi" select c).FirstAsync();
            step = "find active test brand";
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
            step = "save synthetic fixture";
            await db.SaveChangesAsync();
        }
        try
        {
            var customerOptions = new DbContextOptionsBuilder<CustomerIdentityDbContext>().UseSqlServer(connection.ConnectionString).Options;
            await using (var identityDb = new CustomerIdentityDbContext(customerOptions))
            {
                identityDb.Users.AddRange(
                    new CustomerUser { Id = customerId, UserName = customerName, NormalizedUserName = customerName.ToUpperInvariant(), Email = customerName + "@example.invalid", NormalizedEmail = (customerName + "@example.invalid").ToUpperInvariant(), EmailConfirmed = true, SecurityStamp = customerStamp },
                    new CustomerUser { Id = otherCustomerId, UserName = otherName, NormalizedUserName = otherName.ToUpperInvariant(), Email = otherName + "@example.invalid", NormalizedEmail = (otherName + "@example.invalid").ToUpperInvariant(), EmailConfirmed = true, SecurityStamp = otherStamp });
                await identityDb.SaveChangesAsync();
            }
            var start = new DateTimeOffset(DateTime.UtcNow.Date.AddDays(7).AddHours(3), TimeSpan.Zero);
            var request = new BookingCreationRequest(requestId, code, "Test Customer", "0900000000", "booking@example.test", "Test pickup", "Test return",
                start, start.AddHours(2), BookingPaymentChoice.Advance, [], customerId, new DateOnly(1995, 6, 15), "Synthetic customer note", "012345678901", new BookingVatDetails("Test Company", "0123456789", "invoice@example.test", "Test address"));
            async Task<Booking?> Create(BookingCreationRequest input)
            {
                await using var db = new SangRentalDbContext(options);
                var catalog = new PublicCatalogQueryService(db);
                return await new BookingCreationService(db, new PublicPricingQueryService(db, catalog),
                    new BookingInventoryService(db, TimeProvider.System), new SyntheticDeliveryQuoteProvider(db), TimeProvider.System, bookingProtection)
                    .CreateAsync(input, CancellationToken.None);
            }
            await using (var voucherDb = new SangRentalDbContext(options))
            {
                var pricing = new PublicPricingQueryService(voucherDb, new PublicCatalogQueryService(voucherDb));
                var visibleVouchers = await pricing.GetVoucherOptionsAsync(code, CancellationToken.None);
                Check(visibleVouchers?.Any(x => x.Code == voucherCode && !x.Eligible) == true, "Visible vouchers are listed without asserting eligibility before rental dates");
                var quote = await pricing.GetQuoteAsync(code, start, start.AddHours(2), [], "Online", CancellationToken.None);
                Check(quote?.Vouchers.Any(x => x.Code == voucherCode && x.Eligible) == true, "Quote evaluates voucher eligibility for rental dates");
            }
            var results = await Task.WhenAll(Create(request), Create(request));
            Check(results.All(x => x?.Id == requestId), "Concurrent repeat returns same booking");
            if (primaryMediaOnly)
            {
                await VerifyPrimaryVehiclePhotoAsync(options, vehicleId);
                return;
            }
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { Vat = request.Vat! with { TaxCode = "9876543210" } }));
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { Vat = null }));
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => Create(request with { Vat = request.Vat! with { CompanyName = "   " } }));
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => Create(request with { Vat = request.Vat! with { Email = "invalid" } }));
            step = "returning voucher fixture";
            await using (var eligibilityDb = new SangRentalDbContext(options))
            await using (var eligibilityTransaction = await eligibilityDb.Database.BeginTransactionAsync())
            {
                var oldCode = "OLD" + suffix.ToUpperInvariant();
                eligibilityDb.Add(new Voucher { Code = oldCode, GroupName = "Returning " + suffix, EligibilityKind = "ReturningCustomer", DiscountPercent = 10, MinimumChargeableDays = 0, VehicleModelId = modelId, IsEnabled = true, IsVisible = true, CreatedAtUtc = DateTime.UtcNow, CreatedByReference = "booking-create-test" });
                await eligibilityDb.SaveChangesAsync();
                var pricing = new PublicPricingQueryService(eligibilityDb, new PublicCatalogQueryService(eligibilityDb));
                async Task<bool> Eligible(Guid? owner) => (await pricing.GetQuoteAsync(code, start, start.AddHours(2), [], "Online", CancellationToken.None, customerId: owner))!.Vouchers.Single(x => x.Code == oldCode).Eligible;
                Check(!await Eligible(customerId) && !await Eligible(null), "Unpaid customer and guest do not qualify for returning voucher");
                step = "returning voucher online and reconciliation";
                eligibilityDb.Add(new SePayTransaction { Id = RandomNumberGenerator.GetInt32(1000000000, int.MaxValue), BookingId = requestId, Amount = 100000m, Disposition = "Reconcile", ReceivedAtUtc = DateTime.UtcNow, ReconciliationReason = "amount_mismatch" });
                await eligibilityDb.SaveChangesAsync();
                Check(!await Eligible(customerId), "Unreconciled payment does not qualify");
                eligibilityDb.Add(new SePayTransaction { Id = RandomNumberGenerator.GetInt32(1000000000, int.MaxValue), BookingId = requestId, Amount = 100000m, Disposition = "Confirmed", ReceivedAtUtc = DateTime.UtcNow });
                await eligibilityDb.SaveChangesAsync();
                Check(await Eligible(customerId) && !await Eligible(otherCustomerId) && !await Eligible(null), "Verified online payment qualifies only its owner");
                await eligibilityTransaction.RollbackAsync();
            }
            await using (var eligibilityDb = new SangRentalDbContext(options))
            await using (var eligibilityTransaction = await eligibilityDb.Database.BeginTransactionAsync())
            {
                var oldCode = "OLD" + suffix.ToUpperInvariant();
                eligibilityDb.Add(new Voucher { Code = oldCode, GroupName = "Returning " + suffix, EligibilityKind = "ReturningCustomer", DiscountPercent = 10, MinimumChargeableDays = 0, VehicleModelId = modelId, IsEnabled = true, IsVisible = true, CreatedAtUtc = DateTime.UtcNow, CreatedByReference = "booking-create-test" });
                await eligibilityDb.SaveChangesAsync();
                var pricing = new PublicPricingQueryService(eligibilityDb, new PublicCatalogQueryService(eligibilityDb));
                async Task<bool> Eligible(Guid? owner) => (await pricing.GetQuoteAsync(code, start, start.AddHours(2), [], "Online", CancellationToken.None, customerId: owner))!.Vouchers.Single(x => x.Code == oldCode).Eligible;
                step = "returning voucher manual confirmation";
                eligibilityDb.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = requestId, ActionCode = "ManualPaymentConfirmed", ActorReference = "booking-create-test", OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
                await eligibilityDb.SaveChangesAsync();
                Check(!await Eligible(customerId), "Legacy unverified manual payment does not qualify");
                eligibilityDb.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = requestId, ActionCode = "ManualPaymentDueNowConfirmed", ActorReference = "booking-create-test", OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
                await eligibilityDb.SaveChangesAsync();
                Check(await Eligible(customerId) && !await Eligible(otherCustomerId) && !await Eligible(null), "Verified manual payment qualifies only its owner");
                var selected = await pricing.GetQuoteAsync(code, start, start.AddHours(2), [oldCode], "Online", CancellationToken.None, customerId: customerId);
                Check(selected!.SelectedCodes.Contains(oldCode), "Verified customer can select returning voucher");
                await eligibilityTransaction.RollbackAsync();
            }
            if (maintenanceHistoryOnly)
            {
                await VerifyMaintenanceHistoryAsync(connection.ConnectionString, options, vehicleId);
                return;
            }
            if (vehicleEngineOnly)
            {
                await VerifyVehicleEngineProfileAsync(connection.ConnectionString, options, vehicleId, modelId);
                return;
            }
            if (handoverOnly)
            {
                await VerifyHandoverSqlAsync(connection.ConnectionString, options, requestId, results[0]!.HoldId, vehicleId, start, handoverRace);
                return;
            }
            if (availabilityOnly)
            {
                await VerifyReturnedAvailabilityAsync(options, requestId, results[0]!.HoldId, modelId, vehicleId, start);
                return;
            }
            if (reminderOnly)
            {
                await VerifyPickupReminderAsync(options, requestId, results[0]!.HoldId, start);
                return;
            }
            if (returnOnly)
            {
                await VerifyBookingReturnAsync(connection.ConnectionString, options, requestId, results[0]!.HoldId, vehicleId, start.AddMinutes(1));
                return;
            }
            if (cancelOnly)
            {
                await VerifyBookingCancelAsync(connection.ConnectionString, options, requestId, results[0]!.HoldId, vehicleId, start, cancelReturnRace, cancelPaymentRace);
                return;
            }
            if (documentOnly)
            {
                await VerifyBookingDocumentSqlAsync(options, requestId);
                await VerifyBookingDocumentHttpSqlAsync(connection.ConnectionString, options, requestId);
                return;
            }
            step = "booking validation and ownership checks";
            Check(results[0]!.DeliveryFee == 20000 && results[0]!.DueNow == 100000
                && results[0]!.DueAtPickup == results[0]!.TotalAmount - 100000, "Booking stores server price and payment plan");
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { Phone = "0900000001" }));
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { Email = "other@example.test" }));
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { DateOfBirth = new DateOnly(1996, 6, 15) }));
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { CustomerNote = "Changed note" }));
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { IdentityNumber = "012345678902" }));
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { IdentityNumber = null }));
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => Create(request with { IdentityNumber = new string('1', 51) }));
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => Create(request with { CustomerNote = new string('x', 1001) }));
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { CustomerId = otherCustomerId }));
            await ExpectAsync<CatalogFleetRuleException>(() => Create(request with { CustomerId = null }));
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => Create(request with { Email = "invalid" }));
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => Create(request with { DateOfBirth = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(2)) }));
            Check(results[0]!.DateOfBirth == request.DateOfBirth, "Booking stores date of birth");
            var sixAm = new DateTimeOffset(start.ToOffset(TimeSpan.FromHours(7)).Date.AddHours(6), TimeSpan.FromHours(7));
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => Create(request with { RequestId = validationBookingIds[0], Pickup = sixAm.AddMinutes(-1), Return = sixAm.AddHours(2) }));
            Check(await Create(request with { RequestId = validationBookingIds[1], Pickup = sixAm, Return = start.AddHours(2) }) is null, "06:00 pickup passes validation and reaches inventory");
            var eightPm = sixAm.AddHours(14);
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => Create(request with { RequestId = validationBookingIds[2], Pickup = eightPm.AddMinutes(1), Return = eightPm.AddDays(1) }));
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => Create(request with { RequestId = validationBookingIds[3], Pickup = sixAm, Return = eightPm.AddMinutes(1) }));
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => Create(request with { RequestId = validationBookingIds[4], Pickup = sixAm, Return = sixAm.AddDays(1).AddMinutes(-1) }));
            Check(await Create(request with { RequestId = validationBookingIds[5], Pickup = sixAm, Return = eightPm }) is null, "20:00 return passes validation and reaches inventory");
            Check(await Create(request with { RequestId = validationBookingIds[6], Pickup = eightPm, Return = sixAm.AddDays(1) }) is not null, "20:00 pickup and 06:00 return create a non-overlapping booking");
            Check(results[0]!.Email == "booking@example.test" && results[0]!.CustomerId == customerId, "Booking stores customer email and owner");
            Check(await Create(request with { RequestId = secondId }) is null, "A separate booking cannot hold the last vehicle twice");
            var beforeMidnight = new DateTimeOffset(2087, 1, 1, 16, 59, 0, TimeSpan.Zero);
            var afterMidnight = beforeMidnight.AddMinutes(2);
            async Task<Booking?> CreateSequence(int index, DateTimeOffset now)
            {
                await using var db = new SangRentalDbContext(options);
                var clock = new BookingTestClock(now);
                var pickup = now.AddDays(10 + index * 3).AddHours(10);
                return await new BookingCreationService(db, new PublicPricingQueryService(db, new PublicCatalogQueryService(db)),
                    new BookingInventoryService(db, clock), new SyntheticDeliveryQuoteProvider(db), clock, bookingProtection)
                    .CreateAsync(request with { RequestId = sequenceBookingIds[index], Pickup = pickup, Return = pickup.AddHours(2) }, CancellationToken.None);
            }
            await using (var sequenceCheck = new SangRentalDbContext(options))
                if (await sequenceCheck.Set<Booking>().AnyAsync(x => x.PaymentReference.StartsWith("XE870101") || x.PaymentReference.StartsWith("XE870102")))
                    throw new InvalidOperationException("Sequence fixture dates already used");
            step = "concurrent daily reference allocation";
            var concurrent = await Task.WhenAll(CreateSequence(0, beforeMidnight), CreateSequence(1, beforeMidnight));
            Check(concurrent.All(x => x is not null) && concurrent.Select(x => x!.PaymentReference).Order().SequenceEqual(new[] { "XE870101001", "XE870101002" }),
                "Concurrent distinct bookings receive consecutive unique daily references");
            step = "sequence fixture adjustment";
            await using (var adjust = new SangRentalDbContext(options))
            {
                var updated = await adjust.Set<Booking>().Where(x => x.Id == sequenceBookingIds[0])
                    .ExecuteUpdateAsync(update => update.SetProperty(x => x.PaymentReference, "XE870101999"));
                Check(updated == 1, "Only the synthetic sequence fixture was adjusted");
            }
            step = "reference above 999";
            Check((await CreateSequence(2, beforeMidnight))?.PaymentReference == "XE8701011000", "Sequence continues past 999");
            step = "Vietnam date rollover";
            Check((await CreateSequence(3, afterMidnight))?.PaymentReference == "XE870102001", "Sequence resets at midnight in Vietnam");
            step = "booking HTTP and payment regression";
            await using var verify = new SangRentalDbContext(options);
            Check(await verify.Set<Booking>().CountAsync(x => x.Id == requestId) == 1, "One booking is persisted");
            Check(await verify.Set<Booking>().Where(x => x.Id == requestId).Select(x => x.CustomerNote).SingleAsync() == "Synthetic customer note", "Customer note is persisted");
            var vat = await verify.Set<Booking>().Where(x => x.Id == requestId).Select(x => new { x.VatCompanyName, x.VatTaxCode, x.VatEmail, x.VatAddress }).SingleAsync();
            Check(vat.VatCompanyName == "Test Company" && vat.VatTaxCode == "0123456789" && vat.VatEmail == "invoice@example.test" && vat.VatAddress == "Test address", "VAT details are persisted with booking");
            var protectedIdentity = await verify.Set<Booking>().Where(x => x.Id == requestId).Select(x => x.ProtectedIdentityNumber).SingleAsync();
            Check(protectedIdentity is not null && !protectedIdentity.SequenceEqual(System.Text.Encoding.UTF8.GetBytes(request.IdentityNumber!)) && System.Text.Encoding.UTF8.GetString(bookingProtection.CreateProtector("SangRental.BookingIdentityNumber.v1").Unprotect(protectedIdentity)) == request.IdentityNumber, "Identity number is encrypted and recoverable");
            Check(await verify.Set<BookingHold>().CountAsync(x => x.Id == results[0]!.HoldId && x.VehicleModelId == modelId) == 1, "One hold is persisted");
            var laterClock = new BookingTestClock(start.AddMinutes(1));
            var lateRetry = await new BookingCreationService(verify, new PublicPricingQueryService(verify, new PublicCatalogQueryService(verify)),
                new BookingInventoryService(verify, laterClock), new SyntheticDeliveryQuoteProvider(verify), laterClock, bookingProtection)
                .CreateAsync(request, CancellationToken.None);
            Check(lateRetry?.Id == requestId, "Retry returns the existing booking after pickup time");
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() =>
                new BookingCreationService(verify, new PublicPricingQueryService(verify, new PublicCatalogQueryService(verify)),
                    new BookingInventoryService(verify, laterClock), new SyntheticDeliveryQuoteProvider(verify), laterClock, bookingProtection)
                    .CreateAsync(request with { RequestId = Guid.NewGuid() }, CancellationToken.None));
            await using var factory = CreateFactory(connection.ConnectionString).WithWebHostBuilder(builder =>
            {
                builder.ConfigureAppConfiguration((_, configuration) => configuration.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["Booking:Enabled"] = "true", ["SePay:WebhookEnabled"] = "true", ["SePay:WebhookAuthMode"] = "ApiKey", ["SePay:WebhookApiKey"] = "synthetic-test-secret",
                    ["SePay:AccountNumber"] = "TESTACCOUNT", ["SePay:BankCode"] = "TPBank", ["CustomerIdentity:Enabled"] = "true"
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
            string CustomerCookie(Guid id, string username, string stamp)
            {
                var claims = new[] { new Claim(ClaimTypes.NameIdentifier, id.ToString("D")), new Claim(ClaimTypes.Name, username),
                    new Claim(new IdentityOptions().ClaimsIdentity.SecurityStampClaimType, stamp) };
                var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, CustomerIdentityServices.Scheme));
                var options = factory.Services.GetRequiredService<IOptionsMonitor<CookieAuthenticationOptions>>().Get(CustomerIdentityServices.Scheme);
                var ticket = new AuthenticationTicket(principal, new AuthenticationProperties { IssuedUtc = DateTimeOffset.UtcNow, ExpiresUtc = DateTimeOffset.UtcNow.AddMinutes(5) }, CustomerIdentityServices.Scheme);
                return "__Host-SangRental.Customer=" + options.TicketDataFormat!.Protect(ticket);
            }
            using var ownerClient = Client(factory);
            var ownerCookie = CustomerCookie(customerId, customerName, customerStamp);
            ownerClient.DefaultRequestHeaders.Add("Cookie", ownerCookie);
            var ownerStart = httpStart.AddDays(20);
            var ownerPayload = new { requestId = ownedHttpId, modelCode = code, customerName = "Test Customer", phone = "0900000000", email = "booking@example.test", identityNumber = "012345678901",
                pickupLocation = "Test pickup", returnLocation = "Test return", pickup = ownerStart, @return = ownerStart.AddHours(2),
                paymentChoice = "Advance", voucherCodes = Array.Empty<string>() };
            using var missingCsrf = await ownerClient.PostAsJsonAsync("/api/bookings", ownerPayload);
            Check(missingCsrf.StatusCode == HttpStatusCode.BadRequest, "Authenticated booking without CSRF is rejected");
            using var csrfResponse = await ownerClient.GetAsync("/auth/csrf");
            var csrfToken = (await csrfResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var csrfCookie = csrfResponse.Headers.GetValues("Set-Cookie").Single(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
            using var authenticatedRequest = new HttpRequestMessage(HttpMethod.Post, "/api/bookings") { Content = JsonContent.Create(ownerPayload) };
            authenticatedRequest.Headers.Add("Cookie", ownerCookie + "; " + csrfCookie);
            authenticatedRequest.Headers.Add("X-CSRF-TOKEN", csrfToken);
            using var ownerBooking = await ownerClient.SendAsync(authenticatedRequest);
            Check(ownerBooking.StatusCode == HttpStatusCode.OK, "Authenticated booking with CSRF succeeds");
            Check(!(await ownerBooking.Content.ReadAsStringAsync()).Contains("012345678901", StringComparison.Ordinal), "Booking response does not expose identity number");
            var httpProtected = await verify.Set<Booking>().AsNoTracking().Where(x => x.Id == ownedHttpId).Select(x => x.ProtectedIdentityNumber).SingleAsync();
            Check(httpProtected is not null && !httpProtected.SequenceEqual(System.Text.Encoding.UTF8.GetBytes("012345678901")), "HTTP booking stores identity number encrypted");
            var ownedHistory = await ownerClient.GetFromJsonAsync<JsonElement>("/api/customer/bookings");
            Check(ownedHistory.GetProperty("items").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == requestId), "Owner sees their booking");
            Check(ownedHistory.GetProperty("items").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == ownedHttpId), "Owner sees booking created through authenticated API");
            Check(!ownedHistory.GetProperty("items").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == httpId), "Owner does not see anonymous booking");
            using var otherClient = Client(factory);
            otherClient.DefaultRequestHeaders.Add("Cookie", CustomerCookie(otherCustomerId, otherName, otherStamp));
            var otherHistory = await otherClient.GetFromJsonAsync<JsonElement>("/api/customer/bookings");
            Check(!otherHistory.GetProperty("items").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == requestId), "Other customer cannot see owner booking");
            using (var ownerDetail = await ownerClient.GetAsync($"/api/customer/bookings/{ownedHttpId}"))
            {
                Check(ownerDetail.StatusCode == HttpStatusCode.OK, "Owner can read booking detail");
                var detail = await ownerDetail.Content.ReadFromJsonAsync<JsonElement>();
                Check(detail.GetProperty("id").GetGuid() == ownedHttpId && detail.TryGetProperty("verifiedAmount", out _) && !detail.TryGetProperty("identityNumber", out _), "Customer detail returns owned booking and verified payment without identity number");
            }
            using (var otherDetail = await otherClient.GetAsync($"/api/customer/bookings/{ownedHttpId}"))
                Check(otherDetail.StatusCode == HttpStatusCode.NotFound, "Other customer cannot read booking detail");
            await using var adminFactory = factory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                services.AddAuthentication(options => { options.DefaultAuthenticateScheme = "BookingListAdmin"; options.DefaultChallengeScheme = "BookingListAdmin"; })
                    .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("BookingListAdmin", _ => { })));
            using var admin = Client(adminFactory);
            var list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/bookings?page=1&pageSize=100");
            var listed = list.GetProperty("items").EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == httpId);
            Check(listed.GetProperty("email").GetString() == "booking@example.test", "Admin booking list returns saved email");
            await using (var imageDb = new SangRentalDbContext(options))
            {
                var imageId = await imageDb.Set<VehicleModelImage>().Where(x => x.VehicleModelId == modelId && x.IsPrimary).Select(x => x.Id).SingleAsync();
                Check(listed.GetProperty("modelId").GetGuid() == modelId && listed.GetProperty("modelImageId").GetGuid() == imageId, "Admin booking list returns model and primary image IDs");
            }
            var paymentId = Random.Shared.NextInt64(1_000_000_000_000, long.MaxValue - 10);
            var payment = new { id = paymentId, accountNumber = "TESTACCOUNT", code = created.GetProperty("paymentReference").GetString(), transferType = "in", transferAmount = 100000 };
            using var denied = await client.PostAsJsonAsync("/api/payments/webhooks/sepay", payment);
            Check(denied.StatusCode == HttpStatusCode.Unauthorized, "Anonymous HTTP payment cannot confirm");
            await using var hmacFactory = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, configuration) =>
                configuration.AddInMemoryCollection(new Dictionary<string, string?> { ["SePay:WebhookAuthMode"] = "HmacSha256", ["SePay:WebhookSecret"] = "synthetic-hmac-secret" })));
            using var hmacClient = Client(hmacFactory);
            var rawPayment = JsonSerializer.Serialize(payment);
            async Task<HttpResponseMessage> SendSignedPayment()
            {
                var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(System.Globalization.CultureInfo.InvariantCulture);
                var digest = HMACSHA256.HashData(Encoding.UTF8.GetBytes("synthetic-hmac-secret"), Encoding.UTF8.GetBytes(timestamp + "." + rawPayment));
                using var message = new HttpRequestMessage(HttpMethod.Post, "/api/payments/webhooks/sepay");
                message.Content = new StringContent(rawPayment, Encoding.UTF8, "application/json");
                message.Headers.Add("X-SePay-Timestamp", timestamp);
                message.Headers.Add("X-SePay-Signature", "sha256=" + Convert.ToHexStringLower(digest));
                return await hmacClient.SendAsync(message);
            }
            using var paid = await SendSignedPayment();
            using var duplicate = await SendSignedPayment();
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
            await using (var identityDb = new CustomerIdentityDbContext(customerOptions))
            {
                var account = await identityDb.Users.AsNoTracking().SingleAsync(x => x.Id == customerId);
                var deleteCsrfResponse = await admin.GetAsync("/auth/csrf");
                var token = (await deleteCsrfResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
                var deleteCsrfCookie = deleteCsrfResponse.Headers.GetValues("Set-Cookie").First(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
                async Task<HttpStatusCode> DeleteCustomer(string? version, bool csrf = true)
                {
                    using var deletion = new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/customers/{customerId}") { Content = JsonContent.Create(new { version }) };
                    if (csrf) { deletion.Headers.Add("Cookie", deleteCsrfCookie); deletion.Headers.Add("X-CSRF-TOKEN", token); }
                    return (await admin.SendAsync(deletion)).StatusCode;
                }
                Check(await DeleteCustomer(account.ConcurrencyStamp, false) == HttpStatusCode.BadRequest, "Customer deletion requires CSRF");
                Check(await DeleteCustomer("stale") == HttpStatusCode.Conflict, "Stale customer deletion rejected");
                using (var anonymousDeletion = new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/customers/{customerId}") { Content = JsonContent.Create(new { version = account.ConcurrencyStamp }) })
                    Check((await client.SendAsync(anonymousDeletion)).StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous cannot delete customer");
                var concurrentDeletes = await Task.WhenAll(DeleteCustomer(account.ConcurrencyStamp), DeleteCustomer(account.ConcurrencyStamp));
                Check(concurrentDeletes.Count(x => x == HttpStatusCode.NoContent) == 1 && concurrentDeletes.Count(x => x == HttpStatusCode.Conflict) == 1, "Concurrent customer deletion succeeds only once");
                Check(await DeleteCustomer(account.ConcurrencyStamp) == HttpStatusCode.Conflict, "Repeated customer deletion rejected");
                Check(!await identityDb.Users.AsNoTracking().AnyAsync(x => x.Id == customerId), "Customer identity deleted");
                await using var deletedCheck = new SangRentalDbContext(options);
                var preserved = await deletedCheck.Set<Booking>().AsNoTracking().SingleAsync(x => x.Id == requestId);
                Check(preserved.CustomerId == null && preserved.CustomerName == "Test Customer" && preserved.Email == "booking@example.test", "Booking becomes guest while preserving customer snapshot");
                Check(!await deletedCheck.Set<Booking>().AnyAsync(x => x.CustomerId == customerId), "All customer bookings detached");
                Check(await deletedCheck.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "CustomerAccount" && x.EntityId == customerId && x.ActionCode == "Deleted"), "Customer deletion audited");
            }
            Console.WriteLine("PASS booking creation SQL checks.");
        }
        catch (SqlException exception)
        {
            Console.Error.WriteLine($"SQL error during {step}: number {exception.Number}, line {exception.LineNumber}");
            throw;
        }
        finally
        {
            step = "synthetic booking cleanup";
            await using var db = new SangRentalDbContext(options);
            await using var transaction = await db.Database.BeginTransactionAsync();
            await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "CustomerAccount" && x.EntityId == customerId && x.ActionCode == "Deleted").ExecuteDeleteAsync();
            var model = await db.Set<VehicleModel>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == modelId);
            var vehicle = await db.Set<PhysicalVehicle>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == vehicleId);
            if (model is null || vehicle is null || model.Code != code || vehicle.AssetCode != code
                || model.CreatedByReference != "booking-create-test" || vehicle.CreatedByReference != "booking-create-test" || vehicle.VehicleModelId != modelId)
                throw new InvalidOperationException("Synthetic fixture ownership verification failed");
            if (documentOnly)
                await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == requestId && (x.ActionCode == "PrivateDocumentViewed" || x.ActionCode == "PrivateDocumentListViewed")).ExecuteDeleteAsync();
            if (reminderOnly)
            {
                var notificationIds = await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == requestId && (x.ActionCode == "PickupReminderCustomerQueued" || x.ActionCode == "PickupReminderAdminQueued")).Select(x => x.CorrelationId).ToListAsync();
                await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == requestId && (x.ActionCode == "PickupReminderCustomerQueued" || x.ActionCode == "PickupReminderAdminQueued")).ExecuteDeleteAsync();
                await db.Set<SangRental.Domain.Notifications.NotificationOutbox>().Where(x => notificationIds.Contains(x.Id)).ExecuteDeleteAsync();
                await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == requestId && x.ActionCode == "ManualPaymentConfirmed" && x.ActorReference == "reminder-test").ExecuteDeleteAsync();
                await db.Set<BookingDocument>().Where(x => x.BookingId == requestId).ExecuteDeleteAsync();
            }
            if (cancelOnly)
            {
                await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == requestId && x.ActionCode == "BookingCancelled").ExecuteDeleteAsync();
                await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == requestId && x.ActionCode == "ManualPaymentConfirmed").ExecuteDeleteAsync();
                await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == requestId && x.ActionCode == "VehicleReturned").ExecuteDeleteAsync();
                await db.Set<VehicleOperationalStatusHistory>().Where(x => x.PhysicalVehicleId == vehicleId && x.SourceCode == "Admin" && x.Reason == "Vehicle returned").ExecuteDeleteAsync();
            }
            if (returnOnly)
            {
                await db.Set<VehicleInspection>().Where(x => x.PhysicalVehicleId == vehicleId && x.InspectionTypeCode == "ReturnInspection").ExecuteDeleteAsync();
                await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "PhysicalVehicle" && x.EntityId == vehicleId && x.ActionCode == "ReturnInspectionCompleted").ExecuteDeleteAsync();
                await db.Set<VehicleOperationalStatusHistory>().Where(x => x.PhysicalVehicleId == vehicleId && x.Reason == "Return inspection passed").ExecuteDeleteAsync();
                await db.Set<BookingDocument>().Where(x => x.BookingId == requestId).ExecuteDeleteAsync();
                await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == requestId && (x.ActionCode == "PrivateDocumentViewed" || x.ActionCode == "PrivateDocumentListViewed")).ExecuteDeleteAsync();
                await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == requestId && x.ActionCode == "VehicleReturned").ExecuteDeleteAsync();
                await db.Set<VehicleOperationalStatusHistory>().Where(x => x.PhysicalVehicleId == vehicleId && x.SourceCode == "Admin" && x.Reason == "Vehicle returned").ExecuteDeleteAsync();
            }
            if (primaryMediaOnly)
            {
                await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "PhysicalVehicle" && x.EntityId == vehicleId && x.ActorReference == "booking-test").ExecuteDeleteAsync();
                await db.Set<PhysicalVehicleMedia>().Where(x => x.PhysicalVehicleId == vehicleId && x.CreatedByReference == "booking-test").ExecuteDeleteAsync();
            }
            await db.Set<SePayTransaction>().Where(x => x.BookingId == httpId || x.BookingId != null && voucherBookingIds.Contains(x.BookingId.Value)).ExecuteDeleteAsync();
            await db.Set<VoucherUsage>().Where(x => x.VoucherId == voucherId).ExecuteDeleteAsync();
            await db.Set<Booking>().Where(x => x.Id == requestId || x.Id == secondId || x.Id == httpId || x.Id == ownedHttpId || voucherBookingIds.Contains(x.Id) || sequenceBookingIds.Contains(x.Id) || validationBookingIds.Contains(x.Id)).ExecuteDeleteAsync();
            await db.Set<BookingHold>().Where(x => x.VehicleModelId == modelId && x.PhysicalVehicleId == vehicleId).ExecuteDeleteAsync();
            await db.Set<PhysicalVehicle>().Where(x => x.Id == vehicleId && x.CreatedByReference == "booking-create-test").ExecuteDeleteAsync();
            await db.Set<VehicleModelTranslation>().Where(x => x.VehicleModelId == modelId).ExecuteDeleteAsync();
            await db.Set<VehicleModelImage>().Where(x => x.VehicleModelId == modelId && x.CreatedByReference == "booking-create-test").ExecuteDeleteAsync();
            await db.Set<ModelDailyPrice>().Where(x => x.VehicleModelId == modelId && x.CreatedByReference == "booking-create-test").ExecuteDeleteAsync();
            await db.Set<Voucher>().Where(x => x.Id == voucherId && x.CreatedByReference == "booking-create-test").ExecuteDeleteAsync();
            await db.Set<VehicleModel>().Where(x => x.Id == modelId && x.CreatedByReference == "booking-create-test").ExecuteDeleteAsync();
            await db.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM [customer_identity].[Users] WHERE ([Id] = {customerId} AND [NormalizedUserName] = {customerName.ToUpperInvariant()}) OR ([Id] = {otherCustomerId} AND [NormalizedUserName] = {otherName.ToUpperInvariant()})");
            await transaction.CommitAsync();
            await using (var identityCheck = new CustomerIdentityDbContext(new DbContextOptionsBuilder<CustomerIdentityDbContext>().UseSqlServer(connection.ConnectionString).Options))
                if (await identityCheck.Users.AsNoTracking().AnyAsync(x => x.Id == customerId || x.Id == otherCustomerId))
                    throw new InvalidOperationException("Synthetic customer cleanup verification failed");
            if (await db.Set<SePayTransaction>().AnyAsync(x => x.BookingId == httpId)
                || await db.Set<Booking>().AnyAsync(x => x.Id == requestId || x.Id == secondId || x.Id == httpId || x.Id == ownedHttpId || sequenceBookingIds.Contains(x.Id))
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
