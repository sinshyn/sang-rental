using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

public sealed class CatalogImageService(SangRentalDbContext db, ICatalogFleetActorSource actors,
    IImageProcessingService processor, IMediaStorage storage, TimeProvider clock, ILogger<CatalogImageService> logger)
{
    public async Task<bool> WasUploadedAsync(Guid modelId, Guid requestId, CancellationToken ct)
    {
        var actor = Admin();
        var image = await db.Set<VehicleModelImage>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == requestId, ct);
        if (image is null) return false;
        if (image.VehicleModelId != modelId || image.CreatedByReference != actor.Reference || image.RetiredAtUtc != null || !image.IsVisible)
            throw new MediaValidationException("media.request_conflict");
        return true;
    }
    public async Task<Guid> UploadAsync(Guid modelId, Stream file, string originalName, CancellationToken ct, Guid? requestId = null)
    {
        var actor = Admin();
        if (!await db.Set<VehicleModel>().AnyAsync(x => x.Id == modelId, ct))
            throw new MediaValidationException("media.model_unavailable");
        var prepared = await processor.PrepareAsync(file, originalName, MediaPurpose.Catalog, ct);
        if (requestId.HasValue)
            return await UploadIdempotentAsync(modelId, requestId.Value, prepared, actor.Reference, ct);
        var saved = await storage.SaveNewAsync(prepared, ct);
        var committed = false;
        var databaseWriteAttempted = false;
        try
        {
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:CatalogImages:{modelId}", ct);
            if (!await db.Set<VehicleModel>().AnyAsync(x => x.Id == modelId, ct))
                throw new MediaValidationException("media.model_unavailable");
            var image = new VehicleModelImage
            {
                VehicleModelId = modelId, StorageKey = saved.StorageKey, ContentHash = saved.ContentHash,
                MediaType = saved.MediaType, Width = saved.Width, Height = saved.Height, IsVisible = true,
                CreatedAtUtc = clock.GetUtcNow().UtcDateTime, CreatedByReference = actor.Reference
            };
            db.Add(image);
            databaseWriteAttempted = true;
            await db.SaveChangesAsync(ct);
            Audit(image.Id, "Uploaded", actor.Reference);
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            committed = true;
            return image.Id;
        }
        catch
        {
            // A commit error may be ambiguous. Only delete after a separate successful DB check proves no reference.
            if (!committed && !databaseWriteAttempted)
            {
                try
                {
                    var referenced = await db.Set<VehicleModelImage>().AsNoTracking().AnyAsync(x => x.StorageKey == saved.StorageKey, CancellationToken.None);
                    if (!referenced) await storage.DeleteUncommittedAsync(saved);
                }
                catch { logger.LogWarning("Uncommitted media cleanup requires reconciliation; no file details logged."); }
            }
            else if (!committed) logger.LogWarning("Media database write or commit requires reconciliation; no file details logged.");
            throw;
        }
    }

    private async Task<Guid> UploadIdempotentAsync(Guid modelId, Guid requestId, PreparedMedia prepared, string actor, CancellationToken ct)
    {
        if (requestId == Guid.Empty) throw new MediaValidationException("media.invalid_request_id");
        var hash = SHA256.HashData(prepared.Bytes);
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:CatalogImages:{modelId}", ct);
        var existing = await db.Set<VehicleModelImage>().SingleOrDefaultAsync(x => x.Id == requestId, ct);
        if (existing is not null)
        {
            if (existing.VehicleModelId != modelId || existing.CreatedByReference != actor || existing.RetiredAtUtc != null || !existing.IsVisible || !CryptographicOperations.FixedTimeEquals(existing.ContentHash, hash))
                throw new MediaValidationException("media.request_conflict");
            await transaction.CommitAsync(ct);
            return existing.Id;
        }
        if (!await db.Set<VehicleModel>().AnyAsync(x => x.Id == modelId, ct))
            throw new MediaValidationException("media.model_unavailable");
        var saved = await storage.SaveNewAsync(prepared, ct);
        var writeAttempted = false;
        try
        {
            db.Add(new VehicleModelImage { Id = requestId, VehicleModelId = modelId, StorageKey = saved.StorageKey,
                ContentHash = saved.ContentHash, MediaType = saved.MediaType, Width = saved.Width, Height = saved.Height,
                IsVisible = true, CreatedAtUtc = clock.GetUtcNow().UtcDateTime, CreatedByReference = actor });
            Audit(requestId, "Uploaded", actor);
            writeAttempted = true;
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return requestId;
        }
        catch
        {
            if (!writeAttempted)
            {
                try { await storage.DeleteUncommittedAsync(saved); }
                catch { logger.LogWarning("Uncommitted media cleanup requires reconciliation; no file details logged."); }
            }
            else logger.LogWarning("Media database write or commit requires reconciliation; no file details logged.");
            throw;
        }
    }

    public async Task ChangeAsync(Guid modelId, Guid imageId, string action, byte[] version, CancellationToken ct)
    {
        var actor = Admin();
        if (version.Length != 8) throw new ValidationException("media.invalid_version");
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:CatalogImages:{modelId}", ct);
        var image = await db.Set<VehicleModelImage>().SingleOrDefaultAsync(x => x.Id == imageId && x.VehicleModelId == modelId, ct)
            ?? throw new MediaValidationException("media.not_found");
        if (!image.RowVersion.AsSpan().SequenceEqual(version)) throw new DbUpdateConcurrencyException();
        if (image.RetiredAtUtc != null) throw new MediaValidationException("media.retired");
        var now = clock.GetUtcNow().UtcDateTime;
        switch (action)
        {
            case "show":
                if (image.IsVisible) throw new MediaValidationException("media.unchanged");
                image.IsVisible = true;
                break;
            case "primary":
                if (!image.IsVisible) throw new MediaValidationException("media.not_visible");
                if (image.IsPrimary) throw new MediaValidationException("media.unchanged");
                var previous = await db.Set<VehicleModelImage>().SingleOrDefaultAsync(x => x.VehicleModelId == modelId && x.IsPrimary, ct);
                if (previous is not null)
                {
                    previous.IsPrimary = false; previous.UpdatedAtUtc = now; previous.UpdatedByReference = actor.Reference;
                    await db.SaveChangesAsync(ct); // Release the filtered unique index before setting new primary.
                }
                image.IsPrimary = true;
                break;
            case "hide": image.IsVisible = false; image.IsPrimary = false; break;
            case "retire": image.IsVisible = false; image.IsPrimary = false; image.RetiredAtUtc = now; break;
            default: throw new ValidationException("media.invalid_action");
        }
        image.UpdatedAtUtc = now; image.UpdatedByReference = actor.Reference;
        Audit(imageId, action, actor.Reference);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
    }

    private CatalogFleetActor Admin()
    {
        var actor = actors.GetRequiredActor();
        if (!actor.IsAdmin && !actor.CanManageModels) throw new UnauthorizedAccessException();
        return actor;
    }
    private void Audit(Guid id, string action, string actor) => db.Add(new CatalogFleetAuditEvent
    {
        EntityType = "VehicleModelImage", EntityId = id, ActionCode = action,
        ActorReference = actor, OccurredAtUtc = clock.GetUtcNow().UtcDateTime
    });
}
