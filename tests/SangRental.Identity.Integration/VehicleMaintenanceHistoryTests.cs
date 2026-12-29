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
    private static async Task VerifyMaintenanceHistoryAsync(string connection, DbContextOptions<SangRentalDbContext> options, Guid vehicleId)
    {
        step = "maintenance history creation";
        try
        {
            await using var app = CreateFactory(connection).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "MaintenanceHistoryAdmin"; o.DefaultChallengeScheme = "MaintenanceHistoryAdmin"; })
                    .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("MaintenanceHistoryAdmin", _ => { })));
            using var admin = Client(app);
            using var second = Client(app);
            var path = $"/api/admin/fleet/vehicles/{vehicleId}/maintenance";
            var start = DateTime.UtcNow.AddDays(2);
            var request = new { scheduledStartUtc = start, scheduledEndUtc = start.AddHours(1), reason = "Synthetic maintenance history" };
            await using var anonymousApp = CreateFactory(connection);
            using var anonymous = Client(anonymousApp);
            using (var denied = await anonymous.PostAsJsonAsync(path, request)) Check(denied.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous maintenance creation is forbidden");
            using (var noCsrf = await admin.PostAsJsonAsync(path, request)) Check(noCsrf.StatusCode == HttpStatusCode.BadRequest, "Maintenance creation requires CSRF");
            var responses = await Task.WhenAll(SendAsync(admin, HttpMethod.Post, path, request), SendAsync(second, HttpMethod.Post, path, request));
            Check(responses.Count(x => x.StatusCode == HttpStatusCode.Created) == 1 && responses.Count(x => x.StatusCode == HttpStatusCode.Conflict) == 1, "Concurrent overlapping maintenance creates only one schedule");
            foreach (var response in responses) response.Dispose();
            var history = await admin.GetFromJsonAsync<List<MaintenanceSummary>>(path);
            Check(history is { Count: 1 } && history[0].Reason == request.reason && history[0].ScheduledStartUtc == start, "Maintenance history returns title and scheduled date");
            await using var db = new SangRentalDbContext(options);
            var episodeId = history![0].Id;
            Check(await db.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "MaintenanceEpisode" && x.EntityId == episodeId && x.ActionCode == "Scheduled") == 1, "Maintenance creation is audited");
            Console.WriteLine("PASS maintenance history title, date, permission, CSRF and overlap concurrency.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            var ids = await db.Set<MaintenanceEpisode>().Where(x => x.PhysicalVehicleId == vehicleId).Select(x => x.Id).ToArrayAsync();
            await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "MaintenanceEpisode" && ids.Contains(x.EntityId) && x.ActionCode == "Scheduled").ExecuteDeleteAsync();
            await db.Set<MaintenanceEpisode>().Where(x => x.PhysicalVehicleId == vehicleId && ids.Contains(x.Id)).ExecuteDeleteAsync();
        }
    }
}
