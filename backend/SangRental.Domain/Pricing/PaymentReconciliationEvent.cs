namespace SangRental.Domain.Pricing;

/// <summary>Append-only administrative work history; does not change payment or booking state.</summary>
public sealed class PaymentReconciliationEvent
{
    public Guid Id { get; set; }
    public long TransactionId { get; set; }
    public int Sequence { get; set; }
    public string Status { get; set; } = null!;
    public string Note { get; set; } = null!;
    public string ActorReference { get; set; } = null!;
    public DateTime OccurredAtUtc { get; set; }
}
