#if LEGACY_BLAZOR
extern alias AdminHost;
#endif
#if LEGACY_BLAZOR
using AdminEntryPoint = AdminHost::Program;
#endif
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyCatalogStatusHttpAsync()
    {
        var configuration = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(configuration.GetConnectionString("SangRental"));
        if (connection.DataSource == "localhost,1436") connection.DataSource = "tcp:127.0.0.1,1436";
        if (connection.DataSource is not ("tcp:127.0.0.1,1436" or "127.0.0.1,1436")) throw new InvalidOperationException();
        connection.InitialCatalog = LocalTestDatabaseConfiguration.DatabaseName;
        var suffix = Guid.NewGuid().ToString("N")[..12];
        var adminName = "statusadmin-" + suffix;
        var staffName = "statusstaff-" + suffix;
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using (var db = new SangRentalDbContext(options))
            if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Test database has pending migrations.");
        await using var api = CreateFactory(connection.ConnectionString);
        var password = "Sang!9a" + Guid.NewGuid().ToString("N");
        using (var scope = api.Services.CreateScope())
        {
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
            foreach (var role in new[] { "Admin", "Staff" }) if (!await roles.RoleExistsAsync(role)) Success(await roles.CreateAsync(new IdentityRole<Guid>(role) { Id = Guid.NewGuid() }));
            await CreateUserAsync(users, adminName, password, "Admin");
            await CreateUserAsync(users, staffName, password, "Staff");
        }
        try
        {
        using var admin = Client(api);
        using var staff = Client(api);
        using var anonymous = Client(api);
        step = "catalog authorization and CSRF";
        Status(await anonymous.GetAsync("/api/admin/catalog/management/categories"), HttpStatusCode.Unauthorized, "Anonymous management read denied");
        Status(await anonymous.PostAsJsonAsync("/api/admin/catalog/management/models/draft-with-price", new { }), HttpStatusCode.Unauthorized, "Anonymous draft creation denied");
        step = "login";
        var login = await LoginAsync(admin, adminName, password);
        Status(login, HttpStatusCode.NoContent, "Admin login");
        Status(await LoginAsync(staff, staffName, password), HttpStatusCode.NoContent, "Staff login");
        Status(await staff.GetAsync("/api/admin/catalog/management/categories"), HttpStatusCode.Forbidden, "Staff management read denied");
        Status(await staff.PostAsJsonAsync("/api/admin/catalog/management/models/draft-with-price", new { }), HttpStatusCode.Forbidden, "Staff draft creation denied");
        Status(await admin.PostAsJsonAsync("/api/admin/catalog/management/models/draft-with-price", new { }), HttpStatusCode.BadRequest, "Draft creation without CSRF rejected");
        foreach (var path in new[] { "/api/admin/catalog/management/brands", "/api/admin/catalog/management/models", "/api/admin/catalog/management/vouchers", "/api/admin/fleet/vehicles" })
        {
            Status(await anonymous.GetAsync(path), HttpStatusCode.Unauthorized, "Anonymous read denied " + path);
            Status(await staff.GetAsync(path), HttpStatusCode.Forbidden, "Staff read denied " + path);
        }
        step = "create catalog via API";
        var category = await CreateAsync(admin, "/api/admin/catalog/categories", new { vehicleFamilyCode = "Motorcycle", nameVi = "Status category " + suffix, isActive = true });
        var brand = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "Status brand " + suffix });
        var model = await CreateAsync(admin, "/api/admin/catalog/models", new { categoryId = category, brandId = brand, code = "status-model-" + suffix, commercialName = "Status model", isActive = true });
        var categories = await admin.GetFromJsonAsync<JsonElement>("/api/admin/catalog/categories");
        var row = categories.EnumerateArray().Single(x => x.GetProperty("id").GetGuid() == category);
        var version = row.GetProperty("rowVersion").GetString()!;
        Check(row.GetProperty("status").GetString() == "Active", "Category status exposed");
        step = "status API authorization and concurrency";
        using (var noCsrf = new HttpRequestMessage(HttpMethod.Put, $"/api/admin/catalog/categories/{category}/status")
            { Content = JsonContent.Create(new { status = "Paused" }) })
        {
            noCsrf.Headers.Add("If-Match", '"' + version + '"');
            Status(await admin.SendAsync(noCsrf), HttpStatusCode.BadRequest, "Status change without CSRF rejected");
        }
        await using (var db = new SangRentalDbContext(options))
            Check((await db.Set<VehicleCategory>().SingleAsync(x => x.Id == category)).Status == "Active", "Rejected CSRF leaves status unchanged");
        Status(await SendAsync(staff, HttpMethod.Put, $"/api/admin/catalog/categories/{category}/status", new { status = "Paused" }, version), HttpStatusCode.Forbidden, "Staff status change denied");
        Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/catalog/categories/{category}/status", new { status = "Paused" }, version), HttpStatusCode.NoContent, "Category pause accepted");
        Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/catalog/categories/{category}/status", new { status = "Active" }, version), HttpStatusCode.PreconditionFailed, "Stale status rejected");
        await using (var db = new SangRentalDbContext(options))
            Check((await db.Set<VehicleModel>().SingleAsync(x => x.Id == model)).Status == "Paused", "API pause cascaded");
