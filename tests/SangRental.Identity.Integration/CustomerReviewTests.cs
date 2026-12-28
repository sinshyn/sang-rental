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
    private static async Task VerifyCustomerReviewsAsync()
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
            services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "ReviewAdmin"; o.DefaultChallengeScheme = "ReviewAdmin"; }).AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("ReviewAdmin", _ => { });
        }));
        using var admin = Client(app);
        await using var staffApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "ReviewStaff"; o.DefaultChallengeScheme = "ReviewStaff"; }).AddScheme<AuthenticationSchemeOptions, BookingStaffTestHandler>("ReviewStaff", _ => { })));
        using var staff = Client(staffApp);
        await using var grantedApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "ReviewPageStaff"; o.DefaultChallengeScheme = "ReviewPageStaff"; }).AddScheme<AuthenticationSchemeOptions, ReviewPageStaffHandler>("ReviewPageStaff", _ => { })));
        using var granted = Client(grantedApp);
        Guid id = Guid.Empty;
        try
        {
            var draft = new { customerName = "Synthetic review", content = "Synthetic review content", rating = 4 };
            Check((await staff.GetAsync("/api/admin/customer-reviews")).StatusCode == HttpStatusCode.Forbidden, "Staff cannot manage reviews");
            Check((await granted.GetAsync("/api/admin/customer-reviews")).StatusCode == HttpStatusCode.OK, "Granted staff can access reviews");
            Check((await granted.GetAsync("/api/admin/customer-album")).StatusCode == HttpStatusCode.Forbidden, "Review permission does not grant album access");
            Check((await admin.PostAsJsonAsync("/api/admin/customer-reviews", draft)).StatusCode == HttpStatusCode.BadRequest, "Review creation requires CSRF");
            using var csrf = await granted.GetAsync("/auth/csrf");
            var token = (await csrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var cookie = csrf.Headers.GetValues("Set-Cookie").Single(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
            async Task<HttpResponseMessage> Send(HttpMethod method, string url, object body)
            {
                using var req = new HttpRequestMessage(method, url) { Content = JsonContent.Create(body) };
                req.Headers.Add("Cookie", cookie); req.Headers.Add("X-CSRF-TOKEN", token);
                return await granted.SendAsync(req);
            }
            using (var missingName = await Send(HttpMethod.Post, "/api/admin/customer-reviews", new { customerName = "", content = "Test", rating = 5 })) Check(missingName.StatusCode == HttpStatusCode.BadRequest, "Review requires a customer name");
            using (var missingContent = await Send(HttpMethod.Post, "/api/admin/customer-reviews", new { customerName = "Test", content = "", rating = 5 })) Check(missingContent.StatusCode == HttpStatusCode.BadRequest, "Review requires content");
            using (var invalidRating = await Send(HttpMethod.Post, "/api/admin/customer-reviews", new { customerName = "Test", content = "Test", rating = 6 })) Check(invalidRating.StatusCode == HttpStatusCode.BadRequest, "Review rating validated");
            using (var created = await Send(HttpMethod.Post, "/api/admin/customer-reviews", draft)) { Check(created.StatusCode == HttpStatusCode.Created, "Review created"); id = (await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid(); }
            var publicBefore = await admin.GetFromJsonAsync<JsonElement>("/api/customer-reviews");
            Check(publicBefore.EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == id), "New review is public immediately");
            await using (var auditDb = new SangRentalDbContext(options))
            {
                var actions = await auditDb.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "CustomerReview" && x.EntityId == id).Select(x => x.ActionCode).ToListAsync();
                Check(actions.Contains("Created") && actions.Contains("Published"), "Creation and publication are audited");
            }
            var list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-reviews");
            var version = list.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == id).GetProperty("version").GetString();
            var editUrl = $"/api/admin/customer-reviews/{id}/content";
            var editBody = new { content = "Updated synthetic review", version };
            Check((await staff.PutAsJsonAsync(editUrl, editBody)).StatusCode == HttpStatusCode.Forbidden, "Review edit requires permission");
            Check((await admin.PutAsJsonAsync(editUrl, editBody)).StatusCode == HttpStatusCode.BadRequest, "Review edit requires CSRF");
            using (var emptyEdit = await Send(HttpMethod.Put, editUrl, new { content = "  ", version })) Check(emptyEdit.StatusCode == HttpStatusCode.BadRequest, "Review edit rejects empty content");
            using (var longEdit = await Send(HttpMethod.Put, editUrl, new { content = new string('x', 2001), version })) Check(longEdit.StatusCode == HttpStatusCode.BadRequest, "Review edit rejects oversized content");
            var concurrentEdits = await Task.WhenAll(Send(HttpMethod.Put, editUrl, new { content = "Updated synthetic review A", version }), Send(HttpMethod.Put, editUrl, new { content = "Updated synthetic review B", version }));
            Check(concurrentEdits.Count(x => x.StatusCode == HttpStatusCode.NoContent) == 1 && concurrentEdits.Count(x => x.StatusCode == HttpStatusCode.Conflict) == 1, "Concurrent review edits reject stale version");
            foreach (var response in concurrentEdits) response.Dispose();
            var afterEdit = await admin.GetFromJsonAsync<JsonElement>("/api/customer-reviews");
            Check(afterEdit.EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == id && x.GetProperty("content").GetString()!.StartsWith("Updated synthetic review ")), "Published review displays edited content");
            await using (var auditDb = new SangRentalDbContext(options))
                Check(await auditDb.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "CustomerReview" && x.EntityId == id && x.ActionCode == "ContentUpdated") == 1, "Review edit audited once");
            list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-reviews");
            version = list.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == id).GetProperty("version").GetString();
            async Task<HttpStatusCode> UploadAvatar(HttpClient client, string? v, byte[] bytes, bool includeCsrf = true)
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/admin/customer-reviews/{id}/avatar");
                var form = new MultipartFormDataContent(); form.Add(new StringContent(v ?? ""), "version"); form.Add(new ByteArrayContent(bytes), "image", "test.png");
                request.Content = form;
                if (includeCsrf) { request.Headers.Add("Cookie", cookie); request.Headers.Add("X-CSRF-TOKEN", token); }
                using var response = await client.SendAsync(request); return response.StatusCode;
            }
            Check(await UploadAvatar(staff, version, TestImage(), false) == HttpStatusCode.Forbidden, "Avatar upload requires review permission");
            Check(await UploadAvatar(admin, version, TestImage(), false) == HttpStatusCode.BadRequest, "Avatar upload requires CSRF");
            Check(await UploadAvatar(granted, version, [1, 2, 3]) == HttpStatusCode.BadRequest, "Avatar rejects invalid image");
            Check(await UploadAvatar(granted, version, TestImage()) == HttpStatusCode.NoContent, "Granted staff uploads avatar");
            Check(await UploadAvatar(granted, version, TestImage()) == HttpStatusCode.Conflict, "Stale avatar version rejected");
            Check((await granted.GetAsync($"/api/customer-reviews/{id}/avatar")).StatusCode == HttpStatusCode.OK, "Review manager can view avatar");
            Check((await staff.GetAsync($"/api/customer-reviews/{id}/avatar")).StatusCode == HttpStatusCode.OK, "Avatar of new review is public");
            list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-reviews");
            version = list.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == id).GetProperty("version").GetString();
            using (var hidden = await Send(HttpMethod.Put, $"/api/admin/customer-reviews/{id}/publication", new { isPublished = false, version })) Check(hidden.StatusCode == HttpStatusCode.NoContent, "Admin hides review");
            using (var stale = await Send(HttpMethod.Put, $"/api/admin/customer-reviews/{id}/publication", new { isPublished = true, version })) Check(stale.StatusCode == HttpStatusCode.Conflict, "Stale version rejected");
            var publicHidden = await admin.GetFromJsonAsync<JsonElement>("/api/customer-reviews");
            Check(!publicHidden.EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == id), "Hidden review is not public");
            Check((await staff.GetAsync($"/api/customer-reviews/{id}/avatar")).StatusCode == HttpStatusCode.NotFound, "Hidden avatar is private");
            var afterHide = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-reviews");
            var hiddenVersion = afterHide.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == id).GetProperty("version").GetString();
            using (var published = await Send(HttpMethod.Put, $"/api/admin/customer-reviews/{id}/publication", new { isPublished = true, version = hiddenVersion })) Check(published.StatusCode == HttpStatusCode.NoContent, "Hidden review can be published again");
            var publicAfter = await admin.GetFromJsonAsync<JsonElement>("/api/customer-reviews");
            Check(publicAfter.GetArrayLength() <= 5 && publicAfter.EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == id && !x.TryGetProperty("source", out _)), "Published review visible without private source");
            Check(publicAfter.EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == id && x.GetProperty("hasAvatar").GetBoolean()), "Published review reports avatar");
            Check((await staff.GetAsync($"/api/customer-reviews/{id}/avatar")).StatusCode == HttpStatusCode.OK, "Published avatar can be retrieved");
            list = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customer-reviews");
            version = list.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == id).GetProperty("version").GetString();
            var deleteUrl = $"/api/admin/customer-reviews/{id}";
            using (var unauthorizedDelete = new HttpRequestMessage(HttpMethod.Delete, deleteUrl) { Content = JsonContent.Create(new { version }) })
                Check((await staff.SendAsync(unauthorizedDelete)).StatusCode == HttpStatusCode.Forbidden, "Review deletion requires permission");
            using (var noCsrf = new HttpRequestMessage(HttpMethod.Delete, deleteUrl) { Content = JsonContent.Create(new { version }) })
                Check((await admin.SendAsync(noCsrf)).StatusCode == HttpStatusCode.BadRequest, "Review deletion requires CSRF");
            using (var staleDelete = await Send(HttpMethod.Delete, deleteUrl, new { version = "stale" })) Check(staleDelete.StatusCode == HttpStatusCode.Conflict, "Stale review deletion rejected");
            var deletes = await Task.WhenAll(Send(HttpMethod.Delete, deleteUrl, new { version }), Send(HttpMethod.Delete, deleteUrl, new { version }));
            Check(deletes.Count(x => x.StatusCode == HttpStatusCode.NoContent) == 1 && deletes.Count(x => x.StatusCode is HttpStatusCode.Conflict or HttpStatusCode.NotFound) == 1, "Concurrent review deletion succeeds once");
            foreach (var response in deletes) response.Dispose();
            var afterDelete = await admin.GetFromJsonAsync<JsonElement>("/api/customer-reviews");
            Check(!afterDelete.EnumerateArray().Any(x => x.GetProperty("id").GetGuid() == id), "Deleted review not public");
            Check((await admin.GetAsync($"/api/customer-reviews/{id}/avatar")).StatusCode == HttpStatusCode.NotFound, "Deleted review avatar inaccessible");
            await using (var auditDb = new SangRentalDbContext(options))
            {
                Check(!await auditDb.Set<CustomerReview>().AnyAsync(x => x.Id == id), "Review deleted from database");
                Check(await auditDb.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "CustomerReview" && x.EntityId == id && x.ActionCode == "Deleted") == 1, "Review deletion audited once");
            }
            Console.WriteLine("PASS customer reviews validation, authorization, CSRF, publication and concurrency.");
        }
        finally
        {
            if (id != Guid.Empty) { await using var db = new SangRentalDbContext(options); await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "CustomerReview" && x.EntityId == id).ExecuteDeleteAsync(); await db.Set<CustomerReview>().Where(x => x.Id == id).ExecuteDeleteAsync(); }
        }
    }
}
