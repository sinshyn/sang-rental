using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using SangRental.Domain.CatalogFleet;
using SangRental.Application.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

/// <summary>Serializes inventory changes with maintenance using per-vehicle application locks.</summary>
public sealed class BookingInventoryService(SangRentalDbContext db, TimeProvider clock)
{
    private async Task<bool> IsAvailableAsync(Guid vehicleId, DateTime start, DateTime end, DateTime now, CancellationToken ct)
    {
        var occupied = await BookingHoldAvailability.Blocking(db, vehicleId, start, end, now).AnyAsync(ct);
        if (occupied) return false;
        return !await db.Set<MaintenanceEpisode>().AnyAsync(m => m.PhysicalVehicleId == vehicleId
            && m.StatusCode != "Cancelled" && m.ScheduledStartUtc < end
            && (m.ActualEndUtc != null ? m.ActualEndUtc > start
                : m.ScheduledEndUtc == null || m.ScheduledEndUtc <= now || m.ScheduledEndUtc > start), ct);
    }

    // Suggestions are advisory: the hold path rechecks under its existing locks.
    public async Task<IReadOnlyList<(DateTimeOffset Pickup, DateTimeOffset Return)>> SuggestAsync(
        Guid modelId, DateTimeOffset pickup, DateTimeOffset dropoff, CancellationToken ct)
    {
        var now = clock.GetUtcNow();
        if (modelId == Guid.Empty || pickup <= now || dropoff <= pickup || dropoff - pickup > TimeSpan.FromDays(30)
            || pickup > now.AddDays(365)) throw new ArgumentException("Invalid rental interval.");
        var vehicleIds = await db.Set<PhysicalVehicle>().AsNoTracking()
            .Where(v => v.VehicleModelId == modelId && v.RecordLifecycle == "Active" && v.OperationalStatus == "Ready")
            .OrderBy(v => v.Id).Select(v => v.Id).ToListAsync(ct);
        var suggestions = new List<(DateTimeOffset Pickup, DateTimeOffset Return)>();
        if (vehicleIds.Count == 0) return suggestions;
        for (var day = 1; day <= 14 && suggestions.Count < 3; day++)
        {
            var startPickup = pickup.AddDays(day);
            var endReturn = dropoff.AddDays(day);
            var window = RentalTimeWindow.Create(startPickup, endReturn, 30, 60);
            foreach (var vehicleId in vehicleIds)
            {
                if (!await IsAvailableAsync(vehicleId, window.StartUtc.UtcDateTime, window.EndUtc.UtcDateTime, now.UtcDateTime, ct)) continue;
                suggestions.Add((startPickup, endReturn));
                break;
            }
        }
        return suggestions;
    }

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
        if (vehicleIds.Count == 0 && !await db.Set<PhysicalVehicle>().AsNoTracking().AnyAsync(v => v.VehicleModelId == modelId, ct))
            throw new CatalogFleetRuleException("booking.no_physical_vehicles");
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
            if (!await IsAvailableAsync(vehicleId, start, end, at, ct)) continue;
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
