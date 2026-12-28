using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using SangRental.Application.Media;
using SangRental.Infrastructure.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class CustomerReviewEndpoints
{
    public sealed record CreateReview(string? CustomerName, string? Content, int Rating, string? Source, bool ConfirmedAuthentic);
    public sealed record ChangePublication(bool IsPublished, string? Version, bool ConfirmedAuthentic);
    public sealed record UpdateContent(string? Content, string? Version);
    public sealed record DeleteReview(string? Version);

    public static void MapCustomerReviewEndpoints(this WebApplication app)
    {
        app.MapGet("/api/customer-reviews", async (SangRentalDbContext db, CancellationToken ct) =>
            Results.Ok(await db.Set<CustomerReview>().AsNoTracking().Where(x => x.IsPublished)
                .OrderByDescending(x => x.CreatedAtUtc).ThenByDescending(x => x.Id).Take(5)
                .Select(x => new { x.Id, x.CustomerName, x.Content, x.Rating, hasAvatar = x.AvatarStorageKey != null }).ToListAsync(ct)));
        app.MapGet("/api/customer-reviews/{id:guid}/avatar", async (Guid id, HttpContext context, SangRentalDbContext db, IMediaStorage storage, CancellationToken ct) =>
        {
            var review = await db.Set<CustomerReview>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            var canManage = context.User.IsInRole("Admin") || (context.User.IsInRole("Manager") || context.User.IsInRole("Staff")) && context.User.HasClaim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageCustomerReviews);
            if (review?.AvatarStorageKey is null || review.AvatarMediaType is null || !review.IsPublished && !canManage) return Results.NotFound();
            try { return Results.Stream(await storage.OpenCatalogReadAsync(review.AvatarStorageKey, ct), review.AvatarMediaType); }
            catch (Exception e) when (e is FileNotFoundException or DirectoryNotFoundException or MediaValidationException) { return Results.NotFound(); }
            catch (IOException) { return Results.StatusCode(503); }
        });
        var admin = app.MapGroup("/api/admin/customer-reviews").RequireAuthorization(AdminIdentityServices.ManageCustomerReviews);
        admin.MapGet("/", async (SangRentalDbContext db, CancellationToken ct) =>
            Results.Ok((await db.Set<CustomerReview>().AsNoTracking().OrderByDescending(x => x.CreatedAtUtc).ThenByDescending(x => x.Id).Take(200).ToListAsync(ct))
                .Select(x => new { x.Id, x.CustomerName, x.Content, x.Rating, x.Source, x.IsPublished, x.CreatedAtUtc, hasAvatar = x.AvatarStorageKey != null, version = Convert.ToBase64String(x.RowVersion) })));
        admin.MapPost("/{id:guid}/avatar", async (Guid id, HttpContext context, SangRentalDbContext db, IImageProcessingService images, IMediaStorage storage, IOptions<MediaOptions> options, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (!options.Value.Enabled) return Results.StatusCode(503);
            if (context.Request.ContentLength > options.Value.MaxUploadBytes + 65536) return Results.StatusCode(413);
            var max = context.Features.Get<IHttpMaxRequestBodySizeFeature>();
            if (max is { IsReadOnly: false }) max.MaxRequestBodySize = options.Value.MaxUploadBytes + 65536;
            var form = await context.Request.ReadFormAsync(ct);
            if (form.Files.Count != 1 || form.Files[0].Name != "image" || form.Files[0].Length <= 0 || form.Files[0].Length > options.Value.MaxUploadBytes) return Results.BadRequest();
            var review = await db.Set<CustomerReview>().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (review is null) return Results.NotFound();
            if (Convert.ToBase64String(review.RowVersion) != form["version"].ToString()) return Results.Conflict();
            await using var file = form.Files[0].OpenReadStream();
            PreparedMedia prepared;
            try { prepared = (await images.PrepareAsync(file, form.Files[0].FileName, MediaPurpose.Catalog, ct)) with { Purpose = MediaPurpose.Content }; }
            catch (MediaValidationException e) { return Results.BadRequest(new { code = e.Code }); }
            var stored = await storage.SaveNewAsync(prepared, ct);
            review.AvatarStorageKey = stored.StorageKey;
            review.AvatarMediaType = stored.MediaType;
            db.Add(Audit(id, "AvatarUpdated", actor.Reference));
            try { await db.SaveChangesAsync(ct); }
            catch (DbUpdateConcurrencyException) { await storage.DeleteUncommittedAsync(stored, ct); return Results.Conflict(); }
            catch { await storage.DeleteUncommittedAsync(stored, ct); throw; }
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        admin.MapPost("/", async (CreateReview request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            var name = request.CustomerName?.Trim() ?? "";
            var content = request.Content?.Trim() ?? "";
            var source = request.Source?.Trim() ?? "";
            if (name.Length is < 1 or > 120 || content.Length is < 1 or > 2000 || source.Length > 500 || request.Rating is < 1 or > 5)
                return Results.BadRequest();
            var review = new CustomerReview { CustomerName = name, Content = content, Rating = request.Rating, Source = source, IsPublished = true, CreatedAtUtc = DateTime.UtcNow, CreatedByReference = actor.Reference };
            db.Add(review);
            db.Add(Audit(review.Id, "Created", actor.Reference));
            db.Add(Audit(review.Id, "Published", actor.Reference));
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/admin/customer-reviews/{review.Id}", new { review.Id });
        }).AddEndpointFilter<SecureMutationFilter>();
        admin.MapPut("/{id:guid}/content", async (Guid id, UpdateContent request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            var content = request.Content?.Trim() ?? "";
            if (content.Length is < 1 or > 2000 || string.IsNullOrWhiteSpace(request.Version)) return Results.BadRequest();
            var review = await db.Set<CustomerReview>().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (review is null) return Results.NotFound();
            if (Convert.ToBase64String(review.RowVersion) != request.Version) return Results.Conflict();
            if (review.Content == content) return Results.NoContent();
            review.Content = content;
            db.Add(Audit(id, "ContentUpdated", actor.Reference));
            try { await db.SaveChangesAsync(ct); } catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        admin.MapDelete("/{id:guid}", async (Guid id, [FromBody] DeleteReview request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (string.IsNullOrWhiteSpace(request.Version) || request.Version.Length > 128) return Results.BadRequest();
            var review = await db.Set<CustomerReview>().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (review is null) return Results.NotFound();
            if (Convert.ToBase64String(review.RowVersion) != request.Version) return Results.Conflict();
            db.Remove(review);
            db.Add(Audit(id, "Deleted", actor.Reference));
            try { await db.SaveChangesAsync(ct); } catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        admin.MapPut("/{id:guid}/publication", async (Guid id, ChangePublication request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            var review = await db.Set<CustomerReview>().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (review is null) return Results.NotFound();
            if (Convert.ToBase64String(review.RowVersion) != request.Version) return Results.Conflict();
            if (review.IsPublished == request.IsPublished) return Results.NoContent();
            review.IsPublished = request.IsPublished;
            db.Add(Audit(id, request.IsPublished ? "Published" : "Unpublished", actor.Reference));
            try { await db.SaveChangesAsync(ct); } catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
    }

    private static CatalogFleetAuditEvent Audit(Guid id, string action, string actor) => new()
    { EntityType = "CustomerReview", EntityId = id, ActionCode = action, ActorReference = actor, OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() };
}
