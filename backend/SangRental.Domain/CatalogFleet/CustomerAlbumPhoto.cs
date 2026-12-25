namespace SangRental.Domain.CatalogFleet;

public sealed class CustomerAlbumPhoto
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public string StorageKey { get; set; } = null!;
    public string MediaType { get; set; } = null!;
    public string Caption { get; set; } = null!;
    public bool IsPublished { get; set; }
    public long DisplayOrder { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public string CreatedByReference { get; set; } = null!;
    public byte[] RowVersion { get; set; } = null!;
}
