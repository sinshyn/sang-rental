namespace SangRental.Domain.CatalogFleet;

public sealed class Article
{
    public Guid Id { get; set; }
    public string Title { get; set; } = null!;
    public string Content { get; set; } = null!;
    public string? Slug { get; set; }
    public string? Topic { get; set; }
    public string? Summary { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }
    public bool IsPublished { get; set; }
    public Guid? CoverMediaId { get; set; }
    public int DisplayOrder { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public string CreatedByReference { get; set; } = null!;
    public byte[] RowVersion { get; set; } = null!;
}
