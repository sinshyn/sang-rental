namespace SangRental.Domain.Notifications;

/// <summary>Encrypted email awaiting dispatch, or an explicitly recorded dispatch outcome.</summary>
public sealed class NotificationOutbox
{
    public Guid Id { get; set; }
    public byte[] EncryptedPayload { get; set; } = [];
    public string Status { get; set; } = "Pending";
    public int Attempts { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime NextAttemptAtUtc { get; set; }
    public DateTime? LeaseUntilUtc { get; set; }
    public Guid? LeaseId { get; set; }
    public string? ProviderMessageId { get; set; }
    public byte[] RowVersion { get; set; } = [];
}
