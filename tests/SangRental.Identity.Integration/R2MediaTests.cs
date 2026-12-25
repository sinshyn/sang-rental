using System.Net;
using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using SangRental.Application.Media;
using SangRental.Infrastructure.Media;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyR2Async()
    {
        var protection = new EphemeralDataProtectionProvider();
        var options = new MediaOptions { R2 = new() { Endpoint = "https://00000000000000000000000000000000.r2.cloudflarestorage.com", Bucket = "test-bucket", AccessKeyId = "test", SecretAccessKey = "test", TimeoutSeconds = 1 } };
        using var fake = new FakeS3();
        using var storage = new R2MediaStorage(Options.Create(options), protection, TimeProvider.System, fake);
        byte[] bytes = [1, 2, 3, 4];
        var catalog = await storage.SaveNewAsync(new(bytes, ".webp", "image/webp", 1, 1, MediaPurpose.Catalog));
        Check(catalog.StorageKey.StartsWith("catalog/") && fake.Bucket == "test-bucket" && fake.PutOptions, "R2 catalog namespace and safe upload options");
        using (var content = await storage.OpenCatalogReadAsync(catalog.StorageKey)) { using var output = new MemoryStream(); await content.CopyToAsync(output); Check(output.ToArray().SequenceEqual(bytes), "R2 catalog roundtrip"); }
        var video = await storage.SaveNewAsync(new(bytes, ".webm", "video/webm", 0, 0, MediaPurpose.Content));
        Check(video.StorageKey.StartsWith("content/") && video.StorageKey.EndsWith(".webm"), "R2 content video namespace");
        using (var content = await storage.OpenCatalogReadAsync(video.StorageKey)) { using var output = new MemoryStream(); await content.CopyToAsync(output); Check(output.ToArray().SequenceEqual(bytes), "R2 content video roundtrip"); }
        var secret = await storage.SaveNewAsync(new(bytes, ".jpg", "image/jpeg", 1, 1, MediaPurpose.IdentityDocument));
        Check(secret.StorageKey.StartsWith("private/IdentityDocument/") && !fake.Objects[secret.StorageKey].SequenceEqual(bytes), "R2 private content encrypted");
        Check((await storage.ReadPrivateOriginalAsync(secret.StorageKey)).SequenceEqual(bytes), "R2 private content decrypts");
        await ExpectAsync<MediaValidationException>(() => storage.DeletePrivateCustomerDocumentAsync(catalog.StorageKey));
        await storage.DeletePrivateCustomerDocumentAsync(secret.StorageKey);
        await storage.DeletePrivateCustomerDocumentAsync(secret.StorageKey);
        Check(!fake.Objects.ContainsKey(secret.StorageKey), "R2 private customer document deletion is idempotent");
        var reserved = storage.ReservePrivateCustomerDocumentKey(MediaPurpose.DrivingLicense, ".jpg");
        var license = new PreparedMedia(bytes, ".jpg", "image/jpeg", 1, 1, MediaPurpose.DrivingLicense);
        await storage.SaveReservedPrivateCustomerDocumentAsync(reserved, license);
        await storage.SaveReservedPrivateCustomerDocumentAsync(reserved, license);
        Check((await storage.ReadPrivateOriginalAsync(reserved)).SequenceEqual(bytes), "R2 reserved private document upload is idempotent");
        await ExpectAsync<MediaValidationException>(() => storage.SaveReservedPrivateCustomerDocumentAsync(reserved, license with { Bytes = [9] }));
        await storage.DeletePrivateCustomerDocumentAsync(reserved);
        await ExpectAsync<MediaValidationException>(() => storage.OpenCatalogReadAsync(secret.StorageKey));
        await ExpectAsync<MediaValidationException>(() => storage.OpenCatalogReadAsync(catalog.StorageKey + "\n"));
        fake.Missing = true; await ExpectAsync<FileNotFoundException>(() => storage.OpenCatalogReadAsync(catalog.StorageKey)); fake.Missing = false;
        fake.Fail = true; await ExpectAsync<IOException>(() => storage.OpenCatalogReadAsync(catalog.StorageKey)); fake.Fail = false;
        fake.Truncate = true; await ExpectAsync<IOException>(() => storage.OpenCatalogReadAsync(catalog.StorageKey)); fake.Truncate = false;
        fake.DelayBody = true; await ExpectAsync<IOException>(() => storage.OpenCatalogReadAsync(catalog.StorageKey)); fake.DelayBody = false;
        using var cancelled = new CancellationTokenSource(); cancelled.Cancel();
        await ExpectAsync<OperationCanceledException>(() => storage.OpenCatalogReadAsync(catalog.StorageKey, cancelled.Token));
        await storage.DeleteUncommittedAsync(catalog); Check(!fake.Objects.ContainsKey(catalog.StorageKey), "R2 cleanup deletes exact key");
    }
    private sealed class FakeS3 : AmazonS3Client
    {
        public readonly Dictionary<string, byte[]> Objects = new(); public string? Bucket; public bool PutOptions, Missing, Fail, Truncate, DelayBody;
        public FakeS3() : base(new BasicAWSCredentials("test", "test"), new AmazonS3Config { ServiceURL = "https://localhost", ForcePathStyle = true }) { }
        public override async Task<PutObjectResponse> PutObjectAsync(PutObjectRequest request, CancellationToken ct = default)
        {
            Bucket = request.BucketName; PutOptions = request.IfNoneMatch == "*" && request.DisablePayloadSigning == true && request.DisableDefaultChecksumValidation == true;
            using var copy = new MemoryStream(); await request.InputStream.CopyToAsync(copy, ct);
            if (request.IfNoneMatch == "*" && Objects.ContainsKey(request.Key)) throw new AmazonS3Exception("exists") { StatusCode = HttpStatusCode.PreconditionFailed };
            Objects.Add(request.Key, copy.ToArray()); return new PutObjectResponse();
        }
        public override Task<GetObjectResponse> GetObjectAsync(string bucketName, string key, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();
            if (Missing || !Objects.TryGetValue(key, out var bytes)) throw new AmazonS3Exception("missing") { StatusCode = HttpStatusCode.NotFound };
            if (Fail) throw new AmazonS3Exception("secret must not escape") { StatusCode = HttpStatusCode.ServiceUnavailable };
            var response = new GetObjectResponse { ResponseStream = DelayBody ? new SlowStream() : new MemoryStream(bytes) };
            response.ContentLength = bytes.Length + (Truncate ? 1 : 0); return Task.FromResult(response);
        }
        public override Task<DeleteObjectResponse> DeleteObjectAsync(string bucketName, string key, CancellationToken ct = default) { Objects.Remove(key); return Task.FromResult(new DeleteObjectResponse()); }
    }
    private sealed class SlowStream : MemoryStream
    {
        public override async ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default) { await Task.Delay(Timeout.Infinite, cancellationToken); return 0; }
    }
}
