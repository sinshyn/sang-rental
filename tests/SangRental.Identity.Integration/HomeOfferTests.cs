using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Application.Media;
using SangRental.Infrastructure.Media;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyHomeOffersSangtestAsync(bool migrate, bool verify)
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
        connection.DataSource = "tcp:127.0.0.1,1436";
        connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using var db = new SangRentalDbContext(options);
        await db.Database.OpenConnectionAsync();
        if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database");
        var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
        Console.WriteLine($"Database: sangtest at 127.0.0.1:1436; pending: {string.Join(", ", pending)}");
        if (migrate && pending.Any(x => x is not ("20261227010000_HomeOfferSettings" or "20261227020000_InquiryImage"))) throw new InvalidOperationException("Unexpected pending migrations");
        if (!migrate && !verify) return;
        if (migrate) await db.Database.MigrateAsync();
        if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
        Console.WriteLine("PASS migration history verified.");
        await using var transaction = await db.Database.BeginTransactionAsync();
        var settings = await db.Set<SystemSettings>().SingleOrDefaultAsync(x => x.Id == 1);
        if (settings is null) { settings = new SystemSettings(); db.Add(settings); }
        settings.OfferOneTitle = "Synthetic offer one";
        settings.OfferTwoTitle = "Synthetic offer two";
        settings.OfferOnePercent = 12.5m;
        settings.OfferTwoPercent = 22m;
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();
        var saved = await db.Set<SystemSettings>().AsNoTracking().SingleAsync(x => x.Id == 1);
        if (saved.OfferOneTitle != "Synthetic offer one" || saved.OfferTwoTitle != "Synthetic offer two" || saved.OfferOnePercent != 12.5m || saved.OfferTwoPercent != 22m) throw new InvalidOperationException("Settings round trip failed");
        db.Attach(saved);
        saved.OfferOnePercent = 30m;
        db.Entry(saved).Property(x => x.RowVersion).OriginalValue = new byte[8];
        try { await db.SaveChangesAsync(); throw new InvalidOperationException("Stale version was accepted"); }
        catch (DbUpdateConcurrencyException) { Console.WriteLine("PASS stale row version rejected."); }
        await transaction.RollbackAsync();
        db.ChangeTracker.Clear();
        if (await db.Set<SystemSettings>().AsNoTracking().AnyAsync(x => x.OfferOneTitle == "Synthetic offer one" || x.OfferTwoTitle == "Synthetic offer two")) throw new InvalidOperationException("Test data remains");
        Console.WriteLine("PASS synthetic offer save/read and transaction rollback; no test data retained.");
        await using var factory = CreateFactory(connection.ConnectionString).WithWebHostBuilder(builder =>
            builder.ConfigureServices(services => { services.RemoveAll<IHostedService>(); services.RemoveAll<IMediaStorage>(); services.AddSingleton<IMediaStorage, InquiryTestStorage>(); services.Configure<MediaOptions>(options => options.Enabled = true); }));
        using var anonymous = Client(factory);
        using var publicResponse = await anonymous.GetAsync("/api/site-settings");
        if (publicResponse.StatusCode != HttpStatusCode.OK) throw new InvalidOperationException("Public settings read failed");
        var publicData = await publicResponse.Content.ReadFromJsonAsync<JsonElement>();
        if (publicData.ValueKind != JsonValueKind.Null && (!publicData.TryGetProperty("offerOnePercent", out _) || !publicData.TryGetProperty("offerTwoPercent", out _))) throw new InvalidOperationException("Settings fields missing from public API");
        using var unauthorized = await anonymous.PutAsJsonAsync("/api/admin/system-settings", new { updateOfferOnePercent = true, offerOnePercent = 12 });
        if (unauthorized.StatusCode is not (HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden)) throw new InvalidOperationException("Anonymous update not rejected");
        await using var staffFactory = factory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddAuthentication(options => { options.DefaultAuthenticateScheme = "OfferStaff"; options.DefaultChallengeScheme = "OfferStaff"; })
                .AddScheme<AuthenticationSchemeOptions, BookingStaffTestHandler>("OfferStaff", _ => { })));
        using var staff = Client(staffFactory);
        using var forbidden = await staff.PutAsJsonAsync("/api/admin/system-settings", new { updateOfferOnePercent = true, offerOnePercent = 12 });
        if (forbidden.StatusCode != HttpStatusCode.Forbidden) throw new InvalidOperationException("Staff update not forbidden");
        await using var adminFactory = factory.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddAuthentication(options => { options.DefaultAuthenticateScheme = "OfferAdmin"; options.DefaultChallengeScheme = "OfferAdmin"; })
                .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("OfferAdmin", _ => { })));
        using var admin = Client(adminFactory);
        using var noCsrf = await admin.PutAsJsonAsync("/api/admin/system-settings", new { updateOfferOnePercent = true, offerOnePercent = 12 });
        if (noCsrf.StatusCode != HttpStatusCode.BadRequest) throw new InvalidOperationException("Missing CSRF not rejected");
        using var csrf = await admin.GetAsync("/auth/csrf");
        var token = (await csrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
        var cookie = csrf.Headers.GetValues("Set-Cookie").Single(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
        using var upload = new HttpRequestMessage(HttpMethod.Post, "/api/admin/system-settings/logo");
        var form = new MultipartFormDataContent(); form.Add(new ByteArrayContent(TestImage()), "upload", "synthetic.png"); upload.Content = form;
        upload.Headers.Add("Cookie", cookie); upload.Headers.Add("X-CSRF-TOKEN", token);
        using var uploaded = await admin.SendAsync(upload);
        if (uploaded.StatusCode != HttpStatusCode.OK) throw new InvalidOperationException($"Image upload failed: {uploaded.StatusCode}");
        var imageUrl = (await uploaded.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("url").GetString();
        using var unpublished = await anonymous.GetAsync(imageUrl);
        if (unpublished.StatusCode != HttpStatusCode.NotFound) throw new InvalidOperationException("Unpublished image is public");
        Console.WriteLine("PASS image upload to in-memory storage and unpublished image access denied; no test image retained.");
        Console.WriteLine("PASS public API read, anonymous/staff authorization and missing CSRF checks.");
    }

    private sealed class InquiryTestStorage : IMediaStorage
    {
        private byte[]? bytes;
        public Task<StoredMedia> SaveNewAsync(PreparedMedia media, CancellationToken ct = default) { bytes = media.Bytes; return Task.FromResult(new StoredMedia("content/2000/01/01/" + Guid.NewGuid().ToString("N") + ".webp", new byte[32], media.MediaType, media.Width, media.Height)); }
        public Task<Stream> OpenCatalogReadAsync(string key, CancellationToken ct = default) => bytes is null ? throw new FileNotFoundException() : Task.FromResult<Stream>(new MemoryStream(bytes));
        public Task<byte[]> ReadPrivateOriginalAsync(string key, CancellationToken ct = default) => throw new NotSupportedException();
        public Task DeleteUncommittedAsync(StoredMedia media, CancellationToken ct = default) => throw new NotSupportedException();
        public Task DeletePrivateCustomerDocumentAsync(string key, CancellationToken ct = default) => throw new NotSupportedException();
        public string ReservePrivateCustomerDocumentKey(MediaPurpose purpose, string extension) => throw new NotSupportedException();
        public Task<StoredMedia> SaveReservedPrivateCustomerDocumentAsync(string key, PreparedMedia media, CancellationToken ct = default) => throw new NotSupportedException();
    }
}
