using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.Notifications;
using SangRental.Infrastructure.Notifications;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Api;

public static class NotificationEndpoints
{
    public sealed record ReconcileRequest(Guid RequestId, string? Version, bool ProviderAccepted, string? Reason);

    public static void MapNotificationEndpoints(this WebApplication app)
    {
        app.MapGet("/api/admin/notification-reconciliations", async (int? page, SangRentalDbContext db, NotificationOutboxService outbox, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var currentPage = page ?? 1;
            if (currentPage is < 1 or > 100000) return Results.BadRequest();
            var items = await db.Set<NotificationOutbox>().AsNoTracking().Where(x => x.Status == "Unknown")
                .OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id).Skip((currentPage - 1) * 15).Take(16)
                .Select(x => new { x.Id, x.Attempts, x.CreatedAtUtc, x.RowVersion, x.EncryptedPayload }).ToListAsync(ct);
            return Results.Ok(new { items = items.Take(15).Select(x => new { x.Id, x.Attempts, x.CreatedAtUtc,
                recipient = outbox.GetRecipientForReconciliation(x.EncryptedPayload), version = Convert.ToBase64String(x.RowVersion) }), hasNext = items.Count > 15 });
        }).RequireAuthorization("AdminAccess");
        app.MapPost("/api/admin/notification-reconciliations/{id:guid}", async (Guid id, ReconcileRequest request,
            NotificationOutboxService outbox, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin) return Results.Forbid();
            byte[] version;
            try { version = Convert.FromBase64String(request.Version ?? ""); }
            catch (FormatException) { throw new ValidationException(); }
            await outbox.ReconcileAsync(id, request.RequestId, version, request.ProviderAccepted, request.Reason?.Trim() ?? "", actor.Reference, ct);
            return Results.NoContent();
        }).RequireAuthorization("AdminAccess").AddEndpointFilter<SecureMutationFilter>();
    }
}
