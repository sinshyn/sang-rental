using System.Data;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Infrastructure.Security;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

public static class CatalogOrderEndpoint
{
    public sealed record VersionItem(Guid Id, string Version);
    public sealed record MoveRequest(Guid Id, int Position, List<VersionItem> Items);
    public sealed record OrderItem(Guid Id, string Version);

    public static void MapCatalogOrderEndpoint(this IEndpointRouteBuilder endpoints) =>
        endpoints.MapPut("/api/admin/catalog/model-order", MoveAsync).RequireAuthorization(AdminIdentityServices.ManageModels);

    private static async Task<IResult> MoveAsync(MoveRequest request, HttpContext context, IAntiforgery antiforgery,
        SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock, CancellationToken ct)
    {
        context.Response.Headers.CacheControl = "no-store";
        if (!context.Request.IsHttps) return Results.BadRequest();
        try { await antiforgery.ValidateRequestAsync(context); }
        catch (AntiforgeryValidationException) { return Results.BadRequest(); }
        var actor = actors.GetRequiredActor();
        if (!actor.IsAdmin && !actor.CanManageModels) return Results.Forbid();
        if (request.Items is null || request.Id == Guid.Empty || request.Position < 1) return Results.BadRequest();
        try
        {
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Catalog:ModelOrder", ct);
            var models = await db.Set<VehicleModel>().OrderBy(x => x.DisplayOrder).ThenBy(x => x.Id).ToListAsync(ct);
            if (request.Position > models.Count || request.Items.Count != models.Count ||
                request.Items.Select(x => x.Id).Distinct().Count() != models.Count) return Results.Conflict();
            var versions = request.Items.ToDictionary(x => x.Id, x => x.Version);
            if (models.Any(x => !versions.TryGetValue(x.Id, out var version) || version != Convert.ToBase64String(x.RowVersion))) return Results.Conflict();
            var model = models.FirstOrDefault(x => x.Id == request.Id);
            if (model is null) return Results.Conflict();
            models.Remove(model);
            models.Insert(request.Position - 1, model);
            for (var i = 0; i < models.Count; i++) models[i].DisplayOrder = i + 1;
            db.Add(new CatalogFleetAuditEvent { EntityType = "VehicleModel", EntityId = model.Id, ActionCode = "DisplayOrderChanged", ActorReference = actor.Reference, OccurredAtUtc = clock.GetUtcNow().UtcDateTime, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.Ok(models.Select(x => new OrderItem(x.Id, Convert.ToBase64String(x.RowVersion))));
        }
        catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
        catch (SqlException) { return Results.StatusCode(503); }
        catch (InvalidOperationException) { return Results.Conflict(); }
    }
}
