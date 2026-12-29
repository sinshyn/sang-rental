namespace SangRental.Domain.Pricing;

/// <summary>Calculates verified funds; legacy manual confirmations require reconciliation.</summary>
public static class RecordedBookingPayment
{
    public static decimal? Amount(decimal total, decimal dueNow, decimal onlineAmount, bool manual, bool manualDueNowRecorded, bool balancePaid) =>
        balancePaid ? total : manual ? manualDueNowRecorded ? dueNow : null : onlineAmount;
}
