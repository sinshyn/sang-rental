using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;

namespace SangRental.Infrastructure.Persistence;

public sealed class PublicPricingQueryService(SangRentalDbContext db, PublicCatalogQueryService catalog)
{
    public async Task<IReadOnlyList<PublicVoucherOption>?> GetVoucherOptionsAsync(string modelCode, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(modelCode) || modelCode.Length > 64) throw new CatalogFleetRuleException("pricing.invalid_quote");
        if (await catalog.GetModelAsync(modelCode, ct) is null) return null;
        var model = await db.Set<VehicleModel>().AsNoTracking().SingleAsync(x => x.Code == modelCode, ct);
        var vouchers = await db.Set<Voucher>().AsNoTracking().Where(VoucherScope.VisibleFor(model.Id, model.VehicleCategoryId))
            .OrderBy(x => x.GroupName).ThenBy(x => x.Code).ToListAsync(ct);
        return vouchers.Select(x => new PublicVoucherOption(x.Code, x.GroupName, x.EligibilityKind, x.DiscountPercent, x.MinimumChargeableDays,
            false, null, "0")).ToList();
    }

    public async Task<PublicQuote?> GetQuoteAsync(string modelCode, DateTimeOffset start, DateTimeOffset end,
        IReadOnlyList<string> selectedCodes, string? paymentMethod, CancellationToken ct,
        IReadOnlyDictionary<Guid, int>? reservedCounts = null, Guid? customerId = null)
    {
        if (string.IsNullOrWhiteSpace(modelCode) || modelCode.Length > 64 || end <= start
            || selectedCodes.Count > 50 || selectedCodes.Any(x => string.IsNullOrWhiteSpace(x) || x.Length > 64)
            || paymentMethod is not (null or "Online" or "Other"))
            throw new CatalogFleetRuleException("pricing.invalid_quote");
        var visible = await catalog.GetModelAsync(modelCode, ct);
        if (visible is null) return null;
        var model = await db.Set<VehicleModel>().AsNoTracking().SingleAsync(x => x.Code == modelCode, ct);
        var rate = await db.Set<ModelDailyPrice>().AsNoTracking()
            .Where(x => x.VehicleModelId == model.Id && x.EffectiveToUtc == null)
            .Select(x => (decimal?)x.DailyRate).SingleOrDefaultAsync(ct);
        if (rate is null) return null;
        var policy = await db.Set<ModelSurchargePolicy>().AsNoTracking().SingleOrDefaultAsync(x => x.VehicleModelId == model.Id, ct);
        var days = policy is null ? RentalDurationPricing.ChargeableDaysDefault(end - start)
            : RentalDurationPricing.RentalChargeableDays(end - start, policy.FirstThresholdMinutes,
                policy.FirstPercent, policy.SecondThresholdMinutes, policy.SecondPercent);
        var vouchers = await db.Set<Voucher>().AsNoTracking().Where(VoucherScope.VisibleFor(model.Id, model.VehicleCategoryId))
            .OrderBy(x => x.GroupName).ThenBy(x => x.Code).ToListAsync(ct);
        var voucherIds = vouchers.Where(x => x.UsageLimit != null).Select(x => x.Id).ToArray();
        var usageCounts = await db.Set<VoucherUsage>().AsNoTracking().Where(x => voucherIds.Contains(x.VoucherId))
            .GroupBy(x => x.VoucherId).Select(g => new { VoucherId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.VoucherId, x => x.Count, ct);
        if (reservedCounts is not null)
            foreach (var (id, count) in reservedCounts)
                usageCounts[id] = usageCounts.GetValueOrDefault(id) + count;
        VoucherSelectionResult selection;
        try
        {
            var hasVerifiedPaidBooking = customerId.HasValue && await db.Set<Booking>().AsNoTracking()
                .Where(b => b.CustomerId == customerId)
                .AnyAsync(b => db.Set<SePayTransaction>().Any(t => t.BookingId == b.Id && t.Disposition == "Confirmed" && t.Amount > 0)
                    || (b.DueNow > 0 && db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == b.Id && a.ActionCode == "ManualPaymentConfirmed")
                        && db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == b.Id && a.ActionCode == "ManualPaymentDueNowConfirmed")), ct);
            selection = VoucherSelection.Evaluate(vouchers, days, hasVerifiedPaidBooking,
                intendsOnlinePayment: paymentMethod == "Online", selectedCodes, usageCounts);
        }
        catch (VoucherSelectionException e) { throw new CatalogFleetRuleException(e.Code); }
        var kinds = vouchers.ToDictionary(x => x.Code, x => x.EligibilityKind, StringComparer.Ordinal);
        var options = selection.Options.Select(x => new PublicVoucherOption(x.Code, x.GroupName, kinds[x.Code],
            x.Percent, x.MinimumDays, x.Eligible, x.UnavailableReason,
            x.RemainingChargeableDays.ToString("0.####", System.Globalization.CultureInfo.InvariantCulture))).ToList();
        try
        {
            var rental = rate.Value * days;
            var discount = VoucherDiscount.Calculate(rental, selection.SelectedPercentages);
            // Monetary presentation is rounded once, to the two decimal places agreed for VND amounts.
            static decimal Money(decimal value) => decimal.Round(value, 2, MidpointRounding.AwayFromZero);
            var roundedRental = Money(rental);
            var roundedTotal = Money(rental - discount);
            var roundedDiscount = roundedRental - roundedTotal;
            static string Text(decimal value) => value.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture);
            return new PublicQuote(Text(rate.Value), days, Text(roundedRental), Text(roundedDiscount),
                Text(roundedTotal), options, selection.SelectedCodes);
        }
        catch (OverflowException) { throw new CatalogFleetRuleException("pricing.invalid_quote"); }
    }
}
