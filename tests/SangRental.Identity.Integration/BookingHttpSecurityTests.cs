extern alias ApiHost;
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using System.Security.Claims;
using System.Text.Encodings.Web;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyBookingHttpSecurityAsync()
    {
        await using var factory = CreateFactory("Server=127.0.0.1,1436;Database=unused;Integrated Security=true;TrustServerCertificate=true")
            .WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(
                new Dictionary<string, string?> { ["Booking:Enabled"] = "false", ["SePay:WebhookEnabled"] = "true",
                    ["SePay:WebhookApiKey"] = "synthetic-webhook-key", ["SePay:AccountNumber"] = "TESTACCOUNT" })));
        using var client = Client(factory);
        var payload = new { id = 1, accountNumber = "TESTACCOUNT", code = "SRTEST", transferType = "in", transferAmount = 100000 };
        using var anonymous = await client.PostAsJsonAsync("/api/payments/webhooks/sepay", payload);
        Check(anonymous.StatusCode == HttpStatusCode.Unauthorized, "Webhook rejects missing authentication");
        client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "Apikey incorrect");
        using var wrong = await client.PostAsJsonAsync("/api/payments/webhooks/sepay", payload);
        Check(wrong.StatusCode == HttpStatusCode.Unauthorized, "Webhook rejects incorrect authentication");
        client.DefaultRequestHeaders.Remove("Authorization");
        client.DefaultRequestHeaders.TryAddWithoutValidation("Authorization", "Apikey synthetic-webhook-key");
        using var invalid = await client.PostAsJsonAsync("/api/payments/webhooks/sepay", new { id = 0, transferAmount = 100000 });
        Check(invalid.StatusCode == HttpStatusCode.BadRequest, "Webhook rejects invalid transaction before SQL");
        using var feesRead = await client.GetAsync("/api/admin/delivery-fees");
        Check(feesRead.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous delivery fee read is forbidden");
        using var feesWrite = await client.PutAsJsonAsync("/api/admin/delivery-fees", new { bands = Array.Empty<object>(), version = (string?)null });
        Check(feesWrite.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous delivery fee write is forbidden");
        using var reconciliations = await client.GetAsync("/api/admin/payment-reconciliations");
        Check(reconciliations.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous reconciliation list is forbidden");
        using var history = await client.GetAsync("/api/admin/payment-reconciliations/1/history");
        using var historyWrite = await client.PostAsJsonAsync("/api/admin/payment-reconciliations/1/history", new { requestId = Guid.NewGuid(), expectedSequence = 0, status = "InProgress", note = "test" });
        Check(history.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden
            && historyWrite.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous reconciliation history access is forbidden");
        using var bookings = await client.GetAsync("/api/admin/bookings");
        Check(bookings.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous booking list is forbidden");
        using var unknownEmails = await client.GetAsync("/api/admin/notification-reconciliations");
        using var unknownEmailWrite = await client.PostAsJsonAsync($"/api/admin/notification-reconciliations/{Guid.NewGuid()}", new { requestId = Guid.NewGuid(), version = "", providerAccepted = false, reason = "test" });
        Check(unknownEmails.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden
            && unknownEmailWrite.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous notification reconciliation is forbidden");
        using var brevoRead = await client.GetAsync("/api/admin/system-settings/brevo-key");
        using var brevoWrite = await client.PutAsJsonAsync("/api/admin/system-settings/brevo-key", new { apiKey = "synthetic-key", version = (string?)null });
        Check(brevoRead.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden
            && brevoWrite.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous Brevo key access is forbidden");
        using var anonymousTestMail = await client.PostAsJsonAsync("/api/admin/system-settings/brevo/test", new { requestId = Guid.NewGuid(), recipient = "test@example.test" });
        Check(anonymousTestMail.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous test mail is forbidden");
        using var disabled = await client.PostAsJsonAsync("/api/bookings", new { requestId = Guid.NewGuid(), modelCode = "test", customerName = "Test",
            phone = "0900000000", pickupLocation = "Store", returnLocation = "Store", pickup = DateTimeOffset.UtcNow.AddDays(1),
            @return = DateTimeOffset.UtcNow.AddDays(2), paymentChoice = "Full", voucherCodes = Array.Empty<string>() });
        Check(disabled.StatusCode == HttpStatusCode.ServiceUnavailable, "Booking is disabled by default");
        await using var enabledFactory = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["Booking:Enabled"] = "true", ["SePay:BankCode"] = "TESTBANK" })));
        using var enabledClient = Client(enabledFactory);
        foreach (var email in new[] { "", "not-an-email" })
        {
            using var invalidEmail = await enabledClient.PostAsJsonAsync("/api/bookings", new { requestId = Guid.NewGuid(), modelCode = "test", customerName = "Test",
                phone = "0900000000", email, pickupLocation = "Store", returnLocation = "Store", pickup = DateTimeOffset.UtcNow.AddDays(1),
                @return = DateTimeOffset.UtcNow.AddDays(2), paymentChoice = "Full", voucherCodes = Array.Empty<string>() });
            Check(invalidEmail.StatusCode == HttpStatusCode.BadRequest, "Booking rejects invalid email before SQL");
        }
        await using var staffFactory = factory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddAuthentication(options => { options.DefaultAuthenticateScheme = "BookingStaffTest"; options.DefaultChallengeScheme = "BookingStaffTest"; })
                .AddScheme<AuthenticationSchemeOptions, BookingStaffTestHandler>("BookingStaffTest", _ => { })));
        using var staff = Client(staffFactory);
        using var staffBookings = await staff.GetAsync("/api/admin/bookings");
        using var staffPayments = await staff.GetAsync("/api/admin/payment-reconciliations");
        using var staffHistory = await staff.GetAsync("/api/admin/payment-reconciliations/1/history");
        using var staffHistoryWrite = await staff.PostAsJsonAsync("/api/admin/payment-reconciliations/1/history", new { requestId = Guid.NewGuid(), expectedSequence = 0, status = "InProgress", note = "test" });
        using var staffFees = await staff.PutAsJsonAsync("/api/admin/delivery-fees", new { bands = Array.Empty<object>(), version = (string?)null });
        using var staffBrevo = await staff.PutAsJsonAsync("/api/admin/system-settings/brevo-key", new { apiKey = "synthetic-key", version = (string?)null });
        using var staffTestMail = await staff.PostAsJsonAsync("/api/admin/system-settings/brevo/test", new { requestId = Guid.NewGuid(), recipient = "test@example.test" });
        Check(staffTestMail.StatusCode == HttpStatusCode.Forbidden, "Staff test mail is forbidden");
        using var staffNotifications = await staff.GetAsync("/api/admin/notification-reconciliations");
        using var staffNotificationWrite = await staff.PostAsJsonAsync($"/api/admin/notification-reconciliations/{Guid.NewGuid()}", new { requestId = Guid.NewGuid(), version = "", providerAccepted = false, reason = "test" });
        Check(staffBookings.StatusCode == HttpStatusCode.Forbidden && staffPayments.StatusCode == HttpStatusCode.Forbidden
            && staffHistory.StatusCode == HttpStatusCode.Forbidden && staffHistoryWrite.StatusCode == HttpStatusCode.Forbidden
            && staffFees.StatusCode == HttpStatusCode.Forbidden && staffBrevo.StatusCode == HttpStatusCode.Forbidden
            && staffNotifications.StatusCode == HttpStatusCode.Forbidden && staffNotificationWrite.StatusCode == HttpStatusCode.Forbidden, "Staff cannot access admin booking, reconciliation or settings");
        var secretPath = Path.Combine(Path.GetTempPath(), "sangrental-brevo-http-" + Guid.NewGuid().ToString("N"), "secrets.json");
        await using var adminFactory = factory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
        {
            services.AddSingleton(new DevelopmentBrevoSecretStore(new BrevoTestEnvironment(), secretPath));
            services.AddAuthentication(options => { options.DefaultAuthenticateScheme = "BrevoAdminTest"; options.DefaultChallengeScheme = "BrevoAdminTest"; })
                .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("BrevoAdminTest", _ => { });
        }));
        using var admin = Client(adminFactory);
        var status = await admin.GetFromJsonAsync<System.Text.Json.JsonElement>("/api/admin/system-settings/brevo-key");
        Check(!status.GetProperty("configured").GetBoolean() && status.GetProperty("version").ValueKind == System.Text.Json.JsonValueKind.Null,
            "Admin status contains no secret");
        using var noCsrf = await admin.PutAsJsonAsync("/api/admin/system-settings/brevo-key", new { apiKey = "synthetic-key", version = (string?)null });
        Check(noCsrf.StatusCode == HttpStatusCode.BadRequest && !File.Exists(secretPath), "Brevo write without CSRF is rejected");
        using var noTestCsrf = await admin.PostAsJsonAsync("/api/admin/system-settings/brevo/test", new { requestId = Guid.NewGuid(), recipient = "test@example.test" });
        using var noSettingsCsrf = await admin.PutAsJsonAsync("/api/admin/system-settings/brevo", new { apiKey = "synthetic-key", senderEmail = "test@example.test", senderName = "Test", version = (string?)null });
        Check(noTestCsrf.StatusCode == HttpStatusCode.BadRequest && noSettingsCsrf.StatusCode == HttpStatusCode.BadRequest, "Brevo settings and test email require CSRF");
        using var noNotificationCsrf = await admin.PostAsJsonAsync($"/api/admin/notification-reconciliations/{Guid.NewGuid()}", new { requestId = Guid.NewGuid(), version = "", providerAccepted = false, reason = "test" });
        Check(noNotificationCsrf.StatusCode == HttpStatusCode.BadRequest, "Notification reconciliation requires CSRF");
        Console.WriteLine("PASS booking and webhook HTTP security checks (no SQL).");
    }

    private sealed class BookingStaffTestHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Guid.Empty.ToString()), new Claim(ClaimTypes.Role, "Staff")], Scheme.Name);
            return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name)));
        }
    }
}
