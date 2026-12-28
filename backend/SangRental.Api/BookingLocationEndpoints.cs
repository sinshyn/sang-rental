using System.Data;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class BookingLocationEndpoints
{
    public sealed record UpdateLocations(BookingLocation[]? Locations, string? Version);
    private static readonly string[] Defaults = BookingLocationPolicy.Defaults;

    public static void MapBookingLocationEndpoints(this WebApplication app)
    {
        app.MapGet("/api/booking-locations", async (SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var item = await db.Set<BookingLocationSettings>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == 1, ct);
            return Results.Ok(item is null ? Defaults : BookingLocationPolicy.Read(item.LocationsJson).Select(x => x.Name).ToArray());
        }).AllowAnonymous();
        app.MapGet("/api/admin/booking-locations", async (SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var item = await db.Set<BookingLocationSettings>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == 1, ct);
            return Results.Ok(new { locations = item is null ? Defaults.Select(x => new BookingLocation(x, 0)).ToArray() : BookingLocationPolicy.Read(item.LocationsJson), version = item is null ? null : Convert.ToBase64String(item.RowVersion) });
        }).RequireAuthorization(AdminIdentityServices.ManageBookingLocations);
        app.MapPut("/api/admin/booking-locations", async (UpdateLocations request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (request.Locations is null || request.Locations.Length > 50 || request.Locations.Any(x => x is null || string.IsNullOrWhiteSpace(x.Name) || x.Name.Trim().Length > 400 || x.Name.Any(char.IsControl) || x.Fee < 0 || x.Fee > 100000000 || decimal.Truncate(x.Fee) != x.Fee)) return Results.BadRequest();
            var locations = request.Locations.Select(x => x with { Name = x.Name.Trim() }).ToArray();
            if (locations.Select(x => x.Name).Distinct(StringComparer.OrdinalIgnoreCase).Count() != locations.Length) return Results.BadRequest();
            var json = JsonSerializer.Serialize(locations);
            if (json.Length > 25000) return Results.BadRequest();
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            await SqlApplicationLock.AcquireAsync(db, "SangRental:BookingLocationSettings", ct);
            var item = await db.Set<BookingLocationSettings>().SingleOrDefaultAsync(x => x.Id == 1, ct);
            if (item is null) { if (request.Version is not null) return Results.Conflict(); item = new BookingLocationSettings(); db.Add(item); }
            else if (request.Version != Convert.ToBase64String(item.RowVersion)) return Results.Conflict();
            item.LocationsJson = json;
            db.Add(new CatalogFleetAuditEvent { EntityType = "BookingLocations", EntityId = Guid.Empty, ActionCode = "Updated", ActorReference = actor.Reference, OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageBookingLocations).AddEndpointFilter<SecureMutationFilter>();
    }
}
