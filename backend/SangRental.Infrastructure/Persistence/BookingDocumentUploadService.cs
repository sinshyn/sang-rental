using System.Data;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

/// <summary>Registers a private storage key before upload so a crash cannot create an untracked object.</summary>
public sealed class BookingDocumentUploadService(SangRentalDbContext db, IMediaStorage storage, TimeProvider clock)
{
    public async Task StoreAsync(Guid bookingId, PreparedMedia media, CancellationToken ct, string? adminActor = null)
    {
        if (bookingId == Guid.Empty || media.Purpose is not (MediaPurpose.IdentityDocument or MediaPurpose.DrivingLicense)
            || media.Bytes.Length == 0) throw new MediaValidationException("media.invalid_image");
        var hash = SHA256.HashData(media.Bytes);
        var kind = media.Purpose.ToString();
        Guid documentId;
        await using (var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct))
        {
            await SqlApplicationLock.AcquireAsync(db, "SangRental:BookingDocument:Retention", ct);
            await RequireUploadableAsync(bookingId, adminActor is not null, ct);
            var document = await db.Set<BookingDocument>().SingleOrDefaultAsync(x => x.BookingId == bookingId && x.Kind == kind, ct);
            if (document is null)
            {
                document = new BookingDocument { BookingId = bookingId, Kind = kind,
                    StorageKey = storage.ReservePrivateCustomerDocumentKey(media.Purpose, media.Extension),
                    MediaType = media.MediaType, ContentHash = hash, CreatedAtUtc = clock.GetUtcNow().UtcDateTime };
                db.Add(document);
                await db.SaveChangesAsync(ct);
            }
            else if (document.DeletedAtUtc is not null || document.MediaType != media.MediaType || Path.GetExtension(document.StorageKey) != media.Extension
                || !CryptographicOperations.FixedTimeEquals(document.ContentHash, hash))
                throw new CatalogFleetRuleException("booking.document_conflict");
            documentId = document.Id;
            await tx.CommitAsync(ct);
        }

        await using (var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct))
        {
            await SqlApplicationLock.AcquireAsync(db, "SangRental:BookingDocument:Retention", ct);
            await RequireUploadableAsync(bookingId, adminActor is not null, ct);
            var document = await db.Set<BookingDocument>().SingleAsync(x => x.Id == documentId && x.BookingId == bookingId, ct);
            // The entity may still be tracked from the first transaction while another request
            // stored the same document in between. Refresh under the lock before deciding to write.
            await db.Entry(document).ReloadAsync(ct);
            if (document.DeletedAtUtc is not null || document.MediaType != media.MediaType || Path.GetExtension(document.StorageKey) != media.Extension
                || !CryptographicOperations.FixedTimeEquals(document.ContentHash, hash))
                throw new CatalogFleetRuleException("booking.document_conflict");
            if (!document.IsStored)
            {
                // If the process dies after the object is written, a retry verifies the same bytes at the reserved key.
                await storage.SaveReservedPrivateCustomerDocumentAsync(document.StorageKey, media, ct);
                document.IsStored = true;
                if (adminActor is not null) db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "PrivateDocumentUploaded", ActorReference = adminActor, OccurredAtUtc = clock.GetUtcNow().UtcDateTime, CorrelationId = Guid.NewGuid(), Reason = kind });
                await db.SaveChangesAsync(ct);
            }
            await tx.CommitAsync(ct);
        }
    }

    private async Task RequireUploadableAsync(Guid bookingId, bool admin, CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var allowed = await (from booking in db.Set<Booking>().AsNoTracking()
            join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
            where booking.Id == bookingId && (admin
                ? ((hold.Status == "Held" && hold.ExpiresAtUtc > now) || hold.Status == "Confirmed")
                    && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "VehicleReturned")
                : (hold.Status == "Held" || hold.Status == "Confirmed") && hold.ExpiresAtUtc > now)
            select booking.Id).AnyAsync(ct);
        if (!allowed) throw new CatalogFleetRuleException("booking.document_upload_expired");
    }
}
