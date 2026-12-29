using System.Security.Cryptography;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using SangRental.Application.Media;

namespace SangRental.Infrastructure.Media;

public sealed class LocalMediaStorage : IMediaStorage
{
    private readonly string root;
    private readonly IDataProtector protector;
    private readonly TimeProvider clock;
    public LocalMediaStorage(IOptions<MediaOptions> options, IHostEnvironment environment,
        IDataProtectionProvider protection, TimeProvider clock)
    {
        var configured = options.Value.RootPath;
        if (!environment.IsDevelopment() && !Path.IsPathFullyQualified(configured))
            throw new InvalidOperationException("Configure an absolute durable Media:RootPath outside web roots.");
        root = Path.GetFullPath(configured, environment.ContentRootPath);
        var webRoot = Path.GetFullPath("wwwroot", environment.ContentRootPath);
        if (root.Equals(webRoot, StringComparison.OrdinalIgnoreCase)
            || root.StartsWith(webRoot + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Media storage must be outside wwwroot.");
        protector = protection.CreateProtector("SangRental.PrivateOriginalMedia.v1");
        this.clock = clock;
    }

    public async Task<StoredMedia> SaveNewAsync(PreparedMedia media, CancellationToken ct = default)
    {
        var prefix = media.Purpose switch { MediaPurpose.Catalog => "catalog", MediaPurpose.Content => "content", _ => "private/" + media.Purpose };
        var uploadedAt = clock.GetUtcNow();
        var date = uploadedAt.ToString("yyyy/MM/dd", System.Globalization.CultureInfo.InvariantCulture);
        var payload = media.Purpose is MediaPurpose.Catalog or MediaPurpose.Content ? media.Bytes : protector.Protect(media.Bytes);
        for (var attempt = 0; attempt < 3; attempt++)
        {
            var key = $"{prefix}/{date}/{Guid.CreateVersion7(uploadedAt):N}{media.Extension}";
            var path = Resolve(key, media.Purpose is MediaPurpose.Catalog or MediaPurpose.Content);
            Directory.CreateDirectory(Path.GetDirectoryName(path)!);
            var created = false;
            try
            {
                await using (var stream = new FileStream(path, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, true))
                {
                    created = true;
                    await stream.WriteAsync(payload, ct);
                    await stream.FlushAsync(ct);
                }
                return new(key, SHA256.HashData(media.Bytes), media.MediaType, media.Width, media.Height);
            }
            catch (IOException) when (!created && File.Exists(path)) { /* Generate a different UUID; never overwrite. */ }
            catch
            {
                if (created) File.Delete(path);
                throw;
            }
        }
        throw new IOException("Could not allocate a new media file.");
    }

    public Task<Stream> OpenCatalogReadAsync(string key, CancellationToken ct = default) { ct.ThrowIfCancellationRequested(); return Task.FromResult<Stream>(new FileStream(Resolve(key, true), FileMode.Open, FileAccess.Read, FileShare.Read)); }
    // Internal primitive only: future document aggregate must authorize and audit before calling.
    public async Task<byte[]> ReadPrivateOriginalAsync(string key, CancellationToken ct = default) => protector.Unprotect(await File.ReadAllBytesAsync(Resolve(key, false), ct));
    public Task DeleteUncommittedAsync(StoredMedia media, CancellationToken ct = default)
    {
        var path = Resolve(media.StorageKey, (media.StorageKey.StartsWith("catalog/", StringComparison.Ordinal) || media.StorageKey.StartsWith("content/", StringComparison.Ordinal)));
        ct.ThrowIfCancellationRequested();
        File.Delete(path);
        return Task.CompletedTask;
    }

    public Task DeletePrivateCustomerDocumentAsync(string storageKey, CancellationToken ct = default)
    {
        if (!storageKey.StartsWith("private/IdentityDocument/", StringComparison.Ordinal)
            && !storageKey.StartsWith("private/DrivingLicense/", StringComparison.Ordinal)
            && !storageKey.StartsWith("private/CustomerAvatar/", StringComparison.Ordinal))
            throw new MediaValidationException("media.invalid_storage_key");
        var path = Resolve(storageKey, false);
        ct.ThrowIfCancellationRequested();
        File.Delete(path); // File.Delete is idempotent for an already absent file.
        return Task.CompletedTask;
    }

    public string ReservePrivateCustomerDocumentKey(MediaPurpose purpose, string extension)
        => PrivateCustomerDocumentKey.Reserve(purpose, extension, clock.GetUtcNow());

    public async Task<StoredMedia> SaveReservedPrivateCustomerDocumentAsync(string storageKey, PreparedMedia media, CancellationToken ct = default)
    {
        PrivateCustomerDocumentKey.ValidateMedia(storageKey, media);
        var path = Resolve(storageKey, false);
        var hash = SHA256.HashData(media.Bytes);
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        var created = false;
        try
        {
            await using var stream = new FileStream(path, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, true);
            created = true;
            var encrypted = protector.Protect(media.Bytes);
            await stream.WriteAsync(encrypted, ct);
            await stream.FlushAsync(ct);
        }
        catch (IOException) when (!created && File.Exists(path))
        {
            var existing = await ReadPrivateOriginalAsync(storageKey, ct);
            if (!CryptographicOperations.FixedTimeEquals(SHA256.HashData(existing), hash))
                throw new MediaValidationException("media.document_conflict");
        }
        catch
        {
            if (created) File.Delete(path);
            throw;
        }
        return new(storageKey, hash, media.MediaType, media.Width, media.Height);
    }

    private string Resolve(string key, bool catalog)
    {
        const string tail = @"/[0-9]{4}/[0-9]{2}/[0-9]{2}/[a-f0-9]{32}";
        const string images = @"\.(?:webp|jpg|jpeg|png|gif|bmp)";
        var pattern = catalog
            ? @"\A(?:catalog" + tail + images + "|content" + tail + @"\.(?:webp|jpg|jpeg|png|gif|bmp|ico|mp4|webm))\z"
            : @"\Aprivate/(?:IdentityDocument|DrivingLicense|CustomerAvatar|Document|HandoverEvidence|VehicleMedia)" + tail + images + @"\z";
        if (!Regex.IsMatch(key, pattern, RegexOptions.CultureInvariant))
            throw new MediaValidationException("media.invalid_storage_key");
        return Path.Combine(root, key.Replace('/', Path.DirectorySeparatorChar));
    }
}
