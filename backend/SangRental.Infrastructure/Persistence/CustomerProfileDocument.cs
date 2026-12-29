namespace SangRental.Infrastructure.Persistence;

// Rows are retained independently of the Identity user until the encrypted object is deleted.
public sealed class CustomerProfileDocument
{
    public Guid Id { get; set; }
    public Guid CustomerId { get; set; }
    public required string Kind { get; set; }
    public required string StorageKey { get; set; }
    public required string MediaType { get; set; }
    public required string State { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}
