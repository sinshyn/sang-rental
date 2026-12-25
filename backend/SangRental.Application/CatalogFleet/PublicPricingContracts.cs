namespace SangRental.Application.CatalogFleet;

public sealed record PublicVoucherOption(string Code, string GroupName, string EligibilityKind, decimal Percent, decimal MinimumDays,
    bool Eligible, string? UnavailableReason, string RemainingChargeableDays);
public sealed record PublicQuote(string DailyRate, decimal ChargeableDays, string RentalAmount,
    string DiscountAmount, string TotalAmount, IReadOnlyList<PublicVoucherOption> Vouchers,
    IReadOnlyList<string> SelectedCodes);
