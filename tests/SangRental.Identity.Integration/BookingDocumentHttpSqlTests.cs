using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Media;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyBookingDocumentHttpSqlAsync(string connection, DbContextOptions<SangRentalDbContext> options, Guid bookingId)
    {
        step = "document HTTP SQL";
        var directory = Path.GetFullPath("artifacts/booking-document-tests/" + Guid.NewGuid().ToString("N"));
        var storage = new LocalMediaStorage(Options.Create(new MediaOptions { RootPath = directory }), new MediaEnvironment(), new EphemeralDataProtectionProvider(), TimeProvider.System);
        await using var app = CreateFactory(connection).WithWebHostBuilder(builder =>
        {
            builder.ConfigureAppConfiguration((_, cfg) => cfg.AddInMemoryCollection(new Dictionary<string, string?>
                { ["BookingDocuments:Enabled"] = "true", ["BookingDocuments:RetentionEnabled"] = "true", ["Media:Enabled"] = "true" }));
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IMediaStorage>(); services.AddSingleton<IMediaStorage>(storage);
                foreach (var descriptor in services.Where(x => x.ServiceType == typeof(IHostedService) && x.ImplementationType == typeof(BookingDocumentRetentionWorker)).ToArray()) services.Remove(descriptor);
            });
        });
        try
        {
            using var customer = Client(app);
            using var scope = app.Services.CreateScope();
            var token = scope.ServiceProvider.GetRequiredService<BookingDocumentUploadToken>().Issue(bookingId, DateTimeOffset.UtcNow.AddMinutes(5));
            customer.DefaultRequestHeaders.Add("X-Booking-Document-Token", token);
            using var content = new MultipartFormDataContent();
            content.Add(new ByteArrayContent(TestImage()), "identity", "identity.png");
            content.Add(new ByteArrayContent(TestImage()), "license", "license.png");
            using var upload = await customer.PostAsync($"/api/bookings/{bookingId}/documents", content);
            Check(upload.StatusCode == HttpStatusCode.NoContent, "HTTP upload accepts two valid images");
            using var anonymousList = await customer.GetAsync($"/api/admin/bookings/{bookingId}/documents/");
            Check(anonymousList.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous cannot list documents");
            await using var adminApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "DocumentAdmin"; o.DefaultChallengeScheme = "DocumentAdmin"; })
                    .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("DocumentAdmin", _ => { })));
            using var admin = Client(adminApp);
            var list = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/bookings/{bookingId}/documents/");
            Check(list.GetArrayLength() == 2, "Admin sees both document records");
            foreach (var item in list.EnumerateArray())
            {
                using var read = await admin.GetAsync($"/api/admin/bookings/{bookingId}/documents/{item.GetProperty("id").GetGuid()}");
                Check(read.StatusCode == HttpStatusCode.OK && (await read.Content.ReadAsByteArrayAsync()).SequenceEqual(TestImage()), "Admin reads original document bytes");
            }
            await using var grantedApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "DocumentPage"; o.DefaultChallengeScheme = "DocumentPage"; })
                    .AddScheme<AuthenticationSchemeOptions, PageGuardHandler>("DocumentPage", _ => { })));
            foreach (var role in new[] { "Staff", "Manager" })
            {
                using var granted = Client(grantedApp);
                granted.DefaultRequestHeaders.Add("X-Test-Role", role);
                granted.DefaultRequestHeaders.Add("X-Test-Permission", AdminIdentityServices.ManageOrders);
                var staffList = await granted.GetFromJsonAsync<JsonElement>($"/api/admin/bookings/{bookingId}/documents/");
                Check(staffList.GetArrayLength() == 2, $"{role} with orders permission can list documents");
                foreach (var item in staffList.EnumerateArray())
                {
                    using var read = await granted.GetAsync($"/api/admin/bookings/{bookingId}/documents/{item.GetProperty("id").GetGuid()}");
                    Check(read.StatusCode == HttpStatusCode.OK && (await read.Content.ReadAsByteArrayAsync()).SequenceEqual(TestImage()), $"{role} with orders permission can read document");
                }
                using var unrelated = Client(grantedApp);
                unrelated.DefaultRequestHeaders.Add("X-Test-Role", role);
                unrelated.DefaultRequestHeaders.Add("X-Test-Permission", AdminIdentityServices.ViewInquiries);
                Check((await unrelated.GetAsync($"/api/admin/bookings/{bookingId}/documents/")).StatusCode == HttpStatusCode.Forbidden, $"{role} without orders permission cannot list documents");
            }
            await using var verify = new SangRentalDbContext(options);
            Check(await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "PrivateDocumentViewed") == 6, "Admin and granted staff document views are audited");
            Console.WriteLine("PASS booking document HTTP upload, authorization and audit SQL checks.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            var keys = await db.Set<BookingDocument>().AsNoTracking().Where(x => x.BookingId == bookingId).Select(x => x.StorageKey).ToListAsync();
            foreach (var key in keys) await storage.DeletePrivateCustomerDocumentAsync(key);
            await db.Set<BookingDocument>().Where(x => x.BookingId == bookingId).ExecuteDeleteAsync();
        }
    }
}
