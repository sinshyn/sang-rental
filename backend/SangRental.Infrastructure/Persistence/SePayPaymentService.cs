using System.Data;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Notifications;

namespace SangRental.Infrastructure.Persistence;

public sealed record SePayIncomingTransaction(long Id, string? AccountNumber, string? Code,
    string? TransferType, decimal Amount);
public enum SePayProcessingResult { Processed, Duplicate }

/// <summary>Processes authenticated SePay events; all changes share a single serializable transaction.</summary>
public sealed class SePayPaymentService(SangRentalDbContext db, TimeProvider clock, BookingConfirmationNotifications? notifications = null)
{
    public static void RecordVoucherUsage(SangRentalDbContext db, Booking booking, DateTime now)
    {
        foreach (var voucher in BookingVoucherReservations.ReadSnapshot(booking.VoucherSnapshotJson))
            db.Add(new VoucherUsage { VoucherId = voucher.VoucherId, BookingId = booking.Id, ConfirmedAtUtc = now });
    }

    public async Task<SePayProcessingResult> ProcessAsync(SePayIncomingTransaction incoming, string expectedAccount, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(incoming);
        if (incoming.Id <= 0 || incoming.Amount <= 0 || incoming.Amount > 9999999999999999.99m
            || decimal.Round(incoming.Amount, 2) != incoming.Amount || string.IsNullOrWhiteSpace(expectedAccount))
            throw new ArgumentException("Invalid payment event.");
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:SePay:Event:{incoming.Id}", ct);
        if (await db.Set<SePayTransaction>().AnyAsync(x => x.Id == incoming.Id, ct))
        {
            await transaction.CommitAsync(ct);
            return SePayProcessingResult.Duplicate;
        }

        // Share the lock with voucher configuration and booking creation, before reading bookings.
        await SqlApplicationLock.AcquireAsync(db, "SangRental:Pricing:Voucher", ct);

        // A missing, malformed or unknown reference is still persisted for reconciliation.
        var code = incoming.Code?.Trim().ToUpperInvariant();
        Booking? booking = null;
        if (code is not null && Regex.IsMatch(code, @"\A(?:SR[0-9A-F]{20}|XE[0-9]{9,25})\z", RegexOptions.CultureInvariant))
        {
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:SePay:Reference:{code}", ct);
            booking = await db.Set<Booking>().SingleOrDefaultAsync(b => b.PaymentReference == code, ct);
        }
        var receivedAt = clock.GetUtcNow().UtcDateTime;
        var disposition = "Reconcile";
        string? reason = booking is null ? "unknown_reference"
            : incoming.TransferType != "in" ? "not_incoming"
            : !string.Equals(incoming.AccountNumber, expectedAccount, StringComparison.Ordinal) ? "account_mismatch"
            : incoming.Amount != booking.DueNow ? "amount_mismatch" : "already_confirmed";
        if (booking is not null && incoming.TransferType == "in"
            && string.Equals(incoming.AccountNumber, expectedAccount, StringComparison.Ordinal)
            && incoming.Amount == booking.DueNow
            && !await db.Set<SePayTransaction>().AnyAsync(x => x.BookingId == booking.Id && x.Disposition == "Confirmed", ct))
        {
            var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == booking.HoldId, ct);
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Maintenance:Vehicle:{hold.PhysicalVehicleId}", ct);
            await db.Entry(hold).ReloadAsync(ct);
            var now = clock.GetUtcNow().UtcDateTime;
            var vehicleReady = await db.Set<PhysicalVehicle>().AnyAsync(v => v.Id == hold.PhysicalVehicleId
                && v.VehicleModelId == hold.VehicleModelId && v.RecordLifecycle == "Active" && v.OperationalStatus == "Ready", ct);
            var maintenance = await db.Set<MaintenanceEpisode>().AnyAsync(m => m.PhysicalVehicleId == hold.PhysicalVehicleId
                && m.StatusCode != "Cancelled" && m.ScheduledStartUtc < hold.ReservedEndUtc
                && (m.ActualEndUtc != null ? m.ActualEndUtc > hold.ReservedStartUtc
                    : m.ScheduledEndUtc == null || m.ScheduledEndUtc <= now || m.ScheduledEndUtc > hold.ReservedStartUtc), ct);
            if (hold.Status == "Held" && now < hold.ExpiresAtUtc && vehicleReady && !maintenance)
            {
                foreach (var voucher in BookingVoucherReservations.ReadSnapshot(booking.VoucherSnapshotJson))
                    db.Add(new VoucherUsage { VoucherId = voucher.VoucherId, BookingId = booking.Id, ConfirmedAtUtc = now });
                hold.Status = "Confirmed";
                if (notifications is not null) await notifications.EnqueueAsync(booking, incoming.Amount, ct);
                disposition = "Confirmed";
                reason = null;
            }
            else reason = hold.Status != "Held" ? "hold_not_active" : now >= hold.ExpiresAtUtc ? "hold_expired"
                : !vehicleReady ? "vehicle_unavailable" : "maintenance_conflict";
        }
        db.Add(new SePayTransaction { Id = incoming.Id, BookingId = booking?.Id, Amount = incoming.Amount,
            Disposition = disposition, ReconciliationReason = reason, ReceivedAtUtc = receivedAt });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return SePayProcessingResult.Processed;
    }
}
