namespace SangRental.Domain.CatalogFleet;

public sealed class ArticleMedia
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid DraftId { get; set; }
    public string StorageKey { get; set; } = null!;
    public string MediaType { get; set; } = null!;
    public long Length { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public string CreatedByReference { get; set; } = null!;
}
