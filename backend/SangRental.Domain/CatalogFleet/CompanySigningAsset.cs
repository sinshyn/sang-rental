namespace SangRental.Domain.CatalogFleet;

/// <summary>An immutable version of the company signature and seal used in handovers.</summary>
public sealed class CompanySigningAsset
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public string SignatureStorageKey { get; set; } = null!;
    public byte[] SignatureHash { get; set; } = null!;
    public string SealStorageKey { get; set; } = null!;
    public byte[] SealHash { get; set; } = null!;
    public DateTime CreatedAtUtc { get; set; }
    public string CreatedByReference { get; set; } = null!;
}
