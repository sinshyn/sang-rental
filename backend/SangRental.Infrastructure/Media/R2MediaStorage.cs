using System.Net;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Options;
using SangRental.Application.Media;

namespace SangRental.Infrastructure.Media;

// R2 responses are buffered with a strict limit before returning to ASP.NET: the SDK response,
// its network stream and the deadline all remain alive until the complete body is consumed.
public sealed class R2MediaStorage : IMediaStorage, IDisposable
{
    private readonly IAmazonS3 client;
    private readonly bool ownsClient;
    private readonly R2Options settings;
    private readonly IDataProtector protector;
    private readonly TimeProvider clock;
    private readonly long maxBytes;
    private readonly long contentMaxBytes;
    public R2MediaStorage(IOptions<MediaOptions> options, IDataProtectionProvider protection, TimeProvider clock)
        : this(options, protection, clock, null) { }
    public R2MediaStorage(IOptions<MediaOptions> options, IDataProtectionProvider protection, TimeProvider clock, IAmazonS3? testClient)
    {
        settings = options.Value.R2;
        if (!Uri.TryCreate(settings.Endpoint, UriKind.Absolute, out var endpoint) || endpoint.Scheme != Uri.UriSchemeHttps || !endpoint.IsDefaultPort
            || endpoint.UserInfo.Length != 0 || endpoint.Query.Length != 0 || endpoint.Fragment.Length != 0 || endpoint.AbsolutePath != "/"
            || !Regex.IsMatch(endpoint.Host, @"^[a-f0-9]{32}\.r2\.cloudflarestorage\.com$", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)
            || !Regex.IsMatch(settings.Bucket, @"^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$")
            || string.IsNullOrWhiteSpace(settings.AccessKeyId) || string.IsNullOrWhiteSpace(settings.SecretAccessKey)
            || settings.TimeoutSeconds is < 1 or > 120)
            throw new InvalidOperationException("Invalid R2 media configuration.");
        ownsClient = testClient is null;
        client = testClient ?? new AmazonS3Client(new BasicAWSCredentials(settings.AccessKeyId, settings.SecretAccessKey),
            new AmazonS3Config { ServiceURL = endpoint.ToString(), ForcePathStyle = true, AuthenticationRegion = "auto", MaxErrorRetry = 0 });
        protector = protection.CreateProtector("SangRental.PrivateOriginalMedia.v1");
        this.clock = clock;
        maxBytes = options.Value.MaxUploadBytes + 1024 * 1024;
        contentMaxBytes = Math.Max(options.Value.MaxUploadBytes, ContentVideoValidation.MaxBytes) + 1024 * 1024;
    }
    public async Task<StoredMedia> SaveNewAsync(PreparedMedia media, CancellationToken ct = default)
    {
        var now = clock.GetUtcNow();
        var prefix = media.Purpose switch { MediaPurpose.Catalog => "catalog", MediaPurpose.Content => "content", _ => "private/" + media.Purpose };
        var date = now.ToString("yyyy/MM/dd", System.Globalization.CultureInfo.InvariantCulture);
        var key = $"{prefix}/{date}/{Guid.CreateVersion7(now):N}{media.Extension}";
        Validate(key, media.Purpose is MediaPurpose.Catalog or MediaPurpose.Content);
        var bytes = media.Purpose is MediaPurpose.Catalog or MediaPurpose.Content ? media.Bytes : protector.Protect(media.Bytes);
        if (bytes.LongLength > (media.Purpose == MediaPurpose.Content ? contentMaxBytes : maxBytes)) throw new MediaValidationException("media.too_large");
        using var deadline = Deadline(ct);
        try
        {
            using var stream = new MemoryStream(bytes, writable: false);
            await client.PutObjectAsync(new PutObjectRequest { BucketName = settings.Bucket, Key = key, InputStream = stream, ContentType = media.MediaType, AutoCloseStream = false, IfNoneMatch = "*", DisablePayloadSigning = true, DisableDefaultChecksumValidation = true }, deadline.Token);
            return new(key, SHA256.HashData(media.Bytes), media.MediaType, media.Width, media.Height);
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
        catch (Exception e) when (e is AmazonServiceException or AmazonClientException or IOException or OperationCanceledException) { throw new IOException("Media storage unavailable."); }
    }
    public async Task<Stream> OpenCatalogReadAsync(string key, CancellationToken ct = default) => await ReadAsync(key, true, ct);
    public async Task<byte[]> ReadPrivateOriginalAsync(string key, CancellationToken ct = default)
    {
        using var buffer = await ReadAsync(key, false, ct);
        return protector.Unprotect(buffer.ToArray());
    }
    private async Task<MemoryStream> ReadAsync(string key, bool catalog, CancellationToken ct)
    {
        Validate(key, catalog);
        var readLimit = key.StartsWith("content/", StringComparison.Ordinal) ? contentMaxBytes : maxBytes;
        using var deadline = Deadline(ct);
        try
        {
            using var response = await client.GetObjectAsync(settings.Bucket, key, deadline.Token);
            if (response.ContentLength < 0 || response.ContentLength > readLimit) throw new IOException("Media exceeds configured limit.");
            var buffer = new MemoryStream((int)response.ContentLength);
            try
            {
                var block = new byte[81920];
                int count;
                while ((count = await response.ResponseStream.ReadAsync(block, deadline.Token)) != 0)
                {
                    if (buffer.Length + count > readLimit) throw new IOException("Media exceeds configured limit.");
                    await buffer.WriteAsync(block.AsMemory(0, count), deadline.Token);
                }
                if (buffer.Length != response.ContentLength) throw new IOException("Incomplete media response.");
                buffer.Position = 0;
                return buffer;
            }
            catch { buffer.Dispose(); throw; }
        }
        catch (AmazonS3Exception e) when (e.StatusCode == HttpStatusCode.NotFound) { throw new FileNotFoundException(); }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
        catch (Exception e) when (e is AmazonServiceException or AmazonClientException or IOException or OperationCanceledException) { throw new IOException("Media storage unavailable."); }
    }
    public async Task DeleteUncommittedAsync(StoredMedia media, CancellationToken ct = default)
    {
        Validate(media.StorageKey, (media.StorageKey.StartsWith("catalog/", StringComparison.Ordinal) || media.StorageKey.StartsWith("content/", StringComparison.Ordinal)));
        using var deadline = Deadline(ct);
        try { await client.DeleteObjectAsync(settings.Bucket, media.StorageKey, deadline.Token); }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
        catch (Exception e) when (e is AmazonServiceException or AmazonClientException or IOException or OperationCanceledException) { throw new IOException("Media storage unavailable."); }
    }
    public async Task DeletePrivateCustomerDocumentAsync(string storageKey, CancellationToken ct = default)
    {
        if (!storageKey.StartsWith("private/IdentityDocument/", StringComparison.Ordinal)
            && !storageKey.StartsWith("private/DrivingLicense/", StringComparison.Ordinal)
            && !storageKey.StartsWith("private/CustomerAvatar/", StringComparison.Ordinal))
            throw new MediaValidationException("media.invalid_storage_key");
        Validate(storageKey, false);
        using var deadline = Deadline(ct);
        try { await client.DeleteObjectAsync(settings.Bucket, storageKey, deadline.Token); }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
        catch (Exception e) when (e is AmazonServiceException or AmazonClientException or IOException or OperationCanceledException) { throw new IOException("Media storage unavailable."); }
    }
    public string ReservePrivateCustomerDocumentKey(MediaPurpose purpose, string extension)
        => PrivateCustomerDocumentKey.Reserve(purpose, extension, clock.GetUtcNow());

    public async Task<StoredMedia> SaveReservedPrivateCustomerDocumentAsync(string storageKey, PreparedMedia media, CancellationToken ct = default)
    {
        PrivateCustomerDocumentKey.ValidateMedia(storageKey, media);
        Validate(storageKey, false);
        var hash = SHA256.HashData(media.Bytes);
        var encrypted = protector.Protect(media.Bytes);
        if (encrypted.LongLength > maxBytes) throw new MediaValidationException("media.too_large");
        using var deadline = Deadline(ct);
        try
        {
            using var stream = new MemoryStream(encrypted, writable: false);
            await client.PutObjectAsync(new PutObjectRequest { BucketName = settings.Bucket, Key = storageKey,
                InputStream = stream, ContentType = media.MediaType, AutoCloseStream = false, IfNoneMatch = "*",
                DisablePayloadSigning = true, DisableDefaultChecksumValidation = true }, deadline.Token);
        }
        catch (AmazonS3Exception e) when (e.StatusCode == HttpStatusCode.PreconditionFailed)
        {
            var existing = await ReadPrivateOriginalAsync(storageKey, ct);
            if (!CryptographicOperations.FixedTimeEquals(SHA256.HashData(existing), hash))
                throw new MediaValidationException("media.document_conflict");
        }
        catch (OperationCanceledException) when (ct.IsCancellationRequested) { throw; }
        catch (Exception e) when (e is AmazonServiceException or AmazonClientException or IOException or OperationCanceledException) { throw new IOException("Media storage unavailable."); }
        return new(storageKey, hash, media.MediaType, media.Width, media.Height);
    }
    private CancellationTokenSource Deadline(CancellationToken ct) { var cts = CancellationTokenSource.CreateLinkedTokenSource(ct); cts.CancelAfter(TimeSpan.FromSeconds(settings.TimeoutSeconds)); return cts; }
    private static void Validate(string key, bool catalog)
    {
        const string tail = @"/[0-9]{4}/[0-9]{2}/[0-9]{2}/[a-f0-9]{32}";
        const string images = @"\.(?:webp|jpg|jpeg|png|gif|bmp)";
        var pattern = catalog
            ? @"\A(?:catalog" + tail + images + "|content" + tail + @"\.(?:webp|jpg|jpeg|png|gif|bmp|ico|mp4|webm))\z"
            : @"\Aprivate/(?:IdentityDocument|DrivingLicense|CustomerAvatar|Document|HandoverEvidence|VehicleMedia)" + tail + images + @"\z";
        if (!Regex.IsMatch(key, pattern, RegexOptions.CultureInvariant))
            throw new MediaValidationException("media.invalid_storage_key");
    }
    public void Dispose() { if (ownsClient) client.Dispose(); }
}
