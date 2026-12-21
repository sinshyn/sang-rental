using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;

namespace SangRental.Infrastructure.Persistence;

public sealed record BookingCreationRequest(Guid RequestId, string ModelCode, string CustomerName, string Phone, string Email,
    string PickupLocation, string ReturnLocation, DateTimeOffset Pickup, DateTimeOffset Return,
    BookingPaymentChoice PaymentChoice, IReadOnlyList<string> VoucherCodes);

/// <summary>Delivery pricing must come from a server-controlled policy and distance provider.</summary>
public sealed record BookingDeliveryQuote(decimal Fee, string PolicySnapshotJson,
    byte[] SettingsVersion, byte[]? FeeVersion, bool UsesFeePolicy);

public interface IBookingDeliveryQuoteProvider
{
    Task<BookingDeliveryQuote?> QuoteAsync(string pickupLocation, string returnLocation, CancellationToken ct);
}

/// <summary>Creates the price snapshot and inventory hold in one serializable transaction.</summary>
public sealed class BookingCreationService(SangRentalDbContext db, PublicPricingQueryService pricing,
    BookingInventoryService inventory, IBookingDeliveryQuoteProvider delivery, TimeProvider clock)
{
    public async Task<Booking?> CreateAsync(BookingCreationRequest request, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(request);
        static string Clean(string? value, int maximum)
        {
            var result = value?.Trim() ?? "";
            if (result.Length == 0 || result.Length > maximum || result.Any(char.IsControl)) throw new ValidationException();
            return result;
        }
        var modelCode = Clean(request.ModelCode, 64);
        var name = Clean(request.CustomerName, 150);
        var phone = Clean(request.Phone, 30);
        var email = Clean(request.Email, 254);
        if (!new EmailAddressAttribute().IsValid(email)) throw new ValidationException();
        var pickupLocation = Clean(request.PickupLocation, 500);
        var returnLocation = Clean(request.ReturnLocation, 500);
        if (request.RequestId == Guid.Empty || name.Length < 2 || !Regex.IsMatch(phone, @"\A\+?[0-9 ()-]{8,25}\z", RegexOptions.CultureInvariant)
            || phone.Count(char.IsDigit) < 8 || request.Return <= request.Pickup
            || request.VoucherCodes is null || request.VoucherCodes.Count > 50
            || !Enum.IsDefined(request.PaymentChoice)) throw new ValidationException();

        var fingerprint = SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(new
        {
            modelCode, name, phone, email, pickupLocation, returnLocation,
            pickup = request.Pickup.ToUniversalTime(), dropoff = request.Return.ToUniversalTime(),
            request.PaymentChoice, request.VoucherCodes
        }));
        async Task<Booking?> ExistingAsync()
        {
            var previous = await db.Set<Booking>().AsNoTracking().SingleOrDefaultAsync(b => b.Id == request.RequestId, ct);
            if (previous is not null && !CryptographicOperations.FixedTimeEquals(previous.RequestFingerprint, fingerprint))
                throw new CatalogFleetRuleException("booking.request_conflict");
            return previous;
        }
        var previous = await ExistingAsync();
        if (previous is not null) return previous;
        // A retry must return the existing booking even after pickup time has passed.
        // New bookings, however, can never start in the past.
        if (request.Pickup <= clock.GetUtcNow()) throw new ValidationException();
        // Distance lookup is outside the SQL transaction to avoid holding inventory locks during network I/O.
        var deliveryQuote = await delivery.QuoteAsync(pickupLocation, returnLocation, ct);
        if (deliveryQuote is null || deliveryQuote.Fee < 0 || string.IsNullOrWhiteSpace(deliveryQuote.PolicySnapshotJson))
            throw new CatalogFleetRuleException("booking.delivery_unavailable");
        using (JsonDocument.Parse(deliveryQuote.PolicySnapshotJson)) { }

        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:Booking:Request:{request.RequestId}", ct);
        if (request.VoucherCodes.Count != 0)
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Pricing:Voucher", ct);
        previous = await ExistingAsync();
        if (previous is not null)
        {
            await transaction.CommitAsync(ct);
            return previous;
        }
        var settingsVersion = await db.Set<SystemSettings>().Where(x => x.Id == 1).Select(x => x.RowVersion).SingleOrDefaultAsync(ct);
        if (settingsVersion is null || !settingsVersion.SequenceEqual(deliveryQuote.SettingsVersion))
            throw new CatalogFleetRuleException("booking.delivery_policy_changed");
        if (deliveryQuote.UsesFeePolicy)
        {
            var feeVersion = await db.Set<DeliveryFeeSettings>().Where(x => x.Id == 1).Select(x => x.RowVersion).SingleOrDefaultAsync(ct);
            if ((feeVersion is null) != (deliveryQuote.FeeVersion is null)
                || feeVersion is not null && !feeVersion.SequenceEqual(deliveryQuote.FeeVersion!))
                throw new CatalogFleetRuleException("booking.delivery_policy_changed");
        }
        var reserved = request.VoucherCodes.Count == 0 ? null : await BookingVoucherReservations.CountActiveAsync(db, clock.GetUtcNow().UtcDateTime, ct);
        var quote = await pricing.GetQuoteAsync(modelCode, request.Pickup, request.Return, request.VoucherCodes, "Online", ct, reserved)
            ?? throw new CatalogFleetRuleException("booking.model_unavailable");
        var modelId = await db.Set<VehicleModel>().Where(x => x.Code == modelCode && x.Status == "Active")
            .Select(x => (Guid?)x.Id).SingleOrDefaultAsync(ct)
            ?? throw new CatalogFleetRuleException("booking.model_unavailable");
        static decimal Money(string value) => decimal.Parse(value, NumberStyles.Number, CultureInfo.InvariantCulture);
        var amounts = BookingPaymentPlan.Calculate(Money(quote.TotalAmount), deliveryQuote.Fee, request.PaymentChoice);
        if (decimal.Truncate(amounts.DueNow) != amounts.DueNow)
            throw new CatalogFleetRuleException("booking.invalid_payment_amount");
        var hold = await inventory.HoldAsync(modelId, request.Pickup, request.Return, ct);
        if (hold is null) return null;
        var selected = quote.Vouchers.Where(v => quote.SelectedCodes.Contains(v.Code, StringComparer.OrdinalIgnoreCase)).ToArray();
        var selectedCodes = selected.Select(x => x.Code).ToArray();
        var voucherIds = await db.Set<Voucher>().Where(x => selectedCodes.Contains(x.Code))
            .ToDictionaryAsync(x => x.Code, x => x.Id, ct);
        if (voucherIds.Count != selected.Length) throw new CatalogFleetRuleException("pricing.voucher_not_eligible");
        var booking = new Booking
        {
            Id = request.RequestId, RequestFingerprint = fingerprint,
            HoldId = hold.Id, PaymentReference = "SR" + Convert.ToHexString(RandomNumberGenerator.GetBytes(10)),
            CustomerName = name, Phone = phone, Email = email, PickupLocation = pickupLocation,
            ReturnLocation = returnLocation, DailyRate = Money(quote.DailyRate), ChargeableDays = quote.ChargeableDays,
            RentalAmount = Money(quote.RentalAmount), DiscountAmount = Money(quote.DiscountAmount), DeliveryFee = deliveryQuote.Fee,
            TotalAmount = amounts.Total, DueNow = amounts.DueNow, DueAtPickup = amounts.DueAtPickup,
            PaymentChoice = request.PaymentChoice.ToString(), VoucherSnapshotJson = JsonSerializer.Serialize(selected.Select(v =>
                new BookingVoucherSnapshot(voucherIds[v.Code], v.Code, v.GroupName, v.Percent))),
            DeliveryPolicySnapshotJson = deliveryQuote.PolicySnapshotJson, CreatedAtUtc = clock.GetUtcNow().UtcDateTime
        };
        db.Add(booking);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return booking;
    }
}
