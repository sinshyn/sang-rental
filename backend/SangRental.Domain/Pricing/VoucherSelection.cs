namespace SangRental.Domain.Pricing;

public sealed record EvaluatedVoucher(string Code, string GroupName, string EligibilityKind, decimal Percent, decimal MinimumDays,
    bool Eligible, string? UnavailableReason, decimal RemainingChargeableDays);

public sealed record VoucherSelectionResult(IReadOnlyList<EvaluatedVoucher> Options,
    IReadOnlyList<string> SelectedCodes, IReadOnlyList<decimal> SelectedPercentages);

public sealed class VoucherSelectionException(string code) : Exception(code)
{
    public string Code { get; } = code;
}

public static class VoucherSelection
{
    /// <summary>
    /// The caller must first restrict vouchers to the model/category scope and resolve customer
    /// eligibility from verified server-side payment history.
    /// Online payment eligibility here is conditional on the chosen method, not evidence of payment.
    /// </summary>
    public static VoucherSelectionResult Evaluate(IEnumerable<Voucher> vouchers, decimal chargeableDays,
        bool hasVerifiedPaidBooking, bool intendsOnlinePayment, IReadOnlyList<string> selectedCodes,
        IReadOnlyDictionary<Guid, int>? usageCounts = null)
    {
        ArgumentNullException.ThrowIfNull(vouchers);
        ArgumentNullException.ThrowIfNull(selectedCodes);
        if (chargeableDays < 0 || selectedCodes.Count > 50
            || selectedCodes.Any(x => string.IsNullOrWhiteSpace(x) || x.Length > 64))
            throw new VoucherSelectionException("pricing.invalid_quote");

        var options = vouchers.Where(v => !v.IsDeleted && v.IsEnabled && v.IsVisible).Select(v =>
        {
            var reason = v.UsageLimit is not null && (usageCounts is null || usageCounts.GetValueOrDefault(v.Id) >= v.UsageLimit) ? "usage_limit"
                : v.MinimumChargeableDays > chargeableDays ? "minimum_days"
                : v.EligibilityKind == "ReturningCustomer" && !hasVerifiedPaidBooking ? "customer_unverified"
                : v.EligibilityKind == "OnlinePayment" && !intendsOnlinePayment ? "online_required"
                : v.EligibilityKind is not ("Duration" or "ReturningCustomer" or "OnlinePayment") ? "unsupported"
                : null;
            return new EvaluatedVoucher(v.Code, v.GroupName, v.EligibilityKind, v.DiscountPercent, v.MinimumChargeableDays,
                reason is null, reason, Math.Max(0m, v.MinimumChargeableDays - chargeableDays));
        }).ToList();
        var selected = selectedCodes.Select(x => x.Trim().ToUpperInvariant()).ToArray();
        if (selected.Distinct(StringComparer.Ordinal).Count() != selected.Length)
            throw new VoucherSelectionException("pricing.duplicate_voucher");
        var chosen = options.Where(v => selected.Contains(v.Code, StringComparer.Ordinal)).ToList();
        if (chosen.Count != selected.Length || chosen.Any(v => !v.Eligible)
            || chosen.GroupBy(v => v.GroupName, StringComparer.OrdinalIgnoreCase).Any(group => group.Count() > 1)
            || chosen.GroupBy(v => v.EligibilityKind, StringComparer.OrdinalIgnoreCase).Any(group => group.Count() > 1))
            throw new VoucherSelectionException("pricing.voucher_not_eligible");
        return new VoucherSelectionResult(options, selected, chosen.Select(v => v.Percent).ToList());
    }
}
