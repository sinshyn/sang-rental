namespace SangRental.Domain.Pricing;

/// <summary>Authenticated provider event; unmatched or exceptional payments require manual reconciliation.</summary>
public sealed class SePayTransaction
{
    public long Id { get; set; }
    public Guid? BookingId { get; set; }
    public decimal Amount { get; set; }
    public string Disposition { get; set; } = null!;
    public string? ReconciliationReason { get; set; }
    public DateTime ReceivedAtUtc { get; set; }
}
