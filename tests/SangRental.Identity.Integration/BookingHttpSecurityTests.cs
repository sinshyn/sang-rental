extern alias ApiHost;
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using System.Security.Claims;
using System.Text.Encodings.Web;
using System.Security.Cryptography;
using System.Text;
using SangRental.Infrastructure.Security;
using SangRental.Infrastructure.Persistence;
using Microsoft.Extensions.Hosting;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyBookingHttpSecurityAsync()
    {
        await using var factory = CreateFactory("Server=127.0.0.1,1436;Database=unused;Integrated Security=true;TrustServerCertificate=true")
            .WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(
                new Dictionary<string, string?> { ["Booking:Enabled"] = "false", ["SePay:WebhookEnabled"] = "true", ["SePay:WebhookAuthMode"] = "ApiKey",
                    ["SePay:WebhookApiKey"] = "synthetic-webhook-key", ["SePay:AccountNumber"] = "TESTACCOUNT" })));
        using var client = Client(factory);
        using (var resume = new HttpRequestMessage(HttpMethod.Post, "/api/bookings/resume"))
        {
            resume.Headers.Add("X-Booking-Resume", "invalid-token");
            using var rejected = await client.SendAsync(resume);
            Check(rejected.StatusCode == HttpStatusCode.Unauthorized, "Booking resume rejects an invalid capability");
        }
        using (var resume = new HttpRequestMessage(HttpMethod.Post, "/api/bookings/resume"))
        {
            var protection = factory.Services.GetRequiredService<IDataProtectionProvider>();
            var token = protection.CreateProtector("SangRental.BookingResume.v1").ToTimeLimitedDataProtector().Protect($"{Guid.NewGuid()}|{Guid.NewGuid()}", TimeSpan.FromMinutes(5));
            resume.Headers.Add("X-Booking-Resume", token);
            using var rejected = await client.SendAsync(resume);
            Check(rejected.StatusCode == HttpStatusCode.Unauthorized, "Customer booking resume requires its owner session");
        }
        await using var handoverFactory = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["Handover:Enabled"] = "true", ["Handover:ConfirmationEnabled"] = "true" })));
        using var handoverAnonymous = Client(handoverFactory);
        using var anonymousUnread = await handoverAnonymous.GetAsync("/api/admin/bookings/unread-count");
        Check(anonymousUnread.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous cannot read unread booking count");
        using var anonymousViewed = await handoverAnonymous.PostAsync($"/api/admin/bookings/{Guid.NewGuid()}/viewed", new ByteArrayContent([]));
        Check(anonymousViewed.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous cannot mark a booking viewed");
        using var anonymousListViewed = await handoverAnonymous.PostAsJsonAsync("/api/admin/bookings/list-viewed", new { asOfUtc = DateTimeOffset.UtcNow });
        Check(anonymousListViewed.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous cannot mark the booking list viewed");
        var confirmPath = $"/api/admin/bookings/{Guid.NewGuid()}/handover";
        var invalidHandover = new { contractCode = "TEST", previewHash = new string('A', 64), signatureBase64 = "bad", vehiclePhotoBase64 = "bad", documentsVerified = true, vehicleDelivered = true, customerAccepted = true };
        using var anonymousHandover = await handoverAnonymous.PostAsJsonAsync(confirmPath, invalidHandover);
        Check(anonymousHandover.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous cannot confirm handover");
        foreach (var part in new[] { "receipt", "signature" })
        {
            using var response = await handoverAnonymous.GetAsync($"/api/admin/bookings/{Guid.NewGuid()}/handover/{part}");
            Check(response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous cannot read handover " + part);
        }
        await using var handoverStaffFactory = handoverFactory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "HandoverStaff"; o.DefaultChallengeScheme = "HandoverStaff"; })
                .AddScheme<AuthenticationSchemeOptions, BookingStaffTestHandler>("HandoverStaff", _ => { })));
        using var handoverStaff = Client(handoverStaffFactory);
        using var staffUnread = await handoverStaff.GetAsync("/api/admin/bookings/unread-count");
        Check(staffUnread.StatusCode == HttpStatusCode.Forbidden, "Staff without orders permission cannot read unread booking count");
        using var staffViewed = await handoverStaff.PostAsync($"/api/admin/bookings/{Guid.NewGuid()}/viewed", new ByteArrayContent([]));
        Check(staffViewed.StatusCode == HttpStatusCode.Forbidden, "Staff without orders permission cannot mark a booking viewed");
        using var staffListViewed = await handoverStaff.PostAsJsonAsync("/api/admin/bookings/list-viewed", new { asOfUtc = DateTimeOffset.UtcNow });
        Check(staffListViewed.StatusCode == HttpStatusCode.Forbidden, "Staff without orders permission cannot mark the booking list viewed");
        using var staffReceipt = await handoverStaff.GetAsync($"/api/admin/bookings/{Guid.NewGuid()}/handover/receipt");
        Check(staffReceipt.StatusCode == HttpStatusCode.Forbidden, "Staff cannot read handover receipt");
        using var staffSignature = await handoverStaff.GetAsync($"/api/admin/bookings/{Guid.NewGuid()}/handover/signature");
        Check(staffSignature.StatusCode == HttpStatusCode.Forbidden, "Staff cannot read handover signature");
        using var staffHandover = await SendAsync(handoverStaff, HttpMethod.Post, confirmPath, invalidHandover);
        Check(staffHandover.StatusCode == HttpStatusCode.Forbidden, "Staff cannot confirm handover");
        await using var handoverAdminFactory = handoverFactory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "HandoverAdmin"; o.DefaultChallengeScheme = "HandoverAdmin"; })
                .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("HandoverAdmin", _ => { })));
        using var handoverAdmin = Client(handoverAdminFactory);
        using var viewedNoCsrf = await handoverAdmin.PostAsync($"/api/admin/bookings/{Guid.NewGuid()}/viewed", new ByteArrayContent([]));
        Check(viewedNoCsrf.StatusCode == HttpStatusCode.BadRequest, "Marking a booking viewed requires CSRF");
        using var listViewedNoCsrf = await handoverAdmin.PostAsJsonAsync("/api/admin/bookings/list-viewed", new { asOfUtc = DateTimeOffset.UtcNow });
        Check(listViewedNoCsrf.StatusCode == HttpStatusCode.BadRequest, "Marking the booking list viewed requires CSRF");
        using var handoverNoCsrf = await handoverAdmin.PostAsJsonAsync(confirmPath, invalidHandover);
        Check(handoverNoCsrf.StatusCode == HttpStatusCode.BadRequest, "Handover requires CSRF");
        using var invalidHandoverImage = await SendAsync(handoverAdmin, HttpMethod.Post, confirmPath, invalidHandover);
        Check(invalidHandoverImage.StatusCode == HttpStatusCode.BadRequest, "Handover rejects invalid images before SQL");
        var invalidVideo = new { contractCode = "TEST", previewHash = new string('A', 64), signatureBase64 = Convert.ToBase64String(HandoverTestSignature()), vehicleEvidence = new[] { new { kind = "video", dataBase64 = Convert.ToBase64String(TestImage()) } }, documentsVerified = true, vehicleDelivered = true, customerAccepted = true };
        using var invalidVideoResponse = await SendAsync(handoverAdmin, HttpMethod.Post, confirmPath, invalidVideo);
        Check(invalidVideoResponse.StatusCode == HttpStatusCode.BadRequest, "Handover rejects an image disguised as video before SQL");
        var excessiveEvidence = new { contractCode = "TEST", previewHash = new string('A', 64), signatureBase64 = Convert.ToBase64String(HandoverTestSignature()), vehicleEvidence = Enumerable.Range(0, 6).Select(_ => new { kind = "image", dataBase64 = Convert.ToBase64String(TestImage()) }).ToArray(), documentsVerified = true, vehicleDelivered = true, customerAccepted = true };
        using var excessiveEvidenceResponse = await SendAsync(handoverAdmin, HttpMethod.Post, confirmPath, excessiveEvidence);
        Check(excessiveEvidenceResponse.StatusCode == HttpStatusCode.BadRequest, "Handover rejects more than five evidence files before SQL");
        using var invalidEvidence = await handoverAdmin.GetAsync($"/api/admin/bookings/{Guid.NewGuid()}/handover/other");
        Check(invalidEvidence.StatusCode == HttpStatusCode.NotFound, "Unknown handover evidence is rejected before SQL");
        using var anonymousReturn = await client.PostAsync($"/api/admin/bookings/{Guid.NewGuid()}/return", new ByteArrayContent([]));
        Check(anonymousReturn.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous vehicle return is forbidden");
        using var customerDisabled = await client.PostAsJsonAsync("/api/customer/auth/login", new { username = "test", password = "test" });
        Check(customerDisabled.StatusCode == HttpStatusCode.ServiceUnavailable, "Customer authentication is disabled by default");
        using var customerSession = await client.GetAsync("/api/customer/auth/session");
        Check(customerSession.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous customer session is forbidden");
        using var disabledUpload = await client.PostAsync($"/api/bookings/{Guid.NewGuid()}/documents", new ByteArrayContent([]));
        Check(disabledUpload.StatusCode == HttpStatusCode.ServiceUnavailable, "Document upload is disabled by default");
        await using var uploadFactory = factory.WithWebHostBuilder(builder =>
        {
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?>
                { ["BookingDocuments:Enabled"] = "true", ["BookingDocuments:RetentionEnabled"] = "true", ["Media:Enabled"] = "true" }));
            builder.ConfigureServices(services =>
            {
                foreach (var descriptor in services.Where(x => x.ServiceType == typeof(IHostedService)
                    && x.ImplementationType == typeof(BookingDocumentRetentionWorker)).ToArray()) services.Remove(descriptor);
            });
        });
        using var uploadClient = Client(uploadFactory);
        var uploadBookingId = Guid.NewGuid();
        using var anonymousUpload = await uploadClient.PostAsync($"/api/bookings/{uploadBookingId}/documents", new ByteArrayContent([]));
        Check(anonymousUpload.StatusCode == HttpStatusCode.Unauthorized, "Document upload requires a booking-bound capability");
        using (var scope = uploadFactory.Services.CreateScope())
        {
            var token = scope.ServiceProvider.GetRequiredService<BookingDocumentUploadToken>().Issue(uploadBookingId, DateTimeOffset.UtcNow.AddMinutes(5));
            uploadClient.DefaultRequestHeaders.Add("X-Booking-Document-Token", token);
            using var malformedUpload = await uploadClient.PostAsync($"/api/bookings/{uploadBookingId}/documents", new ByteArrayContent([]));
            Check(malformedUpload.StatusCode == HttpStatusCode.BadRequest, "Document upload rejects non-multipart data before SQL");
            using var wrongBookingUpload = await uploadClient.PostAsync($"/api/bookings/{Guid.NewGuid()}/documents", new ByteArrayContent([]));
            Check(wrongBookingUpload.StatusCode == HttpStatusCode.Unauthorized, "Document upload capability is bound to booking");
            using var duplicateFiles = new MultipartFormDataContent();
            duplicateFiles.Add(new ByteArrayContent(TestImage()), "identity", "fixture.png");
            duplicateFiles.Add(new ByteArrayContent(TestImage()), "identity", "fixture.png");
            using var duplicateUpload = await uploadClient.PostAsync($"/api/bookings/{uploadBookingId}/documents", duplicateFiles);
            Check(duplicateUpload.StatusCode == HttpStatusCode.BadRequest, "Duplicate document kinds are rejected before SQL");
            using var invalidFile = new MultipartFormDataContent();
            invalidFile.Add(new ByteArrayContent([1, 2, 3]), "identity", "fixture.png");
            using var invalidUpload = await uploadClient.PostAsync($"/api/bookings/{uploadBookingId}/documents", invalidFile);
            Check(invalidUpload.StatusCode == HttpStatusCode.BadRequest, "Invalid image bytes are rejected before SQL");
        }
        using var customerHistory = await client.GetAsync("/api/customer/bookings");
        Check(customerHistory.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous booking history is forbidden");
        using var rentalHistory = await client.GetAsync($"/api/admin/fleet/vehicles/{Guid.NewGuid()}/rental-history");
        Check(rentalHistory.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous vehicle rental history is forbidden");
        using var customerDetail = await client.GetAsync($"/api/customer/bookings/{Guid.NewGuid()}");
        Check(customerDetail.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous booking detail is forbidden");
        await using var customerFactory = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["CustomerIdentity:Enabled"] = "true" })));
        using var customerClient = Client(customerFactory);
        using var customerNoCsrf = await customerClient.PostAsJsonAsync("/api/customer/auth/login", new { username = "test", password = "test" });
        Check(customerNoCsrf.StatusCode == HttpStatusCode.BadRequest, "Customer login without CSRF is rejected before SQL");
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
        await using var hmacFactory = factory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["SePay:WebhookAuthMode"] = "HmacSha256", ["SePay:WebhookSecret"] = "synthetic-hmac-secret" })));
        using var hmacClient = Client(hmacFactory);
        async Task<HttpStatusCode> Signed(string body, string signedBody, long timestamp, string secret = "synthetic-hmac-secret")
        {
            var timestampText = timestamp.ToString(System.Globalization.CultureInfo.InvariantCulture);
            var digest = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(timestampText + "." + signedBody));
            using var request = new HttpRequestMessage(HttpMethod.Post, "/api/payments/webhooks/sepay");
            request.Content = new StringContent(body, Encoding.UTF8, "application/json");
            request.Headers.Add("X-SePay-Timestamp", timestampText);
            request.Headers.Add("X-SePay-Signature", "sha256=" + Convert.ToHexStringLower(digest));
            using var response = await hmacClient.SendAsync(request);
            return response.StatusCode;
        }
        const string rawJson = "{ \"id\": 0, \"transferAmount\": 100000, \"note\": \"đặt xe\" }";
        var now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        Check(await Signed(rawJson, rawJson, now) == HttpStatusCode.BadRequest, "Valid HMAC authenticates exact raw UTF-8 body before validation");
        Check(await Signed(rawJson, rawJson + " ", now) == HttpStatusCode.Unauthorized, "HMAC rejects modified body");
        Check(await Signed(rawJson, rawJson, now, "wrong") == HttpStatusCode.Unauthorized, "HMAC rejects wrong secret");
        Check(await Signed(rawJson, rawJson, now - 301) == HttpStatusCode.Unauthorized, "HMAC rejects old timestamp");
        Check(await Signed(rawJson, rawJson, now + 600) == HttpStatusCode.Unauthorized, "HMAC rejects future timestamp");
        using var noSignature = await hmacClient.PostAsync("/api/payments/webhooks/sepay", new StringContent(rawJson, Encoding.UTF8, "application/json"));
        Check(noSignature.StatusCode == HttpStatusCode.Unauthorized, "HMAC rejects missing signature even with API key configured");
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
        using var bookingDetail = await client.GetAsync($"/api/admin/bookings/{Guid.NewGuid()}");
        Check(bookingDetail.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous booking detail is forbidden");
        using var anonymousDocuments = await client.GetAsync($"/api/admin/bookings/{Guid.NewGuid()}/documents/");
        using var anonymousDocumentUpload = await client.PostAsync($"/api/admin/bookings/{Guid.NewGuid()}/documents/", new ByteArrayContent([]));
        Check(anonymousDocumentUpload.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous admin document upload is forbidden");
        using var anonymousDocument = await client.GetAsync($"/api/admin/bookings/{Guid.NewGuid()}/documents/{Guid.NewGuid()}");
        Check(anonymousDocuments.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden
            && anonymousDocument.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous customer document access is forbidden");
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
        await using var customerBookingFactory = enabledFactory.WithWebHostBuilder(builder => builder.ConfigureAppConfiguration((_, config) =>
            config.AddInMemoryCollection(new Dictionary<string, string?> { ["CustomerIdentity:Enabled"] = "true" })));
        using var customerBooking = Client(customerBookingFactory);
        customerBooking.DefaultRequestHeaders.Add("Cookie", "__Host-SangRental.Customer=invalid");
        using var invalidCustomer = await customerBooking.PostAsJsonAsync("/api/bookings", new { requestId = Guid.NewGuid(), modelCode = "test", customerName = "Test",
            phone = "0900000000", email = "test@example.invalid", pickupLocation = "Store", returnLocation = "Store", pickup = DateTimeOffset.UtcNow.AddDays(1),
            @return = DateTimeOffset.UtcNow.AddDays(2), paymentChoice = "Full", voucherCodes = Array.Empty<string>() });
        Check(invalidCustomer.StatusCode == HttpStatusCode.Unauthorized, "Invalid customer cookie cannot create an anonymous booking");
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
        using var staffDocuments = await staff.GetAsync($"/api/admin/bookings/{Guid.NewGuid()}/documents/");
        using var staffDocumentUpload = await staff.PostAsync($"/api/admin/bookings/{Guid.NewGuid()}/documents/", new ByteArrayContent([]));
        Check(staffDocumentUpload.StatusCode == HttpStatusCode.Forbidden, "Staff cannot upload private customer documents");
        using var staffDocument = await staff.GetAsync($"/api/admin/bookings/{Guid.NewGuid()}/documents/{Guid.NewGuid()}");
        Check(staffDocuments.StatusCode == HttpStatusCode.Forbidden && staffDocument.StatusCode == HttpStatusCode.Forbidden,
            "Staff cannot access private customer documents");
        using var staffPayments = await staff.GetAsync("/api/admin/payment-reconciliations");
        using var staffHistory = await staff.GetAsync("/api/admin/payment-reconciliations/1/history");
        using var staffHistoryWrite = await staff.PostAsJsonAsync("/api/admin/payment-reconciliations/1/history", new { requestId = Guid.NewGuid(), expectedSequence = 0, status = "InProgress", note = "test" });
        using var staffFees = await staff.PutAsJsonAsync("/api/admin/delivery-fees", new { bands = Array.Empty<object>(), version = (string?)null });
        using var staffLocations = await staff.PutAsJsonAsync("/api/admin/booking-locations", new { locations = new[] { "Test" }, version = (string?)null });
        Check(staffLocations.StatusCode == HttpStatusCode.Forbidden, "Staff cannot change booking locations");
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
        using var disabledDocuments = await admin.GetAsync($"/api/admin/bookings/{Guid.NewGuid()}/documents/");
        Check(disabledDocuments.StatusCode == HttpStatusCode.ServiceUnavailable, "Customer documents are disabled by default");
        var status = await admin.GetFromJsonAsync<System.Text.Json.JsonElement>("/api/admin/system-settings/brevo-key");
        Check(!status.GetProperty("configured").GetBoolean() && status.GetProperty("version").ValueKind == System.Text.Json.JsonValueKind.Null,
            "Admin status contains no secret");
        using var noCsrf = await admin.PutAsJsonAsync("/api/admin/system-settings/brevo-key", new { apiKey = "synthetic-key", version = (string?)null });
        using var noLocationCsrf = await admin.PutAsJsonAsync("/api/admin/booking-locations", new { locations = new[] { new { name = "Test", fee = 0 } }, version = (string?)null });
        using var noDocumentCsrf = await admin.PostAsync($"/api/admin/bookings/{Guid.NewGuid()}/documents/", new MultipartFormDataContent());
        Check(noDocumentCsrf.StatusCode == HttpStatusCode.BadRequest, "Admin document upload requires CSRF");
        Check(noLocationCsrf.StatusCode == HttpStatusCode.BadRequest, "Booking location update requires CSRF");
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