#if LEGACY_BLAZOR
        step = "status SSR form";
        await using var adminApp = new WebApplicationFactory<AdminEntryPoint>().WithWebHostBuilder(builder =>
        {
            builder.UseContentRoot(Path.GetFullPath("admin/SangRental.Admin"));
            builder.UseEnvironment("Development");
            ConfigureTestServices(builder, connection.ConnectionString);
            builder.ConfigureServices(services => services.PostConfigure<SangRental.Infrastructure.Media.MediaOptions>(options =>
                options.RootPath = Path.GetFullPath(Path.Combine("artifacts", "status-media-tests", suffix))));
        });
        using var blazor = adminApp.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
        blazor.DefaultRequestHeaders.Add("Cookie", login.Headers.GetValues("Set-Cookie").Single(x => x.StartsWith("__Host-SangRental.Admin=")).Split(';')[0]);
        var setupPath = "/catalog?tab=setup";
        var html = await blazor.GetStringAsync(setupPath);
        for (var page = 2; !html.Contains($"status-category-{category}") && html.Contains("Trang sau") && page <= 100; page++)
        {
            setupPath = $"/catalog?tab=setup&page={page}";
            html = await blazor.GetStringAsync(setupPath);
        }
        Check(html.Contains($"status-category-{category}") && html.Contains("Submitted.Status"), "Status form rendered");
        Check(html.Contains("Draft.IsActive"), "Creation checkbox rendered");
        var token = Regex.Match(html, "name=\"__RequestVerificationToken\"[^>]*value=\"([^\"]+)\"");
        Check(token.Success, "Status form CSRF token");
        await using (var db = new SangRentalDbContext(options)) version = Convert.ToBase64String((await db.Set<VehicleCategory>().SingleAsync(x => x.Id == category)).RowVersion);
        var response = await blazor.PostAsync(setupPath, new FormUrlEncodedContent(new Dictionary<string, string>
        {
            ["_handler"] = $"status-category-{category}", ["Submitted.Status"] = "Active", ["Submitted.Version"] = version,
            ["__RequestVerificationToken"] = WebUtility.HtmlDecode(token.Groups[1].Value)
        }));
        Status(response, HttpStatusCode.Redirect, "SSR category restore");
        await using (var db = new SangRentalDbContext(options))
            Check((await db.Set<VehicleModel>().SingleAsync(x => x.Id == model)).Status == "Active", "SSR restore cascaded");
        step = "model status SSR form";
        await using (var db = new SangRentalDbContext(options)) version = Convert.ToBase64String((await db.Set<VehicleModel>().SingleAsync(x => x.Id == model)).RowVersion);
        var selectedHtml = await blazor.GetStringAsync($"/catalog?selected={model}");
        Check(selectedHtml.Contains($"status-model-{model}"), "Selected model status form rendered");
        var modelResponse = await SubmitSsrAsync(blazor, $"/catalog?selected={model}", $"status-model-{model}", new Dictionary<string, string>
        {
            ["Submitted.Status"] = "Discontinued", ["Submitted.Version"] = version
        });
        Status(modelResponse, HttpStatusCode.Redirect, "SSR model discontinue");
        await using (var db = new SangRentalDbContext(options))
            Check((await db.Set<VehicleModel>().SingleAsync(x => x.Id == model)).Status == "Discontinued", "SSR model status saved");
        step = "category creation checkbox";
        var checkedForm = await SubmitSsrAsync(blazor, setupPath, "create-category", new Dictionary<string, string>
        {
            ["Draft.Name"] = "Checkbox on " + suffix, ["Draft.Family"] = "Motorcycle", ["Draft.IsActive"] = "true"
        });
        Status(checkedForm, HttpStatusCode.Redirect, "Checked category creation");
        var uncheckedForm = await SubmitSsrAsync(blazor, setupPath, "create-category", new Dictionary<string, string>
        {
            ["Draft.Name"] = "Checkbox off " + suffix, ["Draft.Family"] = "Motorcycle"
        });
        Status(uncheckedForm, HttpStatusCode.Redirect, "Unchecked category creation");
        await using (var db = new SangRentalDbContext(options))
        {
            Check((await db.Set<VehicleCategory>().SingleAsync(x => x.Code == "checkbox-on-" + suffix)).Status == "Active", "Checked category active");
            Check((await db.Set<VehicleCategory>().SingleAsync(x => x.Code == "checkbox-off-" + suffix)).Status == "Paused", "Unchecked category paused");
        }
        step = "model creation approval checkbox";
        var createHtml = await blazor.GetStringAsync("/catalog/new");
        Check(createHtml.Contains("Draft.ConfirmApproval") && createHtml.Contains("Draft.DailyRate"), "Current model form requires approval and price");
        var createToken = Regex.Match(createHtml, "name=\"__RequestVerificationToken\"[^>]*value=\"([^\"]+)\"");
        Check(createToken.Success, "Model creation CSRF token");
        var code = "approval-model-" + suffix;
        async Task<HttpResponseMessage> SubmitModel(bool approved)
        {
            using var form = new MultipartFormDataContent();
            foreach (var field in new Dictionary<string, string> { ["_handler"] = "create-model", ["__RequestVerificationToken"] = WebUtility.HtmlDecode(createToken.Groups[1].Value),
                ["Draft.Name"] = code, ["Draft.Code"] = code, ["Draft.CategoryId"] = category.ToString(), ["Draft.BrandId"] = brand.ToString(),
                ["Draft.DailyRate"] = "150000", ["Draft.Reason"] = "Test approval", ["Draft.ConfirmApproval"] = approved ? "true" : "false" })
                form.Add(new StringContent(field.Value), field.Key);
            form.Add(new ByteArrayContent(TestImage()), "modelThumbnail", "test.png");
            return await blazor.PostAsync("/catalog/new", form);
        }
        var uncheckedApproval = await SubmitModel(false);
        Status(uncheckedApproval, HttpStatusCode.OK, "Unchecked approval remains on form");
        await using (var db = new SangRentalDbContext(options))
            Check(!await db.Set<VehicleModel>().AnyAsync(x => x.Code == code), "Unchecked approval does not create a model");
        var checkedApproval = await SubmitModel(true);
        Status(checkedApproval, HttpStatusCode.Redirect, "Approved model draft created through SSR");
        await using (var db = new SangRentalDbContext(options))
        {
            var created = await db.Set<VehicleModel>().SingleAsync(x => x.Code == code);
            Check(await db.Set<ModelDailyPrice>().AnyAsync(x => x.VehicleModelId == created.Id && x.DailyRate == 150000m), "Approved draft has initial price");
            Check(await db.Set<VehicleModelImage>().AnyAsync(x => x.VehicleModelId == created.Id && x.IsPrimary && x.IsVisible), "Approved draft has visible primary image");
            Check(checkedApproval.Headers.Location?.OriginalString == "/catalog",
                "Active category does not require separate review to publish model");
            Check(await db.Set<VehicleModelTranslation>().AnyAsync(x => x.VehicleModelId == created.Id && x.Locale == "vi" && x.TranslationStatus == "Reviewed"),
                "Model publication completed for active category");
        }
#endif
        Console.WriteLine($"PASS: {checks} isolated status checks. Fixtures retained in SangRentalAdminNextTest_20261206 for inspection.");
        }
        finally
        {
            using var scope = api.Services.CreateScope();
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            foreach (var name in new[] { adminName, staffName })
            {
                var user = await users.FindByNameAsync(name);
                if (user is null) continue;
                user.IsActive = false;
                Success(await users.UpdateAsync(user));
                Success(await users.UpdateSecurityStampAsync(user));
            }
        }
    }
}
