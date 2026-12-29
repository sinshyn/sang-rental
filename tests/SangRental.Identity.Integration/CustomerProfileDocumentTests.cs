using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Collections.Concurrent;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyCustomerDocumentsAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var fake = new DocumentTestStorage();
        await using var app = CreateFactory(connection.ConnectionString).WithWebHostBuilder(builder => {
            builder.UseSetting("CustomerIdentity:Enabled", "true");
            builder.ConfigureServices(services => { services.RemoveAll<DbContextOptions<CustomerIdentityDbContext>>(); services.AddDbContext<CustomerIdentityDbContext>(options => options.UseSqlServer(connection.ConnectionString)); services.RemoveAll<IMediaStorage>(); services.AddSingleton<IMediaStorage>(fake); services.RemoveAll<IHostedService>(); });
        });
        using var client = Client(app);
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CustomerIdentityDbContext>();
        var manager = scope.ServiceProvider.GetRequiredService<UserManager<CustomerUser>>();
        var name = "documenttest" + Guid.NewGuid().ToString("N");
        var user = new CustomerUser { UserName = name, Email = name + "@example.invalid" };
        var otherName = "documenttest" + Guid.NewGuid().ToString("N");
        var other = new CustomerUser { UserName = otherName, Email = otherName + "@example.invalid" };
        try
        {
            Check((await manager.CreateAsync(user, "ValidPassword1!")).Succeeded, "Document fixture created");
            Check((await client.GetAsync("/api/customer/documents/")).StatusCode == HttpStatusCode.Unauthorized, "Anonymous documents denied");
            Check((await client.GetAsync($"/api/admin/customers/{user.Id}/documents/identity")).StatusCode == HttpStatusCode.Unauthorized, "Anonymous admin document denied");
            var image = new PreparedMedia(TestImage(), ".png", "image/png", 2, 3, MediaPurpose.IdentityDocument);
            async Task<bool> Store(string expected) { using var s = app.Services.CreateScope(); return await s.ServiceProvider.GetRequiredService<CustomerProfileDocumentService>().StoreAsync(user.Id, "identity", expected, image, CancellationToken.None); }
            var results = await Task.WhenAll(Store("none"), Store("none"));
            Check(results.Count(x => x) == 1, "Concurrent initial uploads accept only one version");
            var active = await db.Set<CustomerProfileDocument>().AsNoTracking().SingleAsync(x => x.CustomerId == user.Id && x.State == "Active");
            fake.FailSave = true;
            try { await Store(active.Id.ToString("N")); throw new InvalidOperationException("Storage failure was ignored"); }
            catch (IOException) { }
            fake.FailSave = false;
            Check(await db.Set<CustomerProfileDocument>().AsNoTracking().AnyAsync(x => x.Id == active.Id && x.State == "Active"), "Failed replacement preserves active document");
            var failedPending = await db.Set<CustomerProfileDocument>().AsNoTracking().Where(x => x.CustomerId == user.Id && x.State == "Pending").Select(x => x.Id).ToArrayAsync();
            Check(failedPending.Length > 0, "Failed upload remains tracked for cleanup");
            await db.Set<CustomerProfileDocument>().Where(x => failedPending.Contains(x.Id)).ExecuteUpdateAsync(x => x.SetProperty(d => d.CreatedAtUtc, DateTime.UtcNow.AddHours(-2)));
            foreach (var id in failedPending) await scope.ServiceProvider.GetRequiredService<CustomerProfileDocumentCleanup>().DeleteAsync(id, CancellationToken.None);
            Check(await Store(active.Id.ToString("N")), "Existing document replaced");
            var old = await db.Set<CustomerProfileDocument>().AsNoTracking().SingleAsync(x => x.Id == active.Id);
            Check(old.State == "Delete", "Old document queued for deletion");
            var cleaner = scope.ServiceProvider.GetRequiredService<CustomerProfileDocumentCleanup>();
            fake.FailDelete = true;
            try { await cleaner.DeleteAsync(old.Id, CancellationToken.None); throw new InvalidOperationException("Storage failure was ignored"); }
            catch (IOException) { }
            db.ChangeTracker.Clear();
            Check(await db.Set<CustomerProfileDocument>().AnyAsync(x => x.Id == old.Id && x.State == "Delete"), "Storage failure retains delete job");
            fake.FailDelete = false;
            await cleaner.DeleteAsync(old.Id, CancellationToken.None);
            db.ChangeTracker.Clear();
            Check(!await db.Set<CustomerProfileDocument>().AnyAsync(x => x.Id == old.Id), "Delete retry removes job");
            var current = await db.Set<CustomerProfileDocument>().AsNoTracking().SingleAsync(x => x.CustomerId == user.Id && x.State == "Active");
            Check(!await scope.ServiceProvider.GetRequiredService<CustomerProfileDocumentService>().RemoveAsync(user.Id, "identity", active.Id.ToString("N"), CancellationToken.None), "Stale deletion rejected");
            Check(await scope.ServiceProvider.GetRequiredService<CustomerProfileDocumentService>().RemoveAsync(user.Id, "identity", current.Id.ToString("N"), CancellationToken.None), "Current document queued for deletion");
            await cleaner.DeleteAsync(current.Id, CancellationToken.None);
            var login = new DefaultHttpContext { RequestServices = scope.ServiceProvider }; login.Request.Scheme = "https";
            Check(await scope.ServiceProvider.GetRequiredService<CustomerSignInService>().SignInAsync(login, name, "ValidPassword1!"), "Document fixture sign in");
            var cookie = login.Response.Headers.SetCookie.ToString().Split(';')[0];
            async Task<HttpStatusCode> Upload(bool includeCsrf, string? token = null, string? antiforgery = null)
            {
                using var content = new MultipartFormDataContent();
                using var bytes = new ByteArrayContent(TestImage()); bytes.Headers.ContentType = new MediaTypeHeaderValue("image/png"); content.Add(bytes, "file", "test.png");
                using var request = new HttpRequestMessage(HttpMethod.Post, "/api/customer/documents/identity") { Content = content };
                request.Headers.Add("Cookie", cookie + (antiforgery is null ? "" : "; " + antiforgery)); request.Headers.TryAddWithoutValidation("If-Match", "none");
                if (includeCsrf) request.Headers.Add("X-CSRF-TOKEN", token);
                return (await client.SendAsync(request)).StatusCode;
            }
            Check(await Upload(false) == HttpStatusCode.BadRequest, "Document upload requires CSRF");
            using var csrfRequest = new HttpRequestMessage(HttpMethod.Get, "/api/customer/auth/csrf"); csrfRequest.Headers.Add("Cookie", cookie);
            var csrf = await client.SendAsync(csrfRequest); var token = (await csrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var anti = csrf.Headers.GetValues("Set-Cookie").First(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
            Check(await Upload(true, token, anti) == HttpStatusCode.NoContent, "Authenticated document upload succeeds");
            using var listRequest = new HttpRequestMessage(HttpMethod.Get, "/api/customer/documents/"); listRequest.Headers.Add("Cookie", cookie);
            var list = await client.SendAsync(listRequest); Check(list.StatusCode == HttpStatusCode.OK && (await list.Content.ReadFromJsonAsync<JsonElement>()).GetArrayLength() == 1, "Customer document list succeeds");
            using var readRequest = new HttpRequestMessage(HttpMethod.Get, "/api/customer/documents/identity"); readRequest.Headers.Add("Cookie", cookie);
            var read = await client.SendAsync(readRequest); Check(read.StatusCode == HttpStatusCode.OK && read.Content.Headers.ContentType?.MediaType == "image/png", "Own document can be viewed");
            Check((await manager.CreateAsync(other, "ValidPassword1!")).Succeeded, "Second customer fixture created");
            using var otherScope = app.Services.CreateScope();
            var otherLogin = new DefaultHttpContext { RequestServices = otherScope.ServiceProvider }; otherLogin.Request.Scheme = "https";
            Check(await otherScope.ServiceProvider.GetRequiredService<CustomerSignInService>().SignInAsync(otherLogin, otherName, "ValidPassword1!"), "Second customer sign in");
            using var otherRead = new HttpRequestMessage(HttpMethod.Get, "/api/customer/documents/identity"); otherRead.Headers.Add("Cookie", otherLogin.Response.Headers.SetCookie.ToString().Split(';')[0]);
            Check((await client.SendAsync(otherRead)).StatusCode == HttpStatusCode.NotFound, "Customer cannot access another customer's document");
            Check((await client.GetAsync("/api/customer/documents/avatar")).StatusCode == HttpStatusCode.Unauthorized, "Anonymous avatar denied");
            async Task<HttpStatusCode> UploadAvatar(string expected, bool includeCsrf, byte[] imageBytes)
            {
                using var content = new MultipartFormDataContent();
                using var bytes = new ByteArrayContent(imageBytes); bytes.Headers.ContentType = new MediaTypeHeaderValue("image/png"); content.Add(bytes, "file", "avatar.png");
                using var request = new HttpRequestMessage(HttpMethod.Post, "/api/customer/documents/avatar") { Content = content };
                request.Headers.Add("Cookie", cookie + (includeCsrf ? "; " + anti : "")); request.Headers.TryAddWithoutValidation("If-Match", expected);
                if (includeCsrf) request.Headers.Add("X-CSRF-TOKEN", token);
                return (await client.SendAsync(request)).StatusCode;
            }
            Check(await UploadAvatar("none", false, TestImage()) == HttpStatusCode.BadRequest, "Avatar upload requires CSRF");
            Check(await UploadAvatar("none", true, [1, 2, 3]) == HttpStatusCode.BadRequest, "Invalid avatar rejected");
            var avatarUploads = await Task.WhenAll(UploadAvatar("none", true, TestImage()), UploadAvatar("none", true, TestImage()));
            Check(avatarUploads.Count(status => status == HttpStatusCode.NoContent) == 1 && avatarUploads.Count(status => status == HttpStatusCode.Conflict) == 1, "Concurrent avatar upload uses version guard");
            var avatar = await db.Set<CustomerProfileDocument>().AsNoTracking().SingleAsync(x => x.CustomerId == user.Id && x.Kind == "avatar" && x.State == "Active");
            using var avatarRead = new HttpRequestMessage(HttpMethod.Get, "/api/customer/documents/avatar"); avatarRead.Headers.Add("Cookie", cookie);
            Check((await client.SendAsync(avatarRead)).StatusCode == HttpStatusCode.OK, "Customer can read own avatar");
            using var otherAvatar = new HttpRequestMessage(HttpMethod.Get, "/api/customer/documents/avatar"); otherAvatar.Headers.Add("Cookie", otherLogin.Response.Headers.SetCookie.ToString().Split(';')[0]);
            Check((await client.SendAsync(otherAvatar)).StatusCode == HttpStatusCode.NotFound, "Customer cannot read another avatar");
            Check(await UploadAvatar("none", true, TestImage()) == HttpStatusCode.Conflict, "Stale avatar update rejected");
            Check(await UploadAvatar(avatar.Id.ToString("N"), true, TestImage()) == HttpStatusCode.NoContent, "Avatar replacement succeeds");
            var avatars = await db.Set<CustomerProfileDocument>().AsNoTracking().Where(x => x.CustomerId == user.Id && x.Kind == "avatar").ToListAsync();
            Check(avatars.Count(x => x.State == "Active") == 1 && avatars.Any(x => x.Id == avatar.Id && x.State == "Delete"), "Replaced avatar queued for cleanup");
            var activeAvatar = avatars.Single(x => x.State == "Active");
            await using var staffApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "CustomerPageStaff"; o.DefaultChallengeScheme = "CustomerPageStaff"; }).AddScheme<AuthenticationSchemeOptions, CustomerPageStaffHandler>("CustomerPageStaff", _ => { })));
            using var staff = Client(staffApp);
            Check((await staff.GetAsync($"/api/admin/customers/{user.Id}/documents/identity")).StatusCode == HttpStatusCode.Forbidden, "Non-admin staff cannot view documents");
            await using var adminApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "CustomerAdmin"; o.DefaultChallengeScheme = "CustomerAdmin"; }).AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("CustomerAdmin", _ => { })));
            using var admin = Client(adminApp);
            Check((await admin.GetAsync($"/api/admin/customers/{user.Id}/documents/identity")).StatusCode == HttpStatusCode.OK, "Admin may view customer document");
            Check((await staff.GetAsync($"/api/admin/customers/{user.Id}/documents/avatar")).StatusCode == HttpStatusCode.Forbidden, "Non-admin staff cannot view customer avatar");
            Check((await admin.GetAsync($"/api/admin/customers/{user.Id}/documents/avatar")).StatusCode == HttpStatusCode.OK, "Admin may view customer avatar");
            Check(await db.Set<CatalogFleetAuditEvent>().AsNoTracking().AnyAsync(x => x.EntityId == user.Id && x.ActionCode == "PrivateDocumentViewed" && x.Reason == "avatar"), "Admin avatar access audited");
            Check(await scope.ServiceProvider.GetRequiredService<CustomerProfileDocumentService>().RemoveAsync(user.Id, "avatar", activeAvatar.Id.ToString("N"), CancellationToken.None), "Avatar can be removed");
            await cleaner.DeleteAsync(avatar.Id, CancellationToken.None); await cleaner.DeleteAsync(activeAvatar.Id, CancellationToken.None);
            var httpDocument = await db.Set<CustomerProfileDocument>().AsNoTracking().SingleAsync(x => x.CustomerId == user.Id && x.State == "Active");
            using var noCsrfDelete = new HttpRequestMessage(HttpMethod.Delete, "/api/customer/documents/identity"); noCsrfDelete.Headers.Add("Cookie", cookie); noCsrfDelete.Headers.TryAddWithoutValidation("If-Match", httpDocument.Id.ToString("N"));
            Check((await client.SendAsync(noCsrfDelete)).StatusCode == HttpStatusCode.BadRequest, "Document deletion requires CSRF");
            using var delete = new HttpRequestMessage(HttpMethod.Delete, "/api/customer/documents/identity"); delete.Headers.Add("Cookie", cookie + "; " + anti); delete.Headers.Add("X-CSRF-TOKEN", token); delete.Headers.TryAddWithoutValidation("If-Match", httpDocument.Id.ToString("N"));
            Check((await client.SendAsync(delete)).StatusCode == HttpStatusCode.NoContent, "Authenticated document deletion succeeds");
            await cleaner.DeleteAsync(httpDocument.Id, CancellationToken.None);
            Check(await Store("none"), "Document recreated for account deletion");
            var forDeletion = await db.Set<CustomerProfileDocument>().AsNoTracking().SingleAsync(x => x.CustomerId == user.Id && x.State == "Active");
            var latestUser = await db.Users.AsNoTracking().SingleAsync(x => x.Id == user.Id);
            var adminCsrf = await admin.GetAsync("/auth/csrf");
            var adminToken = (await adminCsrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var adminCookie = adminCsrf.Headers.GetValues("Set-Cookie").First(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
            using var deleteCustomer = new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/customers/{user.Id}") { Content = JsonContent.Create(new { version = latestUser.ConcurrencyStamp }) };
            deleteCustomer.Headers.Add("Cookie", adminCookie); deleteCustomer.Headers.Add("X-CSRF-TOKEN", adminToken);
            Check((await admin.SendAsync(deleteCustomer)).StatusCode == HttpStatusCode.NoContent, "Admin deletes fixture account");
            Check(await db.Set<CustomerProfileDocument>().AsNoTracking().AnyAsync(x => x.Id == forDeletion.Id && x.State == "Delete"), "Account deletion retains document cleanup job");
            await cleaner.DeleteAsync(forDeletion.Id, CancellationToken.None);
            Console.WriteLine("PASS document authorization, concurrency, replacement and storage retry.");
        }
        finally
        {
            await db.Set<CustomerProfileDocument>().Where(x => x.CustomerId == user.Id).ExecuteDeleteAsync();
            await scope.ServiceProvider.GetRequiredService<SangRentalDbContext>().Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "CustomerAccount" && x.EntityId == user.Id).ExecuteDeleteAsync();
            await db.Users.Where(x => x.Id == user.Id && x.NormalizedUserName == name.ToUpperInvariant()).ExecuteDeleteAsync();
            await db.Users.Where(x => x.Id == other.Id && x.NormalizedUserName == otherName.ToUpperInvariant()).ExecuteDeleteAsync();
            Check(!await db.Users.AsNoTracking().AnyAsync(x => x.Id == user.Id || x.Id == other.Id) && !await db.Set<CustomerProfileDocument>().AsNoTracking().AnyAsync(x => x.CustomerId == user.Id), "Document test fixtures removed");
        }
    }

    private sealed class DocumentTestStorage : IMediaStorage
    {
        private readonly ConcurrentDictionary<string, byte[]> files = new();
        public bool FailDelete { get; set; }
        public bool FailSave { get; set; }
        public string ReservePrivateCustomerDocumentKey(MediaPurpose purpose, string extension) => $"test/{Guid.NewGuid():N}{extension}";
        public Task<StoredMedia> SaveReservedPrivateCustomerDocumentAsync(string key, PreparedMedia media, CancellationToken ct = default) { if (FailSave) return Task.FromException<StoredMedia>(new IOException()); files[key] = media.Bytes; return Task.FromResult(new StoredMedia(key, [], media.MediaType, media.Width, media.Height)); }
        public Task DeletePrivateCustomerDocumentAsync(string key, CancellationToken ct = default) { if (FailDelete) return Task.FromException(new IOException()); files.TryRemove(key, out _); return Task.CompletedTask; }
        public Task<StoredMedia> SaveNewAsync(PreparedMedia media, CancellationToken ct = default) => throw new NotSupportedException();
        public Task<Stream> OpenCatalogReadAsync(string key, CancellationToken ct = default) => throw new NotSupportedException();
        public Task<byte[]> ReadPrivateOriginalAsync(string key, CancellationToken ct = default) => Task.FromResult(files[key]);
        public Task DeleteUncommittedAsync(StoredMedia media, CancellationToken ct = default) => throw new NotSupportedException();
    }

}
