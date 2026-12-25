using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyCustomerAlbumAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using (var check = new SangRentalDbContext(options)) if ((await check.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Pending migrations");
        var store = new AlbumTestStorage();
        await using var app = CreateFactory(connection.ConnectionString).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
        {
            services.RemoveAll<IMediaStorage>(); services.AddSingleton<IMediaStorage>(store);
            services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "AlbumAdmin"; o.DefaultChallengeScheme = "AlbumAdmin"; })
                .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("AlbumAdmin", _ => { });
        }));
        using var admin = Client(app);
        await using var staffApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "AlbumStaff"; o.DefaultChallengeScheme = "AlbumStaff"; }).AddScheme<AuthenticationSchemeOptions, BookingStaffTestHandler>("AlbumStaff", _ => { })));
        using var staff = Client(staffApp);
        await using var grantedApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "AlbumPageStaff"; o.DefaultChallengeScheme = "AlbumPageStaff"; }).AddScheme<AuthenticationSchemeOptions, AlbumPageStaffHandler>("AlbumPageStaff", _ => { })));
        using var granted = Client(grantedApp);
        Guid photoId = Guid.Empty;
        Guid secondPhotoId = Guid.Empty;
        try
        {
            Check((await staff.GetAsync("/api/admin/customer-album")).StatusCode == HttpStatusCode.Forbidden, "Staff cannot manage customer album");
            Check((await granted.GetAsync("/api/admin/customer-album")).StatusCode == HttpStatusCode.OK, "Granted staff can access album");
            Check((await granted.GetAsync("/api/admin/customer-reviews")).StatusCode == HttpStatusCode.Forbidden, "Album permission does not grant review access");
            using var invalid = new MultipartFormDataContent(); invalid.Add(new StringContent("Synthetic album"), "caption"); invalid.Add(new ByteArrayContent(TestImage()), "image", "test.png");
            Check((await admin.PostAsync("/api/admin/customer-album", invalid)).StatusCode == HttpStatusCode.BadRequest, "Album upload requires CSRF");
            using var csrf = await granted.GetAsync("/auth/csrf");
            var token = (await csrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var cookie = csrf.Headers.GetValues("Set-Cookie").Single(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
            using (var badImage = new HttpRequestMessage(HttpMethod.Post, "/api/admin/customer-album"))
            {
                var badForm = new MultipartFormDataContent(); badForm.Add(new StringContent("Synthetic album"), "caption"); badForm.Add(new ByteArrayContent([1, 2, 3]), "image", "test.png");
                badImage.Content = badForm; badImage.Headers.Add("Cookie", cookie); badImage.Headers.Add("X-CSRF-TOKEN", token);
                Check((await granted.SendAsync(badImage)).StatusCode == HttpStatusCode.BadRequest, "Album rejects invalid image data");
            }
            using var upload = new HttpRequestMessage(HttpMethod.Post, "/api/admin/customer-album");
            var form = new MultipartFormDataContent(); form.Add(new StringContent("Synthetic album"), "caption"); form.Add(new ByteArrayContent(TestImage()), "image", "test.png"); upload.Content = form; upload.Headers.Add("Cookie", cookie); upload.Headers.Add("X-CSRF-TOKEN", token);
            using var uploaded = await granted.SendAsync(upload); Check(uploaded.StatusCode == HttpStatusCode.Created, "Granted staff uploads album image draft");
            photoId = (await uploaded.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
            Check((await granted.GetAsync($"/api/customer-album/{photoId}/image")).StatusCode == HttpStatusCode.OK, "Granted staff can view album draft");
            Check((await staff.GetAsync($"/api/customer-album/{photoId}/image")).StatusCode == HttpStatusCode.NotFound, "Unpublished image is not public");
            var publicBefore = await admin.GetFromJsonAsync<JsonElement>("/api/customer-album");
            Check(!publicBefore.EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == photoId), "Draft absent from public album");
            var list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-album");
            var version = list.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == photoId).GetProperty("version").GetString();
            async Task<HttpStatusCode> Publish(string? v, bool state)
            {
                using var request = new HttpRequestMessage(HttpMethod.Put, $"/api/admin/customer-album/{photoId}/publication") { Content = JsonContent.Create(new { isPublished = state, version = v }) };
                request.Headers.Add("Cookie", cookie); request.Headers.Add("X-CSRF-TOKEN", token);
                using var response = await granted.SendAsync(request); return response.StatusCode;
            }
            Check(await Publish(version, true) == HttpStatusCode.NoContent, "Admin publishes photo");
            Check(await Publish(version, false) == HttpStatusCode.Conflict, "Stale album version rejected");
            var publicAfter = await admin.GetFromJsonAsync<JsonElement>("/api/customer-album");
            Check(publicAfter.EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == photoId), "Published photo is visible publicly");
            Check((await staff.GetAsync($"/api/customer-album/{photoId}/image")).StatusCode == HttpStatusCode.OK, "Published image can be retrieved");
            using (var secondUpload = new HttpRequestMessage(HttpMethod.Post, "/api/admin/customer-album"))
            {
                var secondForm = new MultipartFormDataContent(); secondForm.Add(new StringContent("Second synthetic album"), "caption"); secondForm.Add(new ByteArrayContent(TestImage()), "image", "test.png");
                secondUpload.Content = secondForm; secondUpload.Headers.Add("Cookie", cookie); secondUpload.Headers.Add("X-CSRF-TOKEN", token);
                using var secondResponse = await granted.SendAsync(secondUpload);
                Check(secondResponse.StatusCode == HttpStatusCode.Created, "Second photo uploaded");
                secondPhotoId = (await secondResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
            }
            var orderedList = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-album");
            var orderedIds = orderedList.EnumerateArray().Select(x => x.GetProperty("id").GetGuid()).ToList();
            Check(orderedIds.IndexOf(photoId) >= 0 && orderedIds.IndexOf(secondPhotoId) > orderedIds.IndexOf(photoId), "New image does not move earlier image");
            var secondVersion = orderedList.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == secondPhotoId).GetProperty("version").GetString();
            using (var publishSecond = new HttpRequestMessage(HttpMethod.Put, $"/api/admin/customer-album/{secondPhotoId}/publication") { Content = JsonContent.Create(new { isPublished = true, version = secondVersion }) })
            {
                publishSecond.Headers.Add("Cookie", cookie); publishSecond.Headers.Add("X-CSRF-TOKEN", token);
                Check((await granted.SendAsync(publishSecond)).StatusCode == HttpStatusCode.NoContent, "Second photo published");
            }
            var publicOrdered = (await admin.GetFromJsonAsync<JsonElement>("/api/customer-album")).EnumerateArray().Select(x => x.GetProperty("id").GetGuid()).ToList();
            Check(publicOrdered.IndexOf(photoId) >= 0 && publicOrdered.IndexOf(secondPhotoId) > publicOrdered.IndexOf(photoId), "Public album preserves photo order");
            var beforeReorder = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-album");
            var orderItems = beforeReorder.EnumerateArray().Select(x => new { id = x.GetProperty("id").GetGuid(), version = x.GetProperty("version").GetString() }).ToList();
            var firstIndex = orderItems.FindIndex(x => x.id == photoId);
            var secondIndex = orderItems.FindIndex(x => x.id == secondPhotoId);
            Check(firstIndex >= 0 && secondIndex == firstIndex + 1, "Synthetic photos are adjacent before reorder");
            (orderItems[firstIndex], orderItems[secondIndex]) = (orderItems[secondIndex], orderItems[firstIndex]);
            var reorderPayload = new { items = orderItems };
            Check((await staff.PutAsJsonAsync("/api/admin/customer-album/order", reorderPayload)).StatusCode == HttpStatusCode.Forbidden, "Staff cannot reorder album");
            Check((await admin.PutAsJsonAsync("/api/admin/customer-album/order", reorderPayload)).StatusCode == HttpStatusCode.BadRequest, "Album reorder requires CSRF");
            async Task<HttpStatusCode> Reorder()
            {
                using var request = new HttpRequestMessage(HttpMethod.Put, "/api/admin/customer-album/order") { Content = JsonContent.Create(reorderPayload) };
                request.Headers.Add("Cookie", cookie); request.Headers.Add("X-CSRF-TOKEN", token);
                using var response = await granted.SendAsync(request); return response.StatusCode;
            }
            Check(await Reorder() == HttpStatusCode.NoContent, "Admin reorders album");
            Check(await Reorder() == HttpStatusCode.Conflict, "Stale reorder rejected");
            var afterReorder = (await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-album")).EnumerateArray().Select(x => x.GetProperty("id").GetGuid()).ToList();
            var publicReordered = (await admin.GetFromJsonAsync<JsonElement>("/api/customer-album")).EnumerateArray().Select(x => x.GetProperty("id").GetGuid()).ToList();
            Check(afterReorder.IndexOf(secondPhotoId) < afterReorder.IndexOf(photoId), "Admin album reflects reordered photos");
            Check(publicReordered.IndexOf(secondPhotoId) >= 0 && publicReordered.IndexOf(secondPhotoId) < publicReordered.IndexOf(photoId), "Public album reflects reordered photos");
            var updatedList = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-album");
            var updatedVersion = updatedList.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == photoId).GetProperty("version").GetString();
            Check(await Publish(updatedVersion, false) == HttpStatusCode.NoContent, "Admin unpublishes photo");
            Check((await staff.GetAsync($"/api/customer-album/{photoId}/image")).StatusCode == HttpStatusCode.NotFound, "Unpublished image becomes unavailable publicly");
            var draftList = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-album");
            var draftVersion = draftList.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == photoId).GetProperty("version").GetString();
            Check(await Publish(draftVersion, true) == HttpStatusCode.NoContent, "Admin republishes photo before removal");
            var publishedList = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-album");
            var publishedVersion = publishedList.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == photoId).GetProperty("version").GetString();
            Check((await staff.PostAsJsonAsync($"/api/admin/customer-album/{photoId}/remove", new { version = draftVersion })).StatusCode == HttpStatusCode.Forbidden, "Staff cannot remove album photos");
            Check((await admin.PostAsJsonAsync($"/api/admin/customer-album/{photoId}/remove", new { version = draftVersion })).StatusCode == HttpStatusCode.BadRequest, "Album removal requires CSRF");
            async Task<HttpStatusCode> Remove(string? v)
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/admin/customer-album/{photoId}/remove") { Content = JsonContent.Create(new { version = v }) };
                request.Headers.Add("Cookie", cookie); request.Headers.Add("X-CSRF-TOKEN", token);
                using var response = await granted.SendAsync(request); return response.StatusCode;
            }
            Check(await Remove(updatedVersion) == HttpStatusCode.Conflict, "Stale album removal rejected");
            Check(await Remove(publishedVersion) == HttpStatusCode.NoContent, "Admin removes photo");
            Check(await Remove(publishedVersion) == HttpStatusCode.NotFound, "Removed photo cannot be removed twice");
            var afterRemoval = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-album");
            Check(!afterRemoval.EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == photoId), "Removed photo absent from admin album");
            var publicAfterRemoval = await admin.GetFromJsonAsync<JsonElement>("/api/customer-album");
            Check(!publicAfterRemoval.EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == photoId), "Removed photo absent from public album");
            Check((await admin.GetAsync($"/api/customer-album/{photoId}/image")).StatusCode == HttpStatusCode.NotFound, "Removed photo inaccessible to admin");
            Check(await Publish(draftVersion, true) == HttpStatusCode.NotFound, "Removed photo cannot be republished");
            Console.WriteLine("PASS customer album upload, publication, removal, CSRF, authorization and version checks.");
        }
        finally
        {
            if (photoId != Guid.Empty || secondPhotoId != Guid.Empty) { await using var db = new SangRentalDbContext(options); var ids = new[] { photoId, secondPhotoId }; await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "CustomerAlbumPhoto" && ids.Contains(x.EntityId)).ExecuteDeleteAsync(); await db.Set<CustomerAlbumPhoto>().Where(x => ids.Contains(x.Id)).ExecuteDeleteAsync(); }
        }
    }

    private sealed class AlbumTestStorage : IMediaStorage
    {
        private readonly Dictionary<string, byte[]> data = new();
        public Task<StoredMedia> SaveNewAsync(PreparedMedia media, CancellationToken ct = default) { var key = "content/test-" + Guid.NewGuid().ToString("N"); data[key] = media.Bytes; return Task.FromResult(new StoredMedia(key, new byte[32], media.MediaType, media.Width, media.Height)); }
        public Task<Stream> OpenCatalogReadAsync(string key, CancellationToken ct = default) => Task.FromResult<Stream>(new MemoryStream(data[key]));
        public Task<byte[]> ReadPrivateOriginalAsync(string key, CancellationToken ct = default) => throw new NotSupportedException();
        public Task DeleteUncommittedAsync(StoredMedia media, CancellationToken ct = default) => throw new NotSupportedException();
        public Task DeletePrivateCustomerDocumentAsync(string key, CancellationToken ct = default) => throw new NotSupportedException();
        public string ReservePrivateCustomerDocumentKey(MediaPurpose purpose, string extension) => throw new NotSupportedException();
        public Task<StoredMedia> SaveReservedPrivateCustomerDocumentAsync(string key, PreparedMedia media, CancellationToken ct = default) => throw new NotSupportedException();
    }
}
