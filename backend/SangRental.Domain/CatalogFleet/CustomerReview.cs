namespace SangRental.Domain.CatalogFleet;

public sealed class CustomerReview
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public string CustomerName { get; set; } = null!;
    public string Content { get; set; } = null!;
    public int Rating { get; set; }
    public string Source { get; set; } = null!;
    public string? AvatarStorageKey { get; set; }
    public string? AvatarMediaType { get; set; }
    public bool IsPublished { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public string CreatedByReference { get; set; } = null!;
    public byte[] RowVersion { get; set; } = null!;
}
