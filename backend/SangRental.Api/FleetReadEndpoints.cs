using Microsoft.EntityFrameworkCore;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class FleetReadEndpoints
{
    public static void MapFleetReadEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/admin/fleet").RequireAuthorization(AdminIdentityServices.ManageFleetPage);
        group.MapGet("/maintenance/{id:guid}/detail", async (Guid id, SangRentalDbContext db, CancellationToken ct) =>
        {
            var episode = await db.Set<MaintenanceEpisode>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (episode is null) return Results.NotFound();
            var tasks = await db.Set<MaintenanceChecklistItem>().AsNoTracking().Where(x => x.MaintenanceEpisodeId == id)
                .OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id).ToListAsync(ct);
            return Results.Ok(new { episode.Id, vehicleId = episode.PhysicalVehicleId, status = episode.StatusCode,
                episode.ScheduledStartUtc, episode.ScheduledEndUtc, episode.ActualEndUtc, episode.Reason,
                rowVersion = Convert.ToBase64String(episode.RowVersion), tasks = tasks.Select(x => new { x.Id, title = x.TitleSnapshotVi, status = x.StatusCode, x.Note, x.SkipReason, rowVersion = Convert.ToBase64String(x.RowVersion) }) });
        });
    }
}
