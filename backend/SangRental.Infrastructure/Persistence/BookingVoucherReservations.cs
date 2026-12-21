using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

internal sealed record BookingVoucherSnapshot(Guid VoucherId, string Code, string GroupName, decimal Percent);

internal static class BookingVoucherReservations
{
    public static BookingVoucherSnapshot[] ReadSnapshot(string json)
    {
        var vouchers = JsonSerializer.Deserialize<BookingVoucherSnapshot[]>(json)
            ?? throw new InvalidOperationException("Invalid voucher snapshot.");
        if (vouchers.Any(x => x.VoucherId == Guid.Empty) || vouchers.Select(x => x.VoucherId).Distinct().Count() != vouchers.Length)
            throw new InvalidOperationException("Invalid voucher snapshot.");
        return vouchers;
    }

    // Call only while holding SangRental:Pricing:Voucher in a serializable transaction.
    public static async Task<Dictionary<Guid, int>> CountActiveAsync(SangRentalDbContext db, DateTime now, CancellationToken ct)
    {
        var snapshots = await (from booking in db.Set<Booking>().AsNoTracking()
            join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
            where hold.Status == "Held" && hold.ExpiresAtUtc > now
            select booking.VoucherSnapshotJson).ToListAsync(ct);
        return snapshots.SelectMany(ReadSnapshot).GroupBy(x => x.VoucherId)
            .ToDictionary(x => x.Key, x => x.Count());
    }
}
