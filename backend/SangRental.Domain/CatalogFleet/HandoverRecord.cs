namespace SangRental.Domain.CatalogFleet;

/// <summary>A completed handover and its immutable, privately stored evidence.</summary>
public sealed class HandoverRecord
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid BookingId { get; set; }
    public Guid CompanySigningAssetId { get; set; }
    public string CustomerSignatureStorageKey { get; set; } = null!;
    public byte[] CustomerSignatureHash { get; set; } = null!;
    public byte[] ProtectedReceiptSnapshot { get; set; } = null!;
    public byte[] ReceiptSnapshotHash { get; set; } = null!;
    public DateTime HandedOverAtUtc { get; set; }
    public string CreatedByReference { get; set; } = null!;
}
