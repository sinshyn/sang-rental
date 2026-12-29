using System.Net;
using System.Net.Http.Json;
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
    private static async Task VerifyBookingCancelAsync(string connection, DbContextOptions<SangRentalDbContext> options,
        Guid bookingId, Guid holdId, Guid vehicleId, DateTimeOffset start, bool returnRace, bool paymentRace)
    {
        step = "cancel authorization and confirmation";
        if (!paymentRace) await using (var db = new SangRentalDbContext(options))
        {
            (await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId)).Status = "Confirmed";
            if (!returnRace) db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "ManualPaymentConfirmed", ActorReference = "cancel-test", OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync();
        }
        await using var app = CreateFactory(connection).WithWebHostBuilder(builder =>
        {
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?> { ["BookingReturns:Enabled"] = "true", ["ManualPayments:Enabled"] = "true", ["Notifications:BookingEmailsEnabled"] = "false" }));
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<TimeProvider>();
                services.AddSingleton<TimeProvider>(paymentRace ? TimeProvider.System : new BookingTestClock(start.AddMinutes(1)));
                services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "CancelAdmin"; o.DefaultChallengeScheme = "CancelAdmin"; })
                    .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("CancelAdmin", _ => { });
            });
        });
        await using var staffApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "CancelStaff"; o.DefaultChallengeScheme = "CancelStaff"; })
                .AddScheme<AuthenticationSchemeOptions, BookingStaffTestHandler>("CancelStaff", _ => { })));
        using var admin = Client(app); using var staff = Client(staffApp);
        await using var grantedApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "CancelPage"; o.DefaultChallengeScheme = "CancelPage"; })
                .AddScheme<AuthenticationSchemeOptions, PageGuardHandler>("CancelPage", _ => { })));
        using var grantedStaff = Client(grantedApp);
        grantedStaff.DefaultRequestHeaders.Add("X-Test-Role", "Staff");
        grantedStaff.DefaultRequestHeaders.Add("X-Test-Permission", AdminIdentityServices.ManageOrders);
        var path = $"/api/admin/bookings/{bookingId}/cancel";
        using var denied = await SendAsync(staff, HttpMethod.Post, path, new { vehicleNotHandedOver = true });
        Check(denied.StatusCode == HttpStatusCode.Forbidden, "Staff cannot cancel booking");
        using var noCsrf = await admin.PostAsJsonAsync(path, new { vehicleNotHandedOver = true });
        Check(noCsrf.StatusCode == HttpStatusCode.BadRequest, "Cancel requires CSRF");
        using var noConfirmation = await SendAsync(admin, HttpMethod.Post, path, new { vehicleNotHandedOver = false });
        Check(noConfirmation.StatusCode == HttpStatusCode.BadRequest, "Cancel requires confirmation vehicle not handed over");
        if (!paymentRace && !returnRace)
        {
            var handoverEventId = Guid.NewGuid();
            await using (var setup = new SangRentalDbContext(options))
            {
                setup.Add(new CatalogFleetAuditEvent { Id = handoverEventId, EntityType = "Booking", EntityId = bookingId, ActionCode = "VehicleHandedOver", ActorReference = "handover-test", OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
                await setup.SaveChangesAsync();
            }
            try
            {
                using var afterHandover = await SendAsync(admin, HttpMethod.Post, path, new { vehicleNotHandedOver = true });
                Check(afterHandover.StatusCode == HttpStatusCode.Conflict, "Cancellation is rejected after handover despite client confirmation");
                await using var check = new SangRentalDbContext(options);
                var reference = await check.Set<Booking>().Where(x => x.Id == bookingId).Select(x => x.PaymentReference).SingleAsync();
                var list = await admin.GetFromJsonAsync<System.Text.Json.JsonElement>($"/api/admin/bookings?status=Handover&orderCode={Uri.EscapeDataString(reference)}");
                Check(list.GetProperty("items").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == bookingId && x.GetProperty("handedOver").GetBoolean()), "Handover list includes recorded handover");
                var confirmedList = await admin.GetFromJsonAsync<System.Text.Json.JsonElement>($"/api/admin/bookings?status=Confirmed&orderCode={Uri.EscapeDataString(reference)}");
                Check(!confirmedList.GetProperty("items").EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == bookingId), "Handed-over booking is excluded from confirmed filter");
            }
            finally
            {
                await using var cleanup = new SangRentalDbContext(options);
                await cleanup.Set<CatalogFleetAuditEvent>().Where(x => x.Id == handoverEventId && x.EntityId == bookingId && x.ActorReference == "handover-test").ExecuteDeleteAsync();
            }
        }
        if (paymentRace)
        {
            step = "concurrent cancel and payment";
            using var secondAdmin = Client(app);
            var competing = await Task.WhenAll(SendAsync(admin, HttpMethod.Post, path, new { vehicleNotHandedOver = true }),
                SendAsync(secondAdmin, HttpMethod.Post, $"/api/admin/bookings/{bookingId}/confirm-payment", null));
            Check(competing[0].StatusCode == HttpStatusCode.NoContent && competing[1].StatusCode is HttpStatusCode.NoContent or HttpStatusCode.Conflict, "Cancel and payment serialize correctly");
            var paymentSucceeded = competing[1].StatusCode == HttpStatusCode.NoContent;
            foreach (var response in competing) response.Dispose();
            await using var check = new SangRentalDbContext(options);
            Check((await check.Set<BookingHold>().SingleAsync(x => x.Id == holdId)).Status == "Cancelled", "Payment cannot reactivate a cancelled booking");
            var payments = await check.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "ManualPaymentConfirmed");
            Check(payments == (paymentSucceeded ? 1 : 0), "Confirmed payment history is retained exactly once");
            Check(await check.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "BookingCancelled") == 1, "Cancellation audited exactly once");
            Console.WriteLine("PASS cancel versus payment concurrency and payment history checks.");
            return;
        }
        if (returnRace)
        {
            step = "concurrent cancel and return";
            using var secondAdmin = Client(app);
            var competing = await Task.WhenAll(SendAsync(admin, HttpMethod.Post, path, new { vehicleNotHandedOver = true }),
                SendAsync(secondAdmin, HttpMethod.Post, $"/api/admin/bookings/{bookingId}/return", null));
            Check(competing.Count(x => x.StatusCode == HttpStatusCode.NoContent) == 1 && competing.Count(x => x.StatusCode == HttpStatusCode.Conflict) == 1, "Only cancellation or return may succeed");
            foreach (var response in competing) response.Dispose();
            await using var check = new SangRentalDbContext(options);
            var cancelled = await check.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "BookingCancelled");
            var returned = await check.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "VehicleReturned");
            Check(cancelled + returned == 1, "Only one terminal event is recorded");
            Console.WriteLine("PASS cancel versus return concurrency and audit checks.");
            return;
        }
        step = "concurrent cancellation";
        var responses = await Task.WhenAll(SendAsync(grantedStaff, HttpMethod.Post, path, new { vehicleNotHandedOver = true }),
            SendAsync(admin, HttpMethod.Post, path, new { vehicleNotHandedOver = true }));
        Check(responses.All(x => x.StatusCode == HttpStatusCode.NoContent), "Concurrent cancellation by granted staff and admin is idempotent");
        foreach (var response in responses) response.Dispose();
        await using (var db = new SangRentalDbContext(options))
        {
            Check((await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId)).Status == "Cancelled", "Booking is cancelled");
            Check(await db.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "BookingCancelled") == 1, "One cancellation audit event");
            Check(await db.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "ManualPaymentConfirmed" && x.ActorReference == "cancel-test") == 1, "Existing payment history is preserved");
            Check((await db.Set<PhysicalVehicle>().SingleAsync(x => x.Id == vehicleId)).OperationalStatus == "Ready", "Cancellation does not alter vehicle condition");
            var inventory = new BookingInventoryService(db, TimeProvider.System);
            var replacement = await inventory.HoldAsync((await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId)).VehicleModelId, start, start.AddHours(2), CancellationToken.None);
            Check(replacement?.PhysicalVehicleId == vehicleId, "Cancelled allocation is released");
        }
        Console.WriteLine("PASS booking cancel authorization, CSRF, concurrency, audit and inventory checks.");
    }
}
