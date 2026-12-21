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
using SkiaSharp;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyModelImageRetryAsync()
    {
        step = "test database configuration";
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental") ?? throw new InvalidOperationException());
        if (connection.DataSource == "localhost,1436") connection.DataSource = "tcp:127.0.0.1,1436";
        if (connection.DataSource is not ("tcp:127.0.0.1,1436" or "127.0.0.1,1436")) throw new InvalidOperationException();
        connection.InitialCatalog = LocalTestDatabaseConfiguration.DatabaseName;
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using (var db = new SangRentalDbContext(options))
            if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException();
        var suffix = Guid.NewGuid().ToString("N")[..12];
        var username = "image-retry-" + suffix;
        var password = "Sang!9a" + Guid.NewGuid().ToString("N");
        await using var factory = CreateFactory(connection.ConnectionString);
        try
        {
            step = "create test user";
            using (var scope = factory.Services.CreateScope())
                await CreateUserAsync(scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>(), username, password, "Admin");
            using var admin = Client(factory);
            using var anonymous = Client(factory);
            Status(await LoginAsync(admin, username, password), HttpStatusCode.NoContent, "Admin logged in");
            var category = await CreateAsync(admin, "/api/admin/catalog/categories", new { vehicleFamilyCode = "Motorcycle", nameVi = "Retry " + suffix, isActive = true });
            var brand = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "Retry " + suffix });
            var model = await CreateAsync(admin, "/api/admin/catalog/models", new { categoryId = category, brandId = brand, code = "retry-" + suffix, commercialName = "Retry test", isActive = true });
            var path = $"/api/admin/catalog/models/{model}/images";
            var id = Guid.NewGuid();
            async Task<HttpResponseMessage> Upload(byte[] image, bool csrf = true)
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, path);
                var multipart = new MultipartFormDataContent();
                multipart.Add(new ByteArrayContent(image), "file", "test.png");
                request.Content = multipart;
                request.Headers.Add("Idempotency-Key", id.ToString());
                if (csrf) request.Headers.Add("X-CSRF-TOKEN", (await admin.GetFromJsonAsync<JsonElement>("/auth/csrf")).GetProperty("requestToken").GetString());
                return await admin.SendAsync(request);
            }
            step = "idempotency and authorization";
            Status(await anonymous.GetAsync(path + $"/requests/{id}"), HttpStatusCode.Unauthorized, "Anonymous lookup denied");
            Status(await admin.GetAsync(path + $"/requests/{id}"), HttpStatusCode.NotFound, "Upload initially absent");
            Status(await Upload(TestImage(), false), HttpStatusCode.BadRequest, "Upload requires CSRF");
            var attempts = await Task.WhenAll(Upload(TestImage()), Upload(TestImage()));
            foreach (var response in attempts)
            {
                Status(response, HttpStatusCode.Created, "Concurrent upload returns success");
                Check((await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid() == id, "Same request returns same image");
            }
            Status(await admin.GetAsync(path + $"/requests/{id}"), HttpStatusCode.OK, "Lost response can be reconciled");
            await using (var db = new SangRentalDbContext(options))
            {
                Check(await db.Set<VehicleModelImage>().CountAsync(x => x.Id == id) == 1, "Exactly one image is stored");
                Check(await db.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityId == id && x.ActionCode == "Uploaded") == 1, "Exactly one upload is audited");
            }
            using var bitmap = new SKBitmap(2, 3);
            bitmap.Erase(SKColors.Blue);
            using var image = SKImage.FromBitmap(bitmap);
            using var data = image.Encode(SKEncodedImageFormat.Png, 100);
            Status(await Upload(data.ToArray()), HttpStatusCode.Conflict, "Different image with same key rejected");
            Console.WriteLine($"PASS: {checks} image retry SQL/API checks.");
        }
        finally
        {
            using var scope = factory.Services.CreateScope();
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            var user = await users.FindByNameAsync(username);
            if (user is not null) { user.IsActive = false; await users.UpdateAsync(user); await users.UpdateSecurityStampAsync(user); }
        }
    }
}
