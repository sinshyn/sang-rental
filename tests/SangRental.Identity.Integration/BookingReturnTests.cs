using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyBookingReturnAsync(string connection, DbContextOptions<SangRentalDbContext> options,
        Guid bookingId, Guid holdId, Guid vehicleId, DateTimeOffset now)
    {
        step = "return fixture";
        await using (var db = new SangRentalDbContext(options))
        {
            var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId);
            hold.Status = "Confirmed";
            db.Add(new BookingDocument { BookingId = bookingId, Kind = "IdentityDocument", StorageKey = "test/identity.jpg",
                MediaType = "image/jpeg", ContentHash = new byte[32], CreatedAtUtc = DateTime.UtcNow, IsStored = true });
            await db.SaveChangesAsync();
        }
        await using var app = CreateFactory(connection).WithWebHostBuilder(builder =>
        {
            builder.ConfigureAppConfiguration((_, cfg) => cfg.AddInMemoryCollection(new Dictionary<string, string?> { ["BookingReturns:Enabled"] = "true", ["BookingDocuments:Enabled"] = "true", ["ManualPayments:Enabled"] = "true" }));
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<TimeProvider>();
                services.AddSingleton<TimeProvider>(new BookingTestClock(now));
                services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "ReturnAdmin"; o.DefaultChallengeScheme = "ReturnAdmin"; })
                    .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("ReturnAdmin", _ => { });
            });
        });
        using var admin = Client(app);
        await using var staffApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "ReturnStaff"; o.DefaultChallengeScheme = "ReturnStaff"; })
                .AddScheme<AuthenticationSchemeOptions, BookingStaffTestHandler>("ReturnStaff", _ => { })));
        using var staff = Client(staffApp);
        await using var grantedApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "ReturnPage"; o.DefaultChallengeScheme = "ReturnPage"; })
                .AddScheme<AuthenticationSchemeOptions, PageGuardHandler>("ReturnPage", _ => { })));
        using var grantedStaff = Client(grantedApp); using var grantedManager = Client(grantedApp);
        grantedStaff.DefaultRequestHeaders.Add("X-Test-Role", "Staff"); grantedStaff.DefaultRequestHeaders.Add("X-Test-Permission", AdminIdentityServices.ManageOrders);
        grantedManager.DefaultRequestHeaders.Add("X-Test-Role", "Manager"); grantedManager.DefaultRequestHeaders.Add("X-Test-Permission", AdminIdentityServices.ManageOrders);
        string assetCode;
        await using (var db = new SangRentalDbContext(options)) assetCode = await db.Set<PhysicalVehicle>().Where(x => x.Id == vehicleId).Select(x => x.AssetCode).SingleAsync();
        async Task<bool> FilterContains(string state)
        {
            var result = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/fleet/vehicles?statuses={state}&search={Uri.EscapeDataString(assetCode)}");
            return result.EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == vehicleId);
        }
        Check(await FilterContains("ReturnDueSoon") && !await FilterContains("Rented"), "Upcoming return filter matches displayed status");
        Check((await grantedStaff.GetAsync($"/api/admin/bookings/{bookingId}")).StatusCode == HttpStatusCode.OK, "Granted staff can view booking");
        Check((await grantedManager.GetAsync($"/api/admin/bookings/{bookingId}")).StatusCode == HttpStatusCode.OK, "Granted manager can view booking");
        Check((await grantedStaff.PostAsync($"/api/admin/bookings/{bookingId}/confirm-payment", new ByteArrayContent([]))).StatusCode == HttpStatusCode.BadRequest, "Orders grant requires CSRF to confirm payment");
        Check((await grantedStaff.GetAsync($"/api/admin/bookings/{bookingId}/documents/")).StatusCode == HttpStatusCode.OK, "Orders grant can list private documents");

        var reference = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/bookings/{bookingId}");
        var rentalSearch = "/api/admin/rentals?search=" + Uri.EscapeDataString(reference.GetProperty("paymentReference").GetString()!);
        Check((await staff.GetAsync("/api/admin/rentals")).StatusCode == HttpStatusCode.Forbidden, "Staff cannot view rentals");
        var activeRentals = await admin.GetFromJsonAsync<JsonElement>(rentalSearch);
        Check(activeRentals.GetProperty("items").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == bookingId), "Confirmed started rental is listed");
        Check((await staff.GetAsync("/api/admin/dashboard/schedule")).StatusCode == HttpStatusCode.Forbidden, "Dashboard schedule requires admin");
        Check((await staff.GetAsync("/api/admin/dashboard/top-rented-models")).StatusCode == HttpStatusCode.Forbidden, "Top rented models require admin");
        var topModels = await admin.GetFromJsonAsync<JsonElement>("/api/admin/dashboard/top-rented-models");
        var topItems = topModels.GetProperty("items").EnumerateArray().ToArray();
        Check(topModels.GetProperty("total").GetInt32() >= 1 && topItems.Length <= 5 && topItems.Zip(topItems.Skip(1)).All(pair => pair.First.GetProperty("rentals").GetInt32() >= pair.Second.GetProperty("rentals").GetInt32()), "Top rented models count and rank confirmed monthly rentals");
        await using (var db = new SangRentalDbContext(options))
        {
            var modelId = await db.Set<BookingHold>().Where(x => x.Id == holdId).Select(x => x.VehicleModelId).SingleAsync();
            var fixtureModel = topItems.FirstOrDefault(x => x.GetProperty("modelId").GetGuid() == modelId);
            if (fixtureModel.ValueKind != JsonValueKind.Undefined)
            {
                var imageId = await db.Set<VehicleModelImage>().Where(x => x.VehicleModelId == modelId && x.IsPrimary && x.RetiredAtUtc == null).Select(x => x.Id).SingleAsync();
                Check(fixtureModel.GetProperty("imageId").GetGuid() == imageId, "Top rented model includes primary image");
            }
            Check(topItems.All(x => x.TryGetProperty("imageId", out _)), "Top rented models include optional image field");
        }
        var schedule = await admin.GetFromJsonAsync<JsonElement>("/api/admin/dashboard/schedule");
        Check(schedule.GetProperty("deliveryItems").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == bookingId), "Dashboard includes today's scheduled delivery");
        Check(schedule.GetProperty("dueItems").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == bookingId), "Dashboard includes return due within 24 hours");
        await using (var db = new SangRentalDbContext(options))
        {
            var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId);
            hold.ReturnUtc = now.UtcDateTime.AddSeconds(-1);
            await db.SaveChangesAsync();
        }
        var overdueSchedule = await admin.GetFromJsonAsync<JsonElement>("/api/admin/dashboard/schedule");
        Check(overdueSchedule.GetProperty("lateItems").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == bookingId), "Dashboard alerts on overdue rental");
        Check(await FilterContains("Rented") && !await FilterContains("ReturnDueSoon"), "Rental filter includes overdue vehicle");
        using var staffReturn = await staff.PostAsync($"/api/admin/bookings/{bookingId}/return", new ByteArrayContent([]));
        Check(staffReturn.StatusCode == HttpStatusCode.Forbidden, "Staff cannot confirm vehicle return");
        using var missingCsrf = await admin.PostAsync($"/api/admin/bookings/{bookingId}/return", new ByteArrayContent([]));
        Check(missingCsrf.StatusCode == HttpStatusCode.BadRequest, "Return requires CSRF");
        Check((await staff.GetAsync("/api/admin/fleet/vehicles/return-inspection-count")).StatusCode == HttpStatusCode.Forbidden, "Inspection count requires fleet access");
        step = "concurrent return";
        var path = $"/api/admin/bookings/{bookingId}/return";
        var statuses = await Task.WhenAll(SendAsync(grantedStaff, HttpMethod.Post, path, null), SendAsync(grantedManager, HttpMethod.Post, path, null));
        Check(statuses.All(x => x.StatusCode == HttpStatusCode.NoContent), "Granted staff and manager concurrent returns are idempotent");
        foreach (var response in statuses) response.Dispose();
        using var repeat = await SendAsync(grantedStaff, HttpMethod.Post, path, null);
        Check(repeat.StatusCode == HttpStatusCode.NoContent, "Granted staff return replay is idempotent");
        var returnedRentals = await admin.GetFromJsonAsync<JsonElement>(rentalSearch);
        Check(!returnedRentals.GetProperty("items").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == bookingId), "Returned rental is excluded");
        var afterReturnSchedule = await admin.GetFromJsonAsync<JsonElement>("/api/admin/dashboard/schedule");
        Check(!afterReturnSchedule.GetProperty("dueItems").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == bookingId), "Dashboard excludes returned booking from due alerts");
        await using (var db = new SangRentalDbContext(options))
        {
            var audit = await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "VehicleReturned").ToListAsync();
            Check(audit.Count == 1 && audit[0].OccurredAtUtc == now.UtcDateTime, "One return audit event is recorded");
            Check((await db.Set<PhysicalVehicle>().SingleAsync(x => x.Id == vehicleId)).OperationalStatus == "ReturnInspection", "Returned vehicle requires inspection");
            Check((await db.Set<BookingDocument>().SingleAsync(x => x.BookingId == bookingId)).DeleteAfterUtc == now.UtcDateTime.AddDays(60), "Document expiry follows actual return");
            Check(await db.Set<VehicleOperationalStatusHistory>().CountAsync(x => x.PhysicalVehicleId == vehicleId && x.NewStatus == "ReturnInspection") == 1, "One vehicle history entry is recorded");
        }
        async Task VerifyInspectionCount()
        {
            var response = await admin.GetFromJsonAsync<JsonElement>("/api/admin/fleet/vehicles/return-inspection-count");
            await using var db = new SangRentalDbContext(options);
            var expected = await db.Set<PhysicalVehicle>().CountAsync(x => x.RecordLifecycle == "Active" && x.OperationalStatus == "ReturnInspection");
            Check(response.GetProperty("count").GetInt32() == expected, "Inspection badge counts all active vehicles awaiting inspection");
        }
        await VerifyInspectionCount();
        Check(await FilterContains("ReturnInspection"), "Return inspection filter includes returned fixture");
        var vehiclePath = $"/api/admin/fleet/vehicles/{vehicleId}";
        var vehicle = await admin.GetFromJsonAsync<JsonElement>(vehiclePath);
        using (var inspected = await SendAsync(admin, HttpMethod.Post, vehiclePath + "/return-inspection", new { raincoat = true, phoneHolder = true, brakes = true, waterproofBag = true }, vehicle.GetProperty("rowVersion").GetString()))
            Check(inspected.StatusCode == HttpStatusCode.NoContent, "Returned vehicle can complete inspection");
        await VerifyInspectionCount();
        Check(!await FilterContains("ReturnInspection") && await FilterContains("Ready"), "Inspected vehicle leaves inspection filter and appears ready");
        foreach (var (lifecycle, operation, filter) in new[] { ("Active", "Maintenance", "Maintenance"), ("Draft", "PendingInspection", "Draft"), ("Retired", "Ready", "Retired") })
        {
            await using (var db = new SangRentalDbContext(options))
            {
                var fixture = await db.Set<PhysicalVehicle>().SingleAsync(x => x.Id == vehicleId);
                fixture.RecordLifecycle = lifecycle; fixture.OperationalStatus = operation;
                await db.SaveChangesAsync();
            }
            Check(await FilterContains(filter) && !await FilterContains("ReturnInspection"), $"Fleet filter matches {filter} fixture");
        }
        Console.WriteLine("PASS booking return SQL, CSRF, concurrency, audit and retention checks.");
    }
}
