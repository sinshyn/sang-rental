using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class DeliveryFeeEndpoints
{
    public sealed record UpdateDeliveryFee(DeliveryFeeBand[]? Bands, string? Version);

    public static void MapDeliveryFeeEndpoints(this WebApplication app)
    {
        app.MapGet("/api/admin/delivery-fees", async (SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var settings = await db.Set<DeliveryFeeSettings>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == 1, ct);
            var bands = settings is null ? [new DeliveryFeeBand(10000, 0), new DeliveryFeeBand(null, 20000)]
                : JsonSerializer.Deserialize<DeliveryFeeBand[]>(settings.BandsJson);
            if (bands is null) return Results.Problem(statusCode: 503);
            return Results.Ok(new { bands, version = settings is null ? null : Convert.ToBase64String(settings.RowVersion) });
        }).RequireAuthorization(AdminIdentityServices.ManageBookingLocations);

        app.MapPut("/api/admin/delivery-fees", async (UpdateDeliveryFee request, SangRentalDbContext db,
            ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin && !actor.CanManageBookingLocations) return Results.Forbid();
            if (request.Bands is not { Length: >= 1 and <= 10 }
                || request.Bands.Any(b => b is null || b.Fee > 1_000_000_000m || decimal.Truncate(b.Fee) != b.Fee))
                throw new ValidationException();
            try { _ = DeliveryFeePolicy.Calculate(0, request.Bands); }
            catch (ArgumentException) { throw new ValidationException(); }
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var settings = await db.Set<DeliveryFeeSettings>().SingleOrDefaultAsync(x => x.Id == 1, ct);
            if (settings is null)
            {
                if (request.Version is not null) return Results.Conflict();
                settings = new DeliveryFeeSettings(); db.Add(settings);
            }
            else if (request.Version != Convert.ToBase64String(settings.RowVersion)) return Results.Conflict();
            settings.BandsJson = JsonSerializer.Serialize(request.Bands);
            db.Add(new CatalogFleetAuditEvent { EntityType = "DeliveryFeeSettings", EntityId = Guid.Empty,
                ActionCode = "Updated", ActorReference = actor.Reference, OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageBookingLocations).AddEndpointFilter<SecureMutationFilter>();
    }
}
