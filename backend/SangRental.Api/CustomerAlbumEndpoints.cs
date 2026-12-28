using System.ComponentModel.DataAnnotations;
using System.Data;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Media;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class CustomerAlbumEndpoints
{
    public sealed record ChangePublication(bool IsPublished, string Version);
    public sealed record ChangeCaption(string? Caption, string? Version);
    public sealed record RemovePhoto(string Version);
    public sealed record AlbumOrderItem(Guid Id, string Version);
    public sealed record ChangeAlbumOrder(AlbumOrderItem[] Items);
    public static void MapCustomerAlbumEndpoints(this WebApplication app)
    {
        app.MapGet("/api/customer-album", async (SangRentalDbContext db, CancellationToken ct) =>
            Results.Ok(await db.Set<CustomerAlbumPhoto>().AsNoTracking().Where(x => x.IsPublished && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "CustomerAlbumPhoto" && a.EntityId == x.Id && a.ActionCode == "Removed"))
                .OrderBy(x => x.DisplayOrder).ThenBy(x => x.Id).Take(100)
                .Select(x => new { x.Id, x.Caption }).ToListAsync(ct)));
        app.MapGet("/api/customer-album/{id:guid}/image", async (Guid id, HttpContext context, SangRentalDbContext db, IMediaStorage storage, CancellationToken ct) =>
        {
            var item = await db.Set<CustomerAlbumPhoto>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            var canManage = context.User.IsInRole("Admin") || (context.User.IsInRole("Manager") || context.User.IsInRole("Staff")) && context.User.HasClaim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageCustomerAlbum);
            if (item is null || !item.IsPublished && !canManage || await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "CustomerAlbumPhoto" && a.EntityId == id && a.ActionCode == "Removed", ct)) return Results.NotFound();
            try { return Results.Stream(await storage.OpenCatalogReadAsync(item.StorageKey, ct), item.MediaType); }
            catch (Exception e) when (e is FileNotFoundException or DirectoryNotFoundException or MediaValidationException) { return Results.NotFound(); }
            catch (IOException) { return Results.StatusCode(503); }
        });
        var admin = app.MapGroup("/api/admin/customer-album").RequireAuthorization(AdminIdentityServices.ManageCustomerAlbum);
        admin.MapGet("/", async (SangRentalDbContext db, CancellationToken ct) => Results.Ok((await db.Set<CustomerAlbumPhoto>().AsNoTracking().Where(x => !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "CustomerAlbumPhoto" && a.EntityId == x.Id && a.ActionCode == "Removed"))
            .OrderBy(x => x.DisplayOrder).ThenBy(x => x.Id).Take(100).ToListAsync(ct))
            .Select(x => new { x.Id, x.Caption, x.IsPublished, version = Convert.ToBase64String(x.RowVersion) })));
        admin.MapPut("/order", async (ChangeAlbumOrder request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (request.Items is null || request.Items.Length is < 1 or > 100 || request.Items.Any(x => x is null || x.Id == Guid.Empty || string.IsNullOrEmpty(x.Version)) || request.Items.Select(x => x.Id).Distinct().Count() != request.Items.Length)
                return Results.BadRequest();
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var photos = await db.Set<CustomerAlbumPhoto>().Where(x => !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "CustomerAlbumPhoto" && a.EntityId == x.Id && a.ActionCode == "Removed"))
                .OrderBy(x => x.DisplayOrder).ThenBy(x => x.Id).Take(100).ToListAsync(ct);
            if (photos.Count != request.Items.Length || photos.Select(x => x.DisplayOrder).Distinct().Count() != photos.Count) return Results.Conflict();
            var byId = photos.ToDictionary(x => x.Id);
            if (request.Items.Any(item => !byId.TryGetValue(item.Id, out var photo) || Convert.ToBase64String(photo.RowVersion) != item.Version)) return Results.Conflict();
            var orders = photos.Select(x => x.DisplayOrder).ToArray();
            for (var i = 0; i < request.Items.Length; i++)
            {
                var photo = byId[request.Items[i].Id];
                if (photo.DisplayOrder == orders[i]) continue;
                photo.DisplayOrder = orders[i];
                db.Add(Audit(photo.Id, "Reordered", actor.Reference));
            }
            try { await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct); }
            catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        admin.MapPost("/", async (HttpContext context, SangRentalDbContext db, IImageProcessingService images, IMediaStorage storage,
            IOptions<MediaOptions> options, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (!options.Value.Enabled) return Results.StatusCode(503);
            if (context.Request.ContentLength > options.Value.MaxUploadBytes + 65536) return Results.StatusCode(413);
            var max = context.Features.Get<IHttpMaxRequestBodySizeFeature>();
            if (max is { IsReadOnly: false }) max.MaxRequestBodySize = options.Value.MaxUploadBytes + 65536;
            var form = await context.Request.ReadFormAsync(ct);
            var caption = form["caption"].ToString().Trim();
            if (caption.Length is < 1 or > 200 || form.Files.Count != 1 || form.Files[0].Name != "image" || form.Files[0].Length <= 0 || form.Files[0].Length > options.Value.MaxUploadBytes)
                throw new ValidationException("album.invalid");
            await using var file = form.Files[0].OpenReadStream();
            PreparedMedia prepared;
            try { prepared = (await images.PrepareAsync(file, form.Files[0].FileName, MediaPurpose.Catalog, ct)) with { Purpose = MediaPurpose.Content }; }
            catch (MediaValidationException e) { return Results.BadRequest(new { code = e.Code }); }
            var stored = await storage.SaveNewAsync(prepared, ct);
            var photo = new CustomerAlbumPhoto { StorageKey = stored.StorageKey, MediaType = stored.MediaType, Caption = caption, IsPublished = false,
                CreatedAtUtc = DateTime.UtcNow, CreatedByReference = actor.Reference };
            db.Add(photo);
            db.Add(Audit(photo.Id, "Uploaded", actor.Reference));
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/admin/customer-album/{photo.Id}", new { photo.Id });
        }).AddEndpointFilter<SecureMutationFilter>();
        admin.MapPut("/{id:guid}/caption", async (Guid id, ChangeCaption request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var caption = request.Caption?.Trim();
            if (string.IsNullOrEmpty(caption) || caption.Length > 200 || string.IsNullOrEmpty(request.Version)) return Results.BadRequest();
            var actor = actors.GetRequiredActor();
            var photo = await db.Set<CustomerAlbumPhoto>().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (photo is null || await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "CustomerAlbumPhoto" && a.EntityId == id && a.ActionCode == "Removed", ct)) return Results.NotFound();
            if (Convert.ToBase64String(photo.RowVersion) != request.Version) return Results.Conflict();
            if (photo.Caption == caption) return Results.NoContent();
            photo.Caption = caption;
            db.Add(Audit(id, "CaptionUpdated", actor.Reference));
            try { await db.SaveChangesAsync(ct); }
            catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        admin.MapPut("/{id:guid}/publication", async (Guid id, ChangePublication request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            var photo = await db.Set<CustomerAlbumPhoto>().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (photo is null) return Results.NotFound();
            if (await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "CustomerAlbumPhoto" && a.EntityId == id && a.ActionCode == "Removed", ct)) return Results.NotFound();
            if (Convert.ToBase64String(photo.RowVersion) != request.Version) return Results.Conflict();
            if (photo.IsPublished == request.IsPublished) return Results.NoContent();
            photo.IsPublished = request.IsPublished;
            db.Add(Audit(id, request.IsPublished ? "Published" : "Unpublished", actor.Reference));
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        admin.MapPost("/{id:guid}/remove", async (Guid id, RemovePhoto request, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            var photo = await db.Set<CustomerAlbumPhoto>().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (photo is null || await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "CustomerAlbumPhoto" && a.EntityId == id && a.ActionCode == "Removed", ct)) return Results.NotFound();
            if (Convert.ToBase64String(photo.RowVersion) != request.Version) return Results.Conflict();
            photo.IsPublished = false;
            db.Entry(photo).Property(x => x.IsPublished).IsModified = true;
            db.Add(Audit(id, "Removed", actor.Reference));
            try { await db.SaveChangesAsync(ct); }
            catch (DbUpdateConcurrencyException) { return Results.Conflict(); }
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
    }

    private static CatalogFleetAuditEvent Audit(Guid id, string action, string actor) => new()
    { EntityType = "CustomerAlbumPhoto", EntityId = id, ActionCode = action, ActorReference = actor, OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() };
}
