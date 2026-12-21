namespace SangRental.Domain.Pricing;

public enum BookingPaymentDisposition
{
    RejectUnverified,
    Duplicate,
    Reconcile,
    Confirm
}

/// <summary>
/// Classifies a received payment after the provider notification has been authenticated.
/// Persistence, transaction identity and vehicle allocation must be enforced atomically by the caller.
/// </summary>
public static class BookingPaymentDecision
{
    public static BookingPaymentDisposition Evaluate(
        bool authenticated, bool alreadyProcessed, bool matchesAccountAndReference,
        decimal amountReceived, decimal amountDue, DateTimeOffset holdExpiresAt,
        DateTimeOffset processedAt, bool vehicleAllocated)
    {
        if (!authenticated) return BookingPaymentDisposition.RejectUnverified;
        if (alreadyProcessed) return BookingPaymentDisposition.Duplicate;
        if (!matchesAccountAndReference || amountDue <= 0 || amountReceived != amountDue
            || processedAt >= holdExpiresAt || !vehicleAllocated)
            return BookingPaymentDisposition.Reconcile;
        return BookingPaymentDisposition.Confirm;
    }
}
