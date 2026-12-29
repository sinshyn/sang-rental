using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyVehicleEngineProfileAsync(string connection, DbContextOptions<SangRentalDbContext> options, Guid vehicleId, Guid modelId)
    {
        step = "vehicle engine profile";
        try
        {
            await using var app = CreateFactory(connection).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "VehicleEngineAdmin"; o.DefaultChallengeScheme = "VehicleEngineAdmin"; })
                    .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("VehicleEngineAdmin", _ => { })));
            using var admin = Client(app);
            var path = $"/api/admin/fleet/vehicles/{vehicleId}";
            await using var anonymousApp = CreateFactory(connection);
            using var anonymous = Client(anonymousApp);
            using (var denied = await anonymous.PutAsJsonAsync(path + "/profile", new { modelId, engineNumber = "TEST", updateEngineNumber = true, reason = "Test" })) Check(denied.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous engine update is forbidden");
            async Task<VehicleDetails> Details() => (await admin.GetFromJsonAsync<VehicleDetails>(path))!;
            var original = await Details();
            var updatedRequest = new { modelId, engineNumber = "  SYNTHETIC-ENGINE  ", updateEngineNumber = true, reason = "Synthetic engine update" };
            using (var noCsrf = await admin.PutAsJsonAsync(path + "/profile", updatedRequest)) Check(noCsrf.StatusCode == HttpStatusCode.BadRequest, "Engine update requires CSRF");
            using (var updated = await SendAsync(admin, HttpMethod.Put, path + "/profile", updatedRequest, original.RowVersion)) Check(updated.StatusCode == HttpStatusCode.NoContent, "Engine update succeeds");
            var current = await Details();
            Check(current.EngineNumber == "SYNTHETIC-ENGINE", "Engine number is trimmed and saved");
            using (var stale = await SendAsync(admin, HttpMethod.Put, path + "/profile", updatedRequest, original.RowVersion)) Check(stale.StatusCode == HttpStatusCode.PreconditionFailed, "Engine update rejects stale version");
            using (var legacy = await SendAsync(admin, HttpMethod.Put, path + "/profile", new { modelId, reason = "Legacy client" }, current.RowVersion)) Check(legacy.StatusCode == HttpStatusCode.NoContent, "Legacy profile update succeeds");
            current = await Details();
            Check(current.EngineNumber == "SYNTHETIC-ENGINE", "Legacy client does not clear engine number");
            using (var invalid = await SendAsync(admin, HttpMethod.Put, path + "/profile", new { modelId, engineNumber = new string('X', 101), updateEngineNumber = true, reason = "Too long" }, current.RowVersion)) Check(invalid.StatusCode == HttpStatusCode.BadRequest, "Engine number length is validated");
            using (var cleared = await SendAsync(admin, HttpMethod.Put, path + "/profile", new { modelId, engineNumber = "", updateEngineNumber = true, reason = "Clear synthetic engine" }, current.RowVersion)) Check(cleared.StatusCode == HttpStatusCode.NoContent, "Engine number can be cleared explicitly");
            Check((await Details()).EngineNumber is null, "Explicit clear is persisted");
            await using var db = new SangRentalDbContext(options);
            Check(await db.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "PhysicalVehicle" && x.EntityId == vehicleId && x.ActionCode == "ProfileUpdated") == 3, "Profile changes are audited");
            Console.WriteLine("PASS vehicle engine profile validation, CSRF, version, audit and legacy compatibility.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "PhysicalVehicle" && x.EntityId == vehicleId && x.ActionCode == "ProfileUpdated").ExecuteDeleteAsync();
        }
    }
}
