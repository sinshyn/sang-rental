namespace SangRental.Domain.CatalogFleet;

public sealed class ContentMedia
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid? VehicleModelId { get; set; }
    public Guid? VehicleCategoryId { get; set; }
    public string StorageKey { get; set; } = null!;
    public string MediaType { get; set; } = null!;
    public long Length { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public string CreatedByReference { get; set; } = null!;
}
