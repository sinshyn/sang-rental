using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Globalization;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection;
using System.Text;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;

namespace SangRental.Infrastructure.Persistence;

public sealed record BookingVatDetails(string CompanyName, string TaxCode, string Email, string Address);
public sealed record BookingCreationRequest(Guid RequestId, string ModelCode, string CustomerName, string Phone, string Email,
    string PickupLocation, string ReturnLocation, DateTimeOffset Pickup, DateTimeOffset Return,
    BookingPaymentChoice PaymentChoice, IReadOnlyList<string> VoucherCodes, Guid? CustomerId = null, DateOnly? DateOfBirth = null, string? CustomerNote = null, string? IdentityNumber = null, BookingVatDetails? Vat = null);

/// <summary>Delivery pricing must come from a server-controlled policy and distance provider.</summary>
public sealed record BookingDeliveryQuote(decimal Fee, string PolicySnapshotJson,
    byte[] SettingsVersion, byte[]? FeeVersion, bool UsesFeePolicy, bool ChecksLocationPolicy = false, byte[]? LocationVersion = null);

public interface IBookingDeliveryQuoteProvider
{
    Task<BookingDeliveryQuote?> QuoteAsync(string pickupLocation, string returnLocation, CancellationToken ct);
}

/// <summary>Creates the price snapshot and inventory hold in one serializable transaction.</summary>
public sealed class BookingCreationService(SangRentalDbContext db, PublicPricingQueryService pricing,
    BookingInventoryService inventory, IBookingDeliveryQuoteProvider delivery, TimeProvider clock, IDataProtectionProvider protection)
{
    public async Task<Booking?> CreateAsync(BookingCreationRequest request, CancellationToken ct, bool statusOnly = false)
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
        var identityNumber = request.IdentityNumber?.Trim();
        if (identityNumber?.Length == 0) identityNumber = null;
        if (identityNumber is not null && (identityNumber.Length != 12 || identityNumber.Any(c => c < '0' || c > '9'))) throw new ValidationException();
        var protector = protection.CreateProtector("SangRental.BookingIdentityNumber.v1");
        var customerNote = request.CustomerNote?.Trim();
        if (customerNote?.Length == 0) customerNote = null;
        if (customerNote is not null && (customerNote.Length > 1000 || customerNote.Any(c => char.IsControl(c) && c is not ('\n' or '\r' or '\t')))) throw new ValidationException();
        if (!new EmailAddressAttribute().IsValid(email)) throw new ValidationException();
        BookingVatDetails? vat = null;
        if (request.Vat is not null)
        {
            vat = new(Clean(request.Vat.CompanyName, 200), Clean(request.Vat.TaxCode, 50), Clean(request.Vat.Email, 254), Clean(request.Vat.Address, 500));
            if (!new EmailAddressAttribute().IsValid(vat.Email)) throw new ValidationException();
        }
        if (request.DateOfBirth is { } birth && birth > DateOnly.FromDateTime(clock.GetUtcNow().ToOffset(TimeSpan.FromHours(7)).DateTime)) throw new ValidationException();
        var pickupLocation = Clean(request.PickupLocation, 500);
        var returnLocation = Clean(request.ReturnLocation, 500);
        if (request.RequestId == Guid.Empty || request.CustomerId == Guid.Empty || name.Length < 2 || !Regex.IsMatch(phone, @"\A\+?[0-9 ()-]{8,25}\z", RegexOptions.CultureInvariant)
            || phone.Count(char.IsDigit) < 8 || request.Return <= request.Pickup
            || request.VoucherCodes is null || request.VoucherCodes.Count > 50
            || !Enum.IsDefined(request.PaymentChoice)) throw new ValidationException();

        var fingerprintData = JsonSerializer.SerializeToUtf8Bytes(new
        {
            modelCode, name, phone, email, pickupLocation, returnLocation,
            pickup = request.Pickup.ToUniversalTime(), dropoff = request.Return.ToUniversalTime(),
            request.PaymentChoice, request.VoucherCodes
        });
        // Preserve fingerprints of existing anonymous requests while binding authenticated requests to their owner.
        if (request.DateOfBirth is not null) fingerprintData = JsonSerializer.SerializeToUtf8Bytes(new { data = Convert.ToBase64String(fingerprintData), request.DateOfBirth });
        if (customerNote is not null) fingerprintData = JsonSerializer.SerializeToUtf8Bytes(new { data = Convert.ToBase64String(fingerprintData), customerNote });
        if (vat is not null) fingerprintData = JsonSerializer.SerializeToUtf8Bytes(new { data = Convert.ToBase64String(fingerprintData), vat });
        var fingerprint = request.CustomerId is null ? SHA256.HashData(fingerprintData)
            : SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(new { data = Convert.ToBase64String(fingerprintData), request.CustomerId }));
        async Task<Booking?> ExistingAsync()
        {
            var previous = await db.Set<Booking>().AsNoTracking().SingleOrDefaultAsync(b => b.Id == request.RequestId, ct);
            if (previous is not null && !CryptographicOperations.FixedTimeEquals(previous.RequestFingerprint, fingerprint))
                throw new CatalogFleetRuleException("booking.request_conflict");
            if (previous is not null)
            {
                var savedIdentity = previous.ProtectedIdentityNumber is null ? null : Encoding.UTF8.GetString(protector.Unprotect(previous.ProtectedIdentityNumber));
                if (!string.Equals(savedIdentity, identityNumber, StringComparison.Ordinal)) throw new CatalogFleetRuleException("booking.request_conflict");
            }
            return previous;
        }
        var previous = await ExistingAsync();
        if (previous is not null || statusOnly) return previous;
        var pickupTime = request.Pickup.ToOffset(TimeSpan.FromHours(7)).TimeOfDay;
        var returnTime = request.Return.ToOffset(TimeSpan.FromHours(7)).TimeOfDay;
        if (pickupTime < TimeSpan.FromHours(6) || pickupTime > TimeSpan.FromHours(20)
            || returnTime < TimeSpan.FromHours(6) || returnTime > TimeSpan.FromHours(20)) throw new ValidationException();
        // A retry must return the existing booking even after pickup time has passed.
        // New bookings, however, can never start in the past.
        if (request.Pickup <= clock.GetUtcNow()) throw new ValidationException();
        // Distance lookup is outside the SQL transaction to avoid holding inventory locks during network I/O.
        var deliveryQuote = await delivery.QuoteAsync(pickupLocation, returnLocation, ct);
        if (deliveryQuote is null || deliveryQuote.Fee < 0 || string.IsNullOrWhiteSpace(deliveryQuote.PolicySnapshotJson))
            throw new CatalogFleetRuleException("booking.delivery_unavailable");
        using (JsonDocument.Parse(deliveryQuote.PolicySnapshotJson)) { }

        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        // Serialize allocation before reading or reserving inventory, including concurrent requests on other instances.
        var createdAt = clock.GetUtcNow();
        var referencePrefix = "XE" + createdAt.ToOffset(TimeSpan.FromHours(7)).ToString("yyMMdd", CultureInfo.InvariantCulture);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:Booking:Reference:{referencePrefix}", ct);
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
        if (deliveryQuote.ChecksLocationPolicy)
        {
            var locationVersion = await db.Set<BookingLocationSettings>().Where(x => x.Id == 1).Select(x => x.RowVersion).SingleOrDefaultAsync(ct);
            if ((locationVersion is null) != (deliveryQuote.LocationVersion is null) || locationVersion is not null && !locationVersion.SequenceEqual(deliveryQuote.LocationVersion!))
                throw new CatalogFleetRuleException("booking.delivery_policy_changed");
        }
        if (deliveryQuote.UsesFeePolicy)
        {
            var feeVersion = await db.Set<DeliveryFeeSettings>().Where(x => x.Id == 1).Select(x => x.RowVersion).SingleOrDefaultAsync(ct);
            if ((feeVersion is null) != (deliveryQuote.FeeVersion is null)
                || feeVersion is not null && !feeVersion.SequenceEqual(deliveryQuote.FeeVersion!))
                throw new CatalogFleetRuleException("booking.delivery_policy_changed");
        }
        var reserved = request.VoucherCodes.Count == 0 ? null : await BookingVoucherReservations.CountActiveAsync(db, clock.GetUtcNow().UtcDateTime, ct);
        var quote = await pricing.GetQuoteAsync(modelCode, request.Pickup, request.Return, request.VoucherCodes, "Online", ct, reserved, request.CustomerId)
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
        var references = await db.Set<Booking>().AsNoTracking().Where(x => x.PaymentReference.StartsWith(referencePrefix))
            .Select(x => x.PaymentReference).ToListAsync(ct);
        long lastNumber = 0;
        foreach (var reference in references)
        {
            var suffix = reference[referencePrefix.Length..];
            if (suffix.Length >= 3 && long.TryParse(suffix, NumberStyles.None, CultureInfo.InvariantCulture, out var number))
                lastNumber = Math.Max(lastNumber, number);
        }
        if (lastNumber == long.MaxValue) throw new InvalidOperationException("Booking reference sequence exhausted.");
        var paymentReference = referencePrefix + (lastNumber + 1).ToString("D3", CultureInfo.InvariantCulture);
        var booking = new Booking
        {
            Id = request.RequestId, RequestFingerprint = fingerprint,
            CustomerId = request.CustomerId, ProtectedIdentityNumber = identityNumber is null ? null : protector.Protect(Encoding.UTF8.GetBytes(identityNumber)),
            HoldId = hold.Id, PaymentReference = paymentReference,
            CustomerName = name, Phone = phone, Email = email, DateOfBirth = request.DateOfBirth, CustomerNote = customerNote, PickupLocation = pickupLocation,
            VatCompanyName = vat?.CompanyName, VatTaxCode = vat?.TaxCode, VatEmail = vat?.Email, VatAddress = vat?.Address,
            ReturnLocation = returnLocation, DailyRate = Money(quote.DailyRate), ChargeableDays = quote.ChargeableDays,
            RentalAmount = Money(quote.RentalAmount), DiscountAmount = Money(quote.DiscountAmount), DeliveryFee = deliveryQuote.Fee,
            TotalAmount = amounts.Total, DueNow = amounts.DueNow, DueAtPickup = amounts.DueAtPickup,
            PaymentChoice = request.PaymentChoice.ToString(), VoucherSnapshotJson = JsonSerializer.Serialize(selected.Select(v =>
                new BookingVoucherSnapshot(voucherIds[v.Code], v.Code, v.GroupName, v.Percent))),
            DeliveryPolicySnapshotJson = deliveryQuote.PolicySnapshotJson, CreatedAtUtc = createdAt.UtcDateTime
        };
        db.Add(booking);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return booking;
    }
}
