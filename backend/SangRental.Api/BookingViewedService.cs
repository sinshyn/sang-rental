using System.Data;
using Microsoft.EntityFrameworkCore;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Api;

public static class BookingViewedService
{
    public static async Task MarkListAsync(SangRentalDbContext db, string actor, DateTime cutoff, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
        await SqlApplicationLock.AcquireAsync(db, "SangRental:Booking:ListViewed", ct);
        var latest = await db.Set<CatalogFleetAuditEvent>().AsNoTracking()
            .Where(a => a.EntityType == "BookingList" && a.EntityId == Guid.Empty && a.ActionCode == "AdminBookingListViewed")
            .MaxAsync(a => (DateTime?)a.OccurredAtUtc, ct);
        if (latest is null || cutoff > latest.Value)
        {
            db.Add(new CatalogFleetAuditEvent { EntityType = "BookingList", EntityId = Guid.Empty, ActionCode = "AdminBookingListViewed", ActorReference = actor, OccurredAtUtc = cutoff, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync(ct);
        }
        await transaction.CommitAsync(ct);
    }

    public static async Task<bool> MarkAsync(SangRentalDbContext db, Guid bookingId, string actor, DateTime now, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:Booking:Viewed:{bookingId}", ct);
        if (!await db.Set<Booking>().AsNoTracking().AnyAsync(b => b.Id == bookingId, ct)) return false;
        if (!await db.Set<CatalogFleetAuditEvent>().AsNoTracking().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "AdminBookingViewed", ct))
        {
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "AdminBookingViewed", ActorReference = actor, OccurredAtUtc = now, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync(ct);
        }
        await transaction.CommitAsync(ct);
        return true;
    }
}
