using System.ComponentModel.DataAnnotations;

namespace SangRental.Application.Media;

public enum MediaPurpose { Catalog, IdentityDocument, DrivingLicense, Document, HandoverEvidence, Content, VehicleMedia, Favicon, CustomerSignature, CustomerAvatar }
public sealed record PreparedMedia(byte[] Bytes, string Extension, string MediaType, int Width, int Height, MediaPurpose Purpose);
public sealed record StoredMedia(string StorageKey, byte[] ContentHash, string MediaType, int Width, int Height);
public interface IImageProcessingService
{
    Task<PreparedMedia> PrepareAsync(Stream input, string originalName, MediaPurpose purpose, CancellationToken ct = default);
}
public interface IMediaStorage
{
    Task<StoredMedia> SaveNewAsync(PreparedMedia media, CancellationToken ct = default);
    Task<Stream> OpenCatalogReadAsync(string key, CancellationToken ct = default);
    Task<byte[]> ReadPrivateOriginalAsync(string key, CancellationToken ct = default);
    Task DeleteUncommittedAsync(StoredMedia media, CancellationToken ct = default);
    /// <summary>Idempotently removes only customer identity or driving-licence originals.</summary>
    Task DeletePrivateCustomerDocumentAsync(string storageKey, CancellationToken ct = default);
    string ReservePrivateCustomerDocumentKey(MediaPurpose purpose, string extension);
    Task<StoredMedia> SaveReservedPrivateCustomerDocumentAsync(string storageKey, PreparedMedia media, CancellationToken ct = default);
}
public sealed record CatalogImageSummary(Guid Id, string MediaType, int Width, int Height,
    bool IsVisible, bool IsPrimary, bool IsRetired, string RowVersion);
public sealed class MediaValidationException(string code) : Exception(code) { public string Code { get; } = code; }
