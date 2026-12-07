using System.Net;
using System.Net.Http.Json;
using System.Net.Http.Headers;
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
    private static async Task VerifyContentBrowserAsync(string connection, string username, string password, Guid model, string code)
    {
        var frontend = Environment.GetEnvironmentVariable("SANG_TEST_FRONTEND") ?? throw new InvalidOperationException("Set SANG_TEST_FRONTEND to an isolated built frontend");
        var start = new System.Diagnostics.ProcessStartInfo("node", "tests/SangRental.Identity.Integration/content-media-browser.cjs")
        { UseShellExecute = false, RedirectStandardOutput = true, RedirectStandardError = true, WorkingDirectory = Directory.GetCurrentDirectory() };
        start.Environment["SANG_TEST_CONNECTION"] = connection;
        start.Environment["SANG_TEST_USER"] = username;
        start.Environment["SANG_TEST_PASSWORD"] = password;
        start.Environment["SANG_TEST_MODEL"] = model.ToString();
        start.Environment["SANG_TEST_CODE"] = code;
        start.Environment["SANG_TEST_FRONTEND"] = frontend;
        using var process = System.Diagnostics.Process.Start(start) ?? throw new InvalidOperationException("Browser test process could not start");
        var stdout = process.StandardOutput.ReadToEndAsync(); var stderr = process.StandardError.ReadToEndAsync();
        using var timeout = new CancellationTokenSource(TimeSpan.FromMinutes(2));
        try { await process.WaitForExitAsync(timeout.Token); }
        catch (OperationCanceledException) { process.Kill(entireProcessTree: true); throw new CheckFailedException("Browser test timed out"); }
        var output = await stdout; var error = await stderr;
        if (process.ExitCode != 0) throw new CheckFailedException("Browser test failed: " + error + " " + output);
        Console.WriteLine(output.Trim());
        checks++;
    }

    private static async Task VerifyContentMediaAsync(bool browser)
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental") ?? throw new InvalidOperationException("Missing local SQL connection"));
        if (connection.DataSource is not ("localhost,1436" or "tcp:127.0.0.1,1436" or "127.0.0.1,1436")) throw new InvalidOperationException("Invalid test server");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = LocalTestDatabaseConfiguration.DatabaseName;
        var dbOptions = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using (var check = new SangRentalDbContext(dbOptions))
            if ((await check.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Test database has pending migrations; review required.");
        await using var factory = CreateFactory(connection.ConnectionString);
        var suffix = Guid.NewGuid().ToString("N")[..12];
        var username = "content-" + suffix;
        var password = "Sang!9a" + Guid.NewGuid().ToString("N");
        Guid userId;
        using (var scope = factory.Services.CreateScope())
        {
            var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
            if (!await roles.RoleExistsAsync("Admin")) Success(await roles.CreateAsync(new IdentityRole<Guid>("Admin") { Id = Guid.NewGuid() }));
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            userId = await CreateUserAsync(users, username, password, "Admin");
            if (!await roles.RoleExistsAsync("Staff")) Success(await roles.CreateAsync(new IdentityRole<Guid>("Staff") { Id = Guid.NewGuid() }));
            await CreateUserAsync(users, "content-staff-" + suffix, password, "Staff");
        }
        try
        {
            using var admin = Client(factory); using var anonymous = Client(factory); using var staff = Client(factory);
            Status(await LoginAsync(admin, username, password), HttpStatusCode.NoContent, "Content admin login");
            Status(await LoginAsync(staff, "content-staff-" + suffix, password), HttpStatusCode.NoContent, "Content staff login");
            var category = await CreateAsync(admin, "/api/admin/catalog/categories", new { vehicleFamilyCode = "Motorcycle", nameVi = "Loai media " + suffix, isActive = true });
            var brand = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "Media brand " + suffix });
            var model = await CreateAsync(admin, "/api/admin/catalog/models", new { categoryId = category, brandId = brand, code = "media-" + suffix, commercialName = "Media Test" });
            var path = $"/api/admin/content-media/model/{model}";
            async Task<HttpResponseMessage> Upload(HttpClient client, byte[] bytes, string name, bool token = true)
            {
                using var body = new MultipartFormDataContent(); body.Add(new ByteArrayContent(bytes), "upload", name);
                using var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = body };
                if (token) { var csrf = await client.GetFromJsonAsync<JsonElement>("/auth/csrf"); request.Headers.Add("X-CSRF-TOKEN", csrf.GetProperty("requestToken").GetString()); }
                return await client.SendAsync(request);
            }
            Status(await Upload(anonymous, TestImage(), "image.png", false), HttpStatusCode.Unauthorized, "Anonymous upload denied");
            Status(await Upload(staff, TestImage(), "image.png"), HttpStatusCode.Forbidden, "Staff upload denied");
            Status(await Upload(admin, TestImage(), "image.png", false), HttpStatusCode.BadRequest, "CSRF upload denied");
            Status(await Upload(admin, [1,2,3,4], "bad.mp4"), HttpStatusCode.BadRequest, "Invalid video denied");
            using var imageUpload = await Upload(admin, TestImage(), "image.png");
            Status(imageUpload, HttpStatusCode.OK, "Image upload");
            var imageUrl = (await imageUpload.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("url").GetString()!;
            byte[] video = [0,0,0,16,102,116,121,112,105,115,111,109,0,0,0,0,0,0,0,9,109,111,111,118,1,0,0,0,9,109,100,97,116,2];
            using var videoUpload = await Upload(admin, video, "video.mp4");
            Status(videoUpload, HttpStatusCode.OK, "Video upload");
            var videoUrl = (await videoUpload.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("url").GetString()!;
            Status(await anonymous.GetAsync(videoUrl), HttpStatusCode.NotFound, "Draft media inaccessible");
            Status(await admin.GetAsync(videoUrl), HttpStatusCode.OK, "Admin draft preview");
            await using (var db = new SangRentalDbContext(dbOptions))
            {
                var modelRow = await db.Set<VehicleModel>().SingleAsync(x => x.Id == model); modelRow.Status = "Active";
                var categoryRow = await db.Set<VehicleCategory>().SingleAsync(x => x.Id == category); categoryRow.Status = "Active";
                var translation = new VehicleModelTranslation { VehicleModelId = model, Locale = "vi", DisplayName = "Media Test", Slug = "media-" + suffix }; db.Add(translation);
                translation.TranslationStatus = "Reviewed"; translation.SourceRevision = modelRow.ContentRevision;
                translation.Description = CatalogRichText.ForStorage($"<p>Test</p><figure class=\"image\"><img src=\"{imageUrl}\"></figure><video controls src=\"{videoUrl}\"></video>");
                var categoryTranslation = await db.Set<VehicleCategoryTranslation>().SingleAsync(x => x.VehicleCategoryId == category && x.Locale == "vi");
                categoryTranslation.TranslationStatus = "Reviewed"; categoryTranslation.SourceRevision = categoryRow.ContentRevision;
                db.Add(new VehicleModelImage { VehicleModelId = model, StorageKey = "fixture", ContentHash = new byte[32], MediaType = "image/webp", Width = 1, Height = 1, IsVisible = true, CreatedByReference = userId.ToString() });
                await db.SaveChangesAsync();
                Check(translation.Description!.Contains(videoUrl) && translation.Description.Contains(imageUrl), "Sanitizer preserves owned media references");
            }
            Status(await anonymous.GetAsync(imageUrl), HttpStatusCode.OK, "Published image available");
            using var range = new HttpRequestMessage(HttpMethod.Get, videoUrl); range.Headers.Range = new RangeHeaderValue(4, 7);
            using var partial = await anonymous.SendAsync(range);
            Status(partial, HttpStatusCode.PartialContent, "Video range supported");
            Check((await partial.Content.ReadAsByteArrayAsync()).SequenceEqual(video[4..8]), "Video range bytes match");
            await using (var db = new SangRentalDbContext(dbOptions))
            {
                var row = await db.Set<VehicleModelTranslation>().SingleAsync(x => x.VehicleModelId == model && x.Locale == "vi");
                row.Description = CatalogRichText.ForStorage("<p>No media</p>"); await db.SaveChangesAsync();
            }
            Status(await anonymous.GetAsync(videoUrl), HttpStatusCode.NotFound, "Unreferenced media inaccessible");
            await using (var db = new SangRentalDbContext(dbOptions))
            {
                var row = await db.Set<VehicleModelTranslation>().SingleAsync(x => x.VehicleModelId == model && x.Locale == "vi");
                row.Description = CatalogRichText.ForStorage($"<video controls src=\"{videoUrl}\"></video>"); await db.SaveChangesAsync();
            }
            await using (var db = new SangRentalDbContext(dbOptions)) { (await db.Set<VehicleModel>().SingleAsync(x => x.Id == model)).Status = "Paused"; await db.SaveChangesAsync(); }
            Status(await anonymous.GetAsync(videoUrl), HttpStatusCode.NotFound, "Paused model hides video");
            if (browser)
            {
                await using (var db = new SangRentalDbContext(dbOptions))
                {
                    (await db.Set<VehicleModel>().SingleAsync(x => x.Id == model)).Status = "Active";
                    var translation = await db.Set<VehicleModelTranslation>().SingleAsync(x => x.VehicleModelId == model && x.Locale == "vi");
                    translation.Description = null;
                    await db.SaveChangesAsync();
                }
                await VerifyContentBrowserAsync(connection.ConnectionString, username, password, model, "media-" + suffix);
            }
            Console.WriteLine($"PASS: {checks} content media integration checks.");
        }
        finally
        {
            using var scope = factory.Services.CreateScope(); var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            var user = await users.FindByIdAsync(userId.ToString());
            if (user is not null) { user.IsActive = false; Success(await users.UpdateAsync(user)); Success(await users.UpdateSecurityStampAsync(user)); }
            var staff = await users.FindByNameAsync("content-staff-" + suffix);
            if (staff is not null) { staff.IsActive = false; Success(await users.UpdateAsync(staff)); Success(await users.UpdateSecurityStampAsync(staff)); }
        }
    }
}
