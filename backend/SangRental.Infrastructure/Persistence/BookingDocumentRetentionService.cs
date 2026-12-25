using System.Data;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

/// <summary>Removes one due private document. A missing object is treated as already removed.</summary>
public sealed class BookingDocumentRetentionService(SangRentalDbContext db, IMediaStorage storage, TimeProvider clock)
{
    public async Task<bool> DeleteOneDueAsync(CancellationToken ct, Guid? bookingId = null)
    {
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        // One worker across instances: a retry after object deletion but before SQL commit is safe.
        await SqlApplicationLock.AcquireAsync(db, "SangRental:BookingDocument:Retention", ct);
        var now = clock.GetUtcNow().UtcDateTime;
        var expiredBefore = now.AddDays(-BookingDocumentRetention.RetentionDays);
        var candidate = await (from document in db.Set<BookingDocument>()
            join booking in db.Set<Booking>() on document.BookingId equals booking.Id
            join hold in db.Set<BookingHold>() on booking.HoldId equals hold.Id
            where document.DeletedAtUtc == null && (bookingId == null || document.BookingId == bookingId) &&
                (document.DeleteAfterUtc != null && document.DeleteAfterUtc <= now ||
                 document.DeleteAfterUtc == null && hold.Status == "Held" && hold.ExpiresAtUtc <= expiredBefore)
            orderby document.CreatedAtUtc, document.Id
            select new { document, hold.PhysicalVehicleId }).FirstOrDefaultAsync(ct);
        if (candidate is null) { await tx.CommitAsync(ct); return false; }

        // Payment confirmation takes the same vehicle lock before changing a hold.
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:Maintenance:Vehicle:{candidate.PhysicalVehicleId}", ct);
        var state = await (from booking in db.Set<Booking>().AsNoTracking()
            join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
            where booking.Id == candidate.document.BookingId
            select new { hold.Status, hold.ExpiresAtUtc }).SingleAsync(ct);
        if (candidate.document.DeleteAfterUtc is null)
        {
            if (state.Status != "Held" || state.ExpiresAtUtc > expiredBefore) { await tx.CommitAsync(ct); return true; }
            candidate.document.DeleteAfterUtc = state.ExpiresAtUtc.AddDays(BookingDocumentRetention.RetentionDays);
        }
        if (candidate.document.DeleteAfterUtc > now) { await tx.CommitAsync(ct); return true; }
        await storage.DeletePrivateCustomerDocumentAsync(candidate.document.StorageKey, ct);
        candidate.document.DeletedAtUtc = now;
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return true;
    }
}
