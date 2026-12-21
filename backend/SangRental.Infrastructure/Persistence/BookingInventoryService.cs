using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

/// <summary>Serializes inventory changes with maintenance using per-vehicle application locks.</summary>
public sealed class BookingInventoryService(SangRentalDbContext db, TimeProvider clock)
{
    public async Task<BookingHold?> HoldAsync(Guid modelId, DateTimeOffset pickup, DateTimeOffset dropoff, CancellationToken ct)
    {
        var now = clock.GetUtcNow();
        if (modelId == Guid.Empty || pickup <= now || dropoff <= pickup)
            throw new ArgumentException("Invalid rental interval.");
        var window = RentalTimeWindow.Create(pickup, dropoff, 30, 60);
        if (db.Database.CurrentTransaction is not null
            && db.Database.CurrentTransaction.GetDbTransaction().IsolationLevel != IsolationLevel.Serializable)
            throw new InvalidOperationException("Booking inventory requires a serializable transaction.");
        await using var transaction = db.Database.CurrentTransaction is null
            ? await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct) : null;
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:Booking:Model:{modelId}", ct);
        var vehicleIds = await db.Set<PhysicalVehicle>().AsNoTracking()
            .Where(v => v.VehicleModelId == modelId && v.RecordLifecycle == "Active" && v.OperationalStatus == "Ready")
            .OrderBy(v => v.Id).Select(v => v.Id).ToListAsync(ct);
        foreach (var vehicleId in vehicleIds)
        {
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Maintenance:Vehicle:{vehicleId}", ct);
            var current = await db.Set<PhysicalVehicle>().AsNoTracking().AnyAsync(v => v.Id == vehicleId
                && v.VehicleModelId == modelId && v.RecordLifecycle == "Active" && v.OperationalStatus == "Ready", ct);
            if (!current) continue;
            var start = window.StartUtc.UtcDateTime;
            var end = window.EndUtc.UtcDateTime;
            var at = clock.GetUtcNow().UtcDateTime;
            if (pickup.UtcDateTime <= at) throw new ArgumentException("Pickup time has passed.");
            var occupied = await db.Set<BookingHold>().AnyAsync(h => h.PhysicalVehicleId == vehicleId
                && (h.Status == "Confirmed" || h.Status == "Held" && h.ExpiresAtUtc > at)
                && h.ReservedStartUtc < end && start < h.ReservedEndUtc, ct);
            var maintenance = await db.Set<MaintenanceEpisode>().AnyAsync(m => m.PhysicalVehicleId == vehicleId
                && m.StatusCode != "Cancelled" && m.ScheduledStartUtc < end
                && (m.ActualEndUtc != null ? m.ActualEndUtc > start
                    : m.ScheduledEndUtc == null || m.ScheduledEndUtc <= at || m.ScheduledEndUtc > start), ct);
            if (occupied || maintenance) continue;
            var hold = new BookingHold { VehicleModelId = modelId, PhysicalVehicleId = vehicleId,
                PickupUtc = pickup.UtcDateTime, ReturnUtc = dropoff.UtcDateTime, ReservedStartUtc = start,
                ReservedEndUtc = end, CreatedAtUtc = at, ExpiresAtUtc = at.AddMinutes(15) };
            db.Add(hold);
            await db.SaveChangesAsync(ct);
            if (transaction is not null) await transaction.CommitAsync(ct);
            return hold;
        }
        if (transaction is not null) await transaction.CommitAsync(ct);
        return null;
    }
}
