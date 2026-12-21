using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyArticlePublicationSangtestAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected test server");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using (var db = new SangRentalDbContext(options))
            if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Test database has pending migrations");
        await using var factory = CreateFactory(connection.ConnectionString);
        var suffix = Guid.NewGuid().ToString("N")[..12]; var password = "Sang!9a" + Guid.NewGuid().ToString("N");
        var adminName = "article-test-" + suffix; var staffName = "article-staff-" + suffix;
        using (var scope = factory.Services.CreateScope())
        {
            var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
            if (!await roles.RoleExistsAsync("Admin") || !await roles.RoleExistsAsync("Staff")) throw new InvalidOperationException("Missing test roles");
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            await CreateUserAsync(users, adminName, password, "Admin"); await CreateUserAsync(users, staffName, password, "Staff");
        }
        try
        {
            using var admin = Client(factory); using var staff = Client(factory); using var anonymous = Client(factory);
            Status(await LoginAsync(admin, adminName, password), HttpStatusCode.NoContent, "Admin login");
            Status(await LoginAsync(staff, staffName, password), HttpStatusCode.NoContent, "Staff login");
            var newId = Guid.NewGuid();
            var newCsrf = await admin.GetFromJsonAsync<JsonElement>("/auth/csrf");
            using var newCoverBody = new MultipartFormDataContent(); newCoverBody.Add(new ByteArrayContent(TestImage()), "upload", "cover.png");
            using var newCoverRequest = new HttpRequestMessage(HttpMethod.Post, $"/api/admin/content-media/article/{newId}") { Content = newCoverBody };
            newCoverRequest.Headers.Add("X-CSRF-TOKEN", newCsrf.GetProperty("requestToken").GetString());
            using var newCoverResponse = await admin.SendAsync(newCoverRequest);
            Status(newCoverResponse, HttpStatusCode.OK, "Upload cover before article creation");
            var newCoverUrl = (await newCoverResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("url").GetString()!;
            var newCoverId = Guid.ParseExact(newCoverUrl[15..], "N");
            var newDraft = new { id = newId, title = "Bai anh gioi thieu " + suffix, content = "<p>Noi dung gia</p>", topic = "", summary = "", seoTitle = "", seoDescription = "", coverMediaId = newCoverId, isPublished = true };
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/articles/", newDraft), HttpStatusCode.NoContent, "Create article with cover");
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/articles/", newDraft), HttpStatusCode.NoContent, "Create with cover is idempotent");
            var created = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{newId}");
            Check(created.GetProperty("coverMediaId").GetGuid() == newCoverId, "New article cover persisted");
            var newSlug = "bai-anh-gioi-thieu-" + suffix;
            try
            {
                Check(created.GetProperty("isPublished").GetBoolean(), "Create with visibility enabled publishes article");
                Status(await anonymous.GetAsync("/api/articles/" + newSlug), HttpStatusCode.OK, "Visible article public immediately");
                Status(await anonymous.GetAsync(newCoverUrl), HttpStatusCode.OK, "Visible article cover public immediately");
                var createVersion = created.GetProperty("rowVersion").GetString()!;
                var hide = new { title = newDraft.title, content = newDraft.content, topic = "", summary = "", seoTitle = "", seoDescription = "", version = createVersion, isPublished = false };
                Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{newId}", hide), HttpStatusCode.NoContent, "Saving visibility off unpublishes article");
                Status(await anonymous.GetAsync("/api/articles/" + newSlug), HttpStatusCode.NotFound, "Article hidden after save");
                Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{newId}", hide), HttpStatusCode.Conflict, "Stale visibility save rejected");
                var hidden = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{newId}");
                var show = new { title = newDraft.title, content = newDraft.content, topic = "", summary = "", seoTitle = "", seoDescription = "", version = hidden.GetProperty("rowVersion").GetString(), isPublished = true };
                Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{newId}", show), HttpStatusCode.NoContent, "Saving visibility on publishes article");
                Status(await anonymous.GetAsync("/api/articles/" + newSlug), HttpStatusCode.OK, "Article public after save");
                var visible = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{newId}");
                var oldClientSave = new { title = newDraft.title, content = newDraft.content, topic = "", summary = "", seoTitle = "", seoDescription = "", version = visible.GetProperty("rowVersion").GetString() };
                Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{newId}", oldClientSave), HttpStatusCode.NoContent, "Old client saves without visibility field");
                Status(await anonymous.GetAsync("/api/articles/" + newSlug), HttpStatusCode.OK, "Old client does not change visibility");
                await using (var verify = new SangRentalDbContext(options))
                {
                    Check(await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityId == newId && x.ActionCode == "Published") == 2, "Create and edit publish audits retained");
                    Check(await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityId == newId && x.ActionCode == "Unpublished") == 1, "Edit unpublish audit retained");
                }
            }
            finally
            {
                var current = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{newId}");
                if (current.GetProperty("isPublished").GetBoolean())
                    Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{newId}/publication", new { isPublished = false, version = current.GetProperty("rowVersion").GetString() }), HttpStatusCode.NoContent, "Hide visibility test article");
            }
            Status(await anonymous.GetAsync(newCoverUrl), HttpStatusCode.NotFound, "New article draft cover hidden");
            var id = Guid.NewGuid(); var title = "Bai viet kiem thu " + suffix; var slug = "bai-viet-kiem-thu-" + suffix;
            var create = new { id, title, content = "<p>Noi dung gia ban dau</p>", topic = "Kiem thu", summary = "Du lieu gia", seoTitle = "", seoDescription = "" };
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/articles/", create), HttpStatusCode.NoContent, "Create draft");
            Status(await anonymous.GetAsync("/api/articles/" + slug), HttpStatusCode.NotFound, "Draft hidden");
            var csrf = await admin.GetFromJsonAsync<JsonElement>("/auth/csrf");
            using var uploadBody = new MultipartFormDataContent(); uploadBody.Add(new ByteArrayContent(TestImage()), "upload", "test.png");
            using var uploadRequest = new HttpRequestMessage(HttpMethod.Post, $"/api/admin/content-media/article/{id}") { Content = uploadBody };
            uploadRequest.Headers.Add("X-CSRF-TOKEN", csrf.GetProperty("requestToken").GetString());
            using var uploadResponse = await admin.SendAsync(uploadRequest);
            Status(uploadResponse, HttpStatusCode.OK, "Upload image to saved article");
            var imageUrl = (await uploadResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("url").GetString()!;
            var coverMediaId = Guid.ParseExact(imageUrl[15..], "N");
            Status(await anonymous.GetAsync(imageUrl), HttpStatusCode.NotFound, "Draft media hidden");
            var initial = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{id}");
            var version = initial.GetProperty("rowVersion").GetString()!;
            var invalidCover = new { title = title + " da sua", content = "<p>Noi dung gia da sua</p>", topic = "Kiem thu", summary = "Du lieu gia", seoTitle = "", seoDescription = "", version, coverMediaSpecified = true, coverMediaId = newCoverId };
            Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{id}", invalidCover), HttpStatusCode.BadRequest, "Foreign cover rejected");
            var edit = new { title = title + " da sua", content = "<p>Noi dung gia da sua</p>", topic = "Kiem thu", summary = "Du lieu gia", seoTitle = "", seoDescription = "", version, coverMediaSpecified = true, coverMediaId };
            Status(await SendAsync(staff, HttpMethod.Put, $"/api/admin/articles/{id}", edit), HttpStatusCode.Forbidden, "Staff update denied");
            Status(await admin.PutAsJsonAsync($"/api/admin/articles/{id}", edit), HttpStatusCode.BadRequest, "Update without CSRF denied");
            var compactCoverEdit = new { edit.title, edit.content, edit.topic, edit.summary, edit.seoTitle, edit.seoDescription, version, edit.coverMediaSpecified, coverMediaId = coverMediaId.ToString("N") };
            Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{id}", compactCoverEdit), HttpStatusCode.OK, "Compact image id reproduces save failure");
            Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{id}", edit), HttpStatusCode.NoContent, "Update article");
            Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{id}", edit), HttpStatusCode.Conflict, "Stale update denied");
            var updated = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{id}");
            Check(updated.GetProperty("title").GetString() == title + " da sua" && updated.GetProperty("slug").GetString() == slug, "Updated title and stable slug");
            Check(updated.GetProperty("coverMediaId").GetGuid() == coverMediaId, "Cover persisted");
            version = updated.GetProperty("rowVersion").GetString()!;
            var editA = new { title = title + " da sua A", edit.content, edit.topic, edit.summary, edit.seoTitle, edit.seoDescription, version };
            var editB = new { title = title + " da sua B", edit.content, edit.topic, edit.summary, edit.seoTitle, edit.seoDescription, version };
            var concurrent = await Task.WhenAll(SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{id}", editA), SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{id}", editB));
            Check(concurrent.Count(x => x.StatusCode == HttpStatusCode.NoContent) == 1 && concurrent.Count(x => x.StatusCode == HttpStatusCode.Conflict) == 1, "Concurrent edits reject one stale version");
            updated = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{id}");
            Check(updated.GetProperty("coverMediaId").GetGuid() == coverMediaId, "Legacy edits preserve cover");
            version = updated.GetProperty("rowVersion").GetString()!;
            Status(await SendAsync(staff, HttpMethod.Put, $"/api/admin/articles/{id}/publication", new { isPublished = true, version }), HttpStatusCode.Forbidden, "Staff publish denied");
            Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{id}/publication", new { isPublished = true, version }), HttpStatusCode.NoContent, "Publish");
            try
            {
            Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{id}/publication", new { isPublished = false, version }), HttpStatusCode.Conflict, "Stale publication denied");
            var detail = await anonymous.GetFromJsonAsync<JsonElement>("/api/articles/" + slug);
            Check(detail.GetProperty("content").GetString()!.Contains("Noi dung gia da sua"), "Public content updated");
            Status(await anonymous.GetAsync(imageUrl), HttpStatusCode.OK, "Published referenced image public");
            var list = await anonymous.GetFromJsonAsync<JsonElement>("/api/articles");
            Check(list.EnumerateArray().Any(x => x.GetProperty("slug").GetString() == slug), "Published article in public list");
            using var website = new HttpClient { BaseAddress = new Uri("http://127.0.0.1:3000"), Timeout = TimeSpan.FromSeconds(30) };
            var homepage = await website.GetStringAsync("/");
            Check(homepage.Contains(slug) && homepage.Contains(imageUrl), "Published article and cover visible on website homepage");
            var articlePage = await website.GetStringAsync("/bai-viet/" + slug);
            Check(articlePage.Contains("Noi dung gia da sua"), "Website article detail contains content");
            var published = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{id}");
            Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{id}/publication", new { isPublished = false, version = published.GetProperty("rowVersion").GetString() }), HttpStatusCode.NoContent, "Unpublish");
            Status(await anonymous.GetAsync("/api/articles/" + slug), HttpStatusCode.NotFound, "Unpublished article hidden");
            Status(await anonymous.GetAsync(imageUrl), HttpStatusCode.NotFound, "Unpublished media hidden");
            var draftAgain = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{id}");
            var deleteVersion = draftAgain.GetProperty("rowVersion").GetString()!;
            Status(await SendAsync(staff, HttpMethod.Delete, $"/api/admin/articles/{id}", new { version = deleteVersion }), HttpStatusCode.Forbidden, "Staff deletion denied");
            using (var noCsrf = new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/articles/{id}") { Content = JsonContent.Create(new { version = deleteVersion }) })
                Status(await admin.SendAsync(noCsrf), HttpStatusCode.BadRequest, "Delete without CSRF denied");
            Status(await SendAsync(admin, HttpMethod.Delete, $"/api/admin/articles/{id}", new { version }), HttpStatusCode.Conflict, "Stale deletion denied");
            Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{id}/publication", new { isPublished = true, version = deleteVersion }), HttpStatusCode.NoContent, "Republish for deletion");
            var beforeDelete = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{id}");
            deleteVersion = beforeDelete.GetProperty("rowVersion").GetString()!;
            Status(await SendAsync(admin, HttpMethod.Delete, $"/api/admin/articles/{id}", new { version = deleteVersion }), HttpStatusCode.NoContent, "Permanently delete published article");
            Status(await SendAsync(admin, HttpMethod.Delete, $"/api/admin/articles/{id}", new { version = deleteVersion }), HttpStatusCode.NoContent, "Repeated delete is idempotent");
            Status(await admin.GetAsync($"/api/admin/articles/{id}"), HttpStatusCode.NotFound, "Deleted article hidden from admin");
            Status(await anonymous.GetAsync("/api/articles/" + slug), HttpStatusCode.NotFound, "Deleted article hidden publicly");
            Status(await anonymous.GetAsync(imageUrl), HttpStatusCode.NotFound, "Deleted article media hidden publicly");
            await using (var verify = new SangRentalDbContext(options))
            {
                Check(!await verify.Set<Article>().AnyAsync(x => x.Id == id), "Article row permanently deleted");
                Check(!await verify.Set<ArticleMedia>().AnyAsync(x => x.DraftId == id), "Article media rows permanently deleted");
                Check(await verify.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityId == id && x.ActionCode == "Deleted"), "Deletion audit retained");
            }
            }
            finally
            {
                using var response = await admin.GetAsync($"/api/admin/articles/{id}");
                if (response.StatusCode == HttpStatusCode.OK)
                {
                    var current = await response.Content.ReadFromJsonAsync<JsonElement>();
                    if (current.GetProperty("isPublished").GetBoolean())
                        Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/articles/{id}/publication", new { isPublished = false, version = current.GetProperty("rowVersion").GetString() }), HttpStatusCode.NoContent, "Hide test article after check");
                }
            }
            var bulkId = Guid.NewGuid();
            var bulkDraft = new { id = bulkId, title = "Bai xoa nhieu " + suffix, content = "<p>Noi dung gia</p>", topic = "", summary = "", seoTitle = "", seoDescription = "" };
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/articles/", bulkDraft), HttpStatusCode.NoContent, "Create second bulk article");
            var firstRow = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{newId}");
            var secondRow = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/articles/{bulkId}");
            var firstVersion = firstRow.GetProperty("rowVersion").GetString()!; var secondVersion = secondRow.GetProperty("rowVersion").GetString()!;
            var batch = new { items = new[] { new { id = newId, version = firstVersion }, new { id = bulkId, version = secondVersion } } };
            Status(await SendAsync(staff, HttpMethod.Post, "/api/admin/articles/bulk-delete", batch), HttpStatusCode.Forbidden, "Staff bulk delete denied");
            Status(await admin.PostAsJsonAsync("/api/admin/articles/bulk-delete", batch), HttpStatusCode.BadRequest, "Bulk delete without CSRF denied");
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/articles/bulk-delete", new { items = new[] { new { id = newId, version = firstVersion }, new { id = bulkId, version = "stale" } } }), HttpStatusCode.Conflict, "Stale batch rejected");
            Status(await admin.GetAsync($"/api/admin/articles/{newId}"), HttpStatusCode.OK, "Stale batch leaves first article intact");
            Status(await admin.GetAsync($"/api/admin/articles/{bulkId}"), HttpStatusCode.OK, "Stale batch leaves second article intact");
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/articles/bulk-delete", new { items = new[] { new { id = newId, version = firstVersion }, new { id = newId, version = firstVersion } } }), HttpStatusCode.BadRequest, "Duplicate batch ids denied");
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/articles/bulk-delete", batch), HttpStatusCode.NoContent, "Bulk delete succeeds");
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/articles/bulk-delete", batch), HttpStatusCode.NoContent, "Repeated batch is idempotent");
            Status(await admin.GetAsync($"/api/admin/articles/{newId}"), HttpStatusCode.NotFound, "First bulk article removed");
            Status(await admin.GetAsync($"/api/admin/articles/{bulkId}"), HttpStatusCode.NotFound, "Second bulk article removed");
            await using (var verify = new SangRentalDbContext(options))
            {
                Check(!await verify.Set<Article>().AnyAsync(x => x.Id == newId || x.Id == bulkId), "Bulk article records deleted");
                Check(!await verify.Set<ArticleMedia>().AnyAsync(x => x.DraftId == newId), "Bulk media records deleted");
                Check(await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => (x.EntityId == newId || x.EntityId == bulkId) && x.ActionCode == "Deleted") == 2, "Bulk deletion audits retained");
            }
            Console.WriteLine($"PASS: {checks} article publication checks on sangtest. Test draft retained.");
        }
        finally
        {
            using var scope = factory.Services.CreateScope(); var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            foreach (var name in new[] { adminName, staffName })
            {
                var user = await users.FindByNameAsync(name);
                if (user is not null) { user.IsActive = false; Success(await users.UpdateAsync(user)); Success(await users.UpdateSecurityStampAsync(user)); }
            }
        }
    }
}
