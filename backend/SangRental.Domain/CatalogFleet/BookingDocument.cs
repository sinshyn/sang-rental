namespace SangRental.Domain.CatalogFleet;

/// <summary>Private customer document metadata; file contents remain in encrypted media storage.</summary>
public sealed class BookingDocument
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid BookingId { get; set; }
    public string Kind { get; set; } = null!;
    public string StorageKey { get; set; } = null!;
    public string MediaType { get; set; } = null!;
    public byte[] ContentHash { get; set; } = null!;
    public DateTime CreatedAtUtc { get; set; }
    public bool IsStored { get; set; }
    public DateTime? DeleteAfterUtc { get; set; }
    public DateTime? DeletedAtUtc { get; set; }
    public byte[] RowVersion { get; set; } = null!;
}
