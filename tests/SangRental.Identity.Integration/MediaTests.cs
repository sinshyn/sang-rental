using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using SangRental.Application.Media;
using SangRental.Application.CatalogFleet;
using Microsoft.Extensions.Logging.Abstractions;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Media;
using SangRental.Infrastructure.Persistence;
using SkiaSharp;

internal static partial class IdentityIntegrationRunner
{
    private static byte[] TestImage(SKEncodedImageFormat format = SKEncodedImageFormat.Png)
    {
        using var bitmap = new SKBitmap(2, 3);
        bitmap.Erase(SKColors.Transparent);
        bitmap.SetPixel(0, 0, SKColors.Red);
        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(format, 100);
        return data.ToArray();
    }
    private static byte[] WithOrientation(byte[] jpeg)
    {
        byte[] exif = [0xff,0xe1,0,0x22,0x45,0x78,0x69,0x66,0,0,0x49,0x49,0x2a,0,8,0,0,0,1,0,0x12,1,3,0,1,0,0,0,6,0,0,0,0,0,0,0];
        return [..jpeg.Take(2), ..exif, ..jpeg.Skip(2)];
    }
    private static async Task VerifyMediaPrimitivesAsync()
    {
        var directory = Path.GetFullPath("artifacts/media-tests/" + Guid.NewGuid().ToString("N"));
        var settings = new MediaOptions { RootPath = directory };
        var protection = new ServiceCollection().AddDataProtection().PersistKeysToFileSystem(new DirectoryInfo(directory + "/keys"));
        if (OperatingSystem.IsWindows()) protection.ProtectKeysWithDpapi();
        using var provider = protection.Services.BuildServiceProvider();
        var receipts = new HandoverReceiptProtection(provider.GetRequiredService<IDataProtectionProvider>());
        var receiptBookingId = Guid.NewGuid();
        var receipt = receipts.Protect(receiptBookingId, new { contractCode = "TEST-ORDER-1", bookingId = receiptBookingId, signatureHash = "synthetic" });
        var receiptJson = System.Text.Encoding.UTF8.GetString(receipts.Unprotect(receiptBookingId, receipt.ProtectedBytes, receipt.Hash));
        Check(receiptJson.Contains("TEST-ORDER-1") && !System.Text.Encoding.UTF8.GetString(receipt.ProtectedBytes).Contains("TEST-ORDER-1"), "Handover receipt is protected and retains contract code");
        var wrongHash = (byte[])receipt.Hash.Clone();
        wrongHash[0] ^= 1;
        await ExpectAsync<CryptographicException>(() => Task.Run(() => receipts.Unprotect(receiptBookingId, receipt.ProtectedBytes, wrongHash)));
        var alteredReceipt = (byte[])receipt.ProtectedBytes.Clone();
        alteredReceipt[alteredReceipt.Length / 2] ^= 1;
        await ExpectAsync<CryptographicException>(() => Task.Run(() => receipts.Unprotect(receiptBookingId, alteredReceipt, receipt.Hash)));
        await ExpectAsync<CryptographicException>(() => Task.Run(() => receipts.Unprotect(Guid.NewGuid(), receipt.ProtectedBytes, receipt.Hash)));
        var processor = new ImageProcessingService(Options.Create(settings));
        var storage = new LocalMediaStorage(Options.Create(settings), new MediaEnvironment(), provider.GetRequiredService<IDataProtectionProvider>(), TimeProvider.System);
        var png = TestImage();
        byte[] customerSignature;
        byte[] emptySignature;
        using (var bitmap = new SKBitmap(800, 280))
        {
            bitmap.Erase(SKColors.Transparent);
            using (var image = SKImage.FromBitmap(bitmap))
            using (var encoded = image.Encode(SKEncodedImageFormat.Png, 100)) emptySignature = encoded.ToArray();
            bitmap.SetPixel(40, 40, SKColors.Black);
            using (var image = SKImage.FromBitmap(bitmap))
            using (var encoded = image.Encode(SKEncodedImageFormat.Png, 100)) customerSignature = encoded.ToArray();
        }
        var validatedSignature = await processor.PrepareAsync(new MemoryStream(customerSignature), "signature.png", MediaPurpose.CustomerSignature);
        Check(validatedSignature.Bytes.SequenceEqual(customerSignature), "Customer signature validation preserves original PNG bytes");
        var storedCustomerSignature = await storage.SaveNewAsync(validatedSignature with { Purpose = MediaPurpose.HandoverEvidence });
        Check((await storage.ReadPrivateOriginalAsync(storedCustomerSignature.StorageKey)).SequenceEqual(customerSignature), "Customer signature is stored privately without changing bytes");
        await storage.DeleteUncommittedAsync(storedCustomerSignature);
        await ExpectAsync<FileNotFoundException>(() => storage.ReadPrivateOriginalAsync(storedCustomerSignature.StorageKey));
        await ExpectAsync<MediaValidationException>(() => processor.PrepareAsync(new MemoryStream(emptySignature), "signature.png", MediaPurpose.CustomerSignature));
        await ExpectAsync<MediaValidationException>(() => processor.PrepareAsync(new MemoryStream(png), "signature.png", MediaPurpose.CustomerSignature));
        await ExpectAsync<MediaValidationException>(() => processor.PrepareAsync(new MemoryStream(TestImage(SKEncodedImageFormat.Jpeg)), "signature.png", MediaPurpose.CustomerSignature));
        var ico = await File.ReadAllBytesAsync(Path.GetFullPath("admin/sangrental-admin/public/default-favicon.ico"));
        var favicon = await processor.PrepareAsync(new MemoryStream(ico), "favicon.ico", MediaPurpose.Favicon);
        Check(favicon.MediaType == "image/x-icon" && favicon.Extension == ".ico" && favicon.Bytes.SequenceEqual(ico), "ICO favicon retains original bytes");
        var storedFavicon = await storage.SaveNewAsync(favicon with { Purpose = MediaPurpose.Content });
        using (var faviconStream = await storage.OpenCatalogReadAsync(storedFavicon.StorageKey))
        using (var faviconResult = new MemoryStream()) { await faviconStream.CopyToAsync(faviconResult); Check(faviconResult.ToArray().SequenceEqual(ico), "ICO favicon storage round-trips unchanged"); }
        await ExpectAsync<MediaValidationException>(() => processor.PrepareAsync(new MemoryStream(png), "invalid.ico", MediaPurpose.Favicon));
        await ExpectAsync<MediaValidationException>(() => processor.PrepareAsync(new MemoryStream(ico), "favicon.ico", MediaPurpose.Catalog));
        var signaturePng = await processor.PrepareAsync(new MemoryStream(png), "signature.png", MediaPurpose.HandoverEvidence);
        Check(signaturePng.MediaType == "image/png" && signaturePng.Extension == ".png" && signaturePng.Bytes.SequenceEqual(png), "Signature PNG bytes and format are preserved");
        var storedSignaturePng = await storage.SaveNewAsync(signaturePng);
        Check((await storage.ReadPrivateOriginalAsync(storedSignaturePng.StorageKey)).SequenceEqual(png), "Private signature PNG round-trips unchanged");
        var mismatchedSignature = await processor.PrepareAsync(new MemoryStream(TestImage(SKEncodedImageFormat.Jpeg)), "signature.png", MediaPurpose.HandoverEvidence);
        Check(mismatchedSignature.MediaType == "image/jpeg" && mismatchedSignature.Extension == ".jpg", "Private image uses detected format when its extension is wrong");
        var prepared = await processor.PrepareAsync(new MemoryStream(png), "same-name.png", MediaPurpose.Catalog);
        using (var data = SKData.CreateCopy(prepared.Bytes))
        using (var codec = SKCodec.Create(data)) Check(codec.EncodedFormat == SKEncodedImageFormat.Webp, "Output really is WebP");
        using (var decoded = SKBitmap.Decode(prepared.Bytes)) Check(decoded.GetPixel(1, 2).Alpha == 0, "WebP preserves transparency");
        Check(prepared.Width == 2 && prepared.Height == 3 && prepared.Extension == ".webp", "Output metadata matches image");
        var saved = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ => storage.SaveNewAsync(prepared)));
        Check(saved.Select(x => x.StorageKey).Distinct().Count() == 8, "Concurrent identical uploads have distinct storage keys");
        Check(saved.All(x => Path.GetFileNameWithoutExtension(x.StorageKey)[12] == '7'), "Stored file IDs are UUID v7");
        Check(saved.All(x => x.ContentHash.SequenceEqual(SHA256.HashData(prepared.Bytes))), "Hash describes output bytes without deduplication");
        using (var file = await storage.OpenCatalogReadAsync(saved[0].StorageKey))
        using (var result = new MemoryStream()) { await file.CopyToAsync(result); Check(result.ToArray().SequenceEqual(prepared.Bytes), "Stored bytes equal processed bytes"); }
        var jpeg = WithOrientation(TestImage(SKEncodedImageFormat.Jpeg));
        var vehicleImage = await processor.PrepareAsync(new MemoryStream(jpeg), "wrong.webp", MediaPurpose.VehicleMedia);
        Check(vehicleImage.Extension == ".jpg" && vehicleImage.MediaType == "image/jpeg" && vehicleImage.Bytes.SequenceEqual(jpeg), "Vehicle image uses detected format and preserves original bytes");
        var vehicleStored = await storage.SaveNewAsync(vehicleImage);
        Check((await storage.ReadPrivateOriginalAsync(vehicleStored.StorageKey)).SequenceEqual(jpeg), "Vehicle image is stored and retrieved privately");
        var rotated = await processor.PrepareAsync(new MemoryStream(jpeg), "rotated.jpeg", MediaPurpose.Catalog);
        Check(rotated.Width == 3 && rotated.Height == 2, "EXIF orientation applied to content image");
        Check(!System.Text.Encoding.ASCII.GetString(rotated.Bytes).Contains("Exif"), "Content output strips EXIF");
        foreach (var purpose in new[] { MediaPurpose.IdentityDocument, MediaPurpose.DrivingLicense, MediaPurpose.Document, MediaPurpose.HandoverEvidence })
        {
            var original = await processor.PrepareAsync(new MemoryStream(jpeg), "original.jpeg", purpose);
            Check(original.Bytes.SequenceEqual(jpeg) && original.Extension == ".jpeg" && original.MediaType == "image/jpeg", "Private format and bytes preserved: " + purpose);
            var stored = await storage.SaveNewAsync(original);
            Check((await storage.ReadPrivateOriginalAsync(stored.StorageKey)).SequenceEqual(jpeg), "Private original decrypts byte-for-byte: " + purpose);
            Check(!File.ReadAllBytes(Path.Combine(directory, stored.StorageKey)).SequenceEqual(jpeg), "Private storage is encrypted: " + purpose);
            await ExpectAsync<MediaValidationException>(() => storage.OpenCatalogReadAsync(stored.StorageKey));
            var encryptedPath = Path.Combine(directory, stored.StorageKey);
            var ciphertext = await File.ReadAllBytesAsync(encryptedPath);
            var corrupted = (byte[])ciphertext.Clone();
            corrupted[corrupted.Length / 2] ^= 1;
            try
            {
                await File.WriteAllBytesAsync(encryptedPath, corrupted);
                await ExpectAsync<CryptographicException>(() => storage.ReadPrivateOriginalAsync(stored.StorageKey));
            }
            finally { await File.WriteAllBytesAsync(encryptedPath, ciphertext); }
            Check((await storage.ReadPrivateOriginalAsync(stored.StorageKey)).SequenceEqual(jpeg), "Restored private original remains intact: " + purpose);
            if (purpose is MediaPurpose.IdentityDocument or MediaPurpose.DrivingLicense)
            {
                await storage.DeletePrivateCustomerDocumentAsync(stored.StorageKey);
                await storage.DeletePrivateCustomerDocumentAsync(stored.StorageKey);
                Check(!File.Exists(encryptedPath), "Private customer document deletion is idempotent: " + purpose);
            }
            else await ExpectAsync<MediaValidationException>(() => storage.DeletePrivateCustomerDocumentAsync(stored.StorageKey));
        }
        await ExpectAsync<MediaValidationException>(() => storage.DeletePrivateCustomerDocumentAsync(vehicleStored.StorageKey));
        await ExpectAsync<MediaValidationException>(() => storage.DeletePrivateCustomerDocumentAsync(saved[0].StorageKey));
        var avatar = await processor.PrepareAsync(new MemoryStream(jpeg), "avatar.jpeg", MediaPurpose.CustomerAvatar);
        Check(avatar.Width == 3 && avatar.Height == 2 && !System.Text.Encoding.ASCII.GetString(avatar.Bytes).Contains("Exif"), "Avatar is oriented and stripped of metadata");
        var avatarKey = storage.ReservePrivateCustomerDocumentKey(MediaPurpose.CustomerAvatar, avatar.Extension);
        await storage.SaveReservedPrivateCustomerDocumentAsync(avatarKey, avatar);
        Check((await storage.ReadPrivateOriginalAsync(avatarKey)).SequenceEqual(avatar.Bytes), "Avatar is stored privately");
        Check(!File.ReadAllBytes(Path.Combine(directory, avatarKey)).SequenceEqual(avatar.Bytes), "Avatar storage is encrypted");
        await ExpectAsync<MediaValidationException>(() => storage.OpenCatalogReadAsync(avatarKey));
        await storage.DeletePrivateCustomerDocumentAsync(avatarKey);
        await ExpectAsync<FileNotFoundException>(() => storage.ReadPrivateOriginalAsync(avatarKey));
        var reserved = storage.ReservePrivateCustomerDocumentKey(MediaPurpose.IdentityDocument, ".jpeg");
        var identity = await processor.PrepareAsync(new MemoryStream(jpeg), "identity.jpeg", MediaPurpose.IdentityDocument);
        await storage.SaveReservedPrivateCustomerDocumentAsync(reserved, identity);
        await storage.SaveReservedPrivateCustomerDocumentAsync(reserved, identity);
        Check((await storage.ReadPrivateOriginalAsync(reserved)).SequenceEqual(jpeg), "Reserved private document upload is idempotent");
        await ExpectAsync<MediaValidationException>(() => storage.SaveReservedPrivateCustomerDocumentAsync(reserved, identity with { Bytes = [1, 2, 3] }));
        await ExpectAsync<MediaValidationException>(() => storage.SaveReservedPrivateCustomerDocumentAsync(reserved, identity with { Purpose = MediaPurpose.DrivingLicense }));
        await storage.DeletePrivateCustomerDocumentAsync(reserved);
        var jpgProcessor = new ImageProcessingService(Options.Create(new MediaOptions { ContentFormat = "jpg" }));
        var jpg = await jpgProcessor.PrepareAsync(new MemoryStream(png), "alpha.png", MediaPurpose.Catalog);
        using (var codec = SKCodec.Create(SKData.CreateCopy(jpg.Bytes))) Check(codec.EncodedFormat == SKEncodedImageFormat.Jpeg, "JPEG output really is JPEG");
        using (var bitmap = SKBitmap.Decode(jpg.Bytes)) Check(bitmap.GetPixel(1, 2).Alpha == 255, "JPEG has opaque background");
        var mismatchedCatalog = await processor.PrepareAsync(new MemoryStream(png), "wrong.jpg", MediaPurpose.Catalog);
        using (var codec = SKCodec.Create(SKData.CreateCopy(mismatchedCatalog.Bytes)))
            Check(codec.EncodedFormat == SKEncodedImageFormat.Webp && mismatchedCatalog.Extension == ".webp", "Catalog image with mismatched extension is processed using detected format");
        var mismatchedContent = await processor.PrepareAsync(new MemoryStream(png), "wrong.jpg", MediaPurpose.Content);
        Check(mismatchedContent.MediaType == "image/webp" && mismatchedContent.Extension == ".webp", "Content image uses detected format when its extension is wrong");
        await ExpectAsync<MediaValidationException>(() => processor.PrepareAsync(new MemoryStream([1, 2, 3]), "bad.png", MediaPurpose.Catalog));
        await ExpectAsync<MediaValidationException>(() => new ImageProcessingService(Options.Create(new MediaOptions { MaxUploadBytes = 2 }))
            .PrepareAsync(new MemoryStream(png), "large.png", MediaPurpose.Catalog));
        await ExpectAsync<MediaValidationException>(() => new ImageProcessingService(Options.Create(new MediaOptions { MaxPixels = 1 }))
            .PrepareAsync(new MemoryStream(png), "pixels.png", MediaPurpose.Catalog));
        await ExpectAsync<MediaValidationException>(() => new ImageProcessingService(Options.Create(new MediaOptions { Enabled = false }))
            .PrepareAsync(new MemoryStream(png), "disabled.png", MediaPurpose.Catalog));
        await ExpectAsync<MediaValidationException>(() => storage.OpenCatalogReadAsync("../private/secret.jpg"));
    }

    private static async Task VerifyCatalogMediaAsync(HttpClient admin, HttpClient anonymous, HttpClient blazor,
        IServiceProvider services, DbContextOptions<SangRentalDbContext> options, Guid model, string suffix)
    {
        var path = $"/api/admin/catalog/models/{model}/images";
        var uiPath = $"/catalog/models/{model}/images";
        var imageBytes = TestImage();
        async Task<HttpResponseMessage> Upload(HttpClient client, byte[]? bytes = null, string? token = "auto", bool ui = false, Guid? requestId = null)
        {
            var multipart = new MultipartFormDataContent();
            multipart.Add(new ByteArrayContent(bytes ?? imageBytes), "file", "same-name.png");
            if (ui) multipart.Add(new StringContent("1"), "ui");
            if (token == "auto") token = (await client.GetFromJsonAsync<JsonElement>("/auth/csrf")).GetProperty("requestToken").GetString();
            using var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = multipart };
            if (ui) request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("text/html"));
            if (requestId.HasValue) request.Headers.Add("Idempotency-Key", requestId.Value.ToString());
            if (token is not null) request.Headers.Add("X-CSRF-TOKEN", token);
            return await client.SendAsync(request);
        }
        Status(await anonymous.GetAsync(path), HttpStatusCode.Unauthorized, "Anonymous cannot list model images");
        Status(await Upload(anonymous), HttpStatusCode.Unauthorized, "Anonymous cannot upload images");
        Status(await Upload(admin, token: null), HttpStatusCode.BadRequest, "Image upload requires CSRF");
        var first = await Upload(admin);
        Status(first, HttpStatusCode.Created, "Catalog image uploaded");
        var firstId = (await first.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        var second = await Upload(admin);
        Status(second, HttpStatusCode.Created, "Same image same name uploaded again");
        var secondId = (await second.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        Check(firstId != secondId, "Duplicate content gets a new SQL image row");
        var summaries = (await admin.GetFromJsonAsync<List<CatalogImageSummary>>(path))!;
        Check(summaries.Count == 2 && summaries.All(x => x.IsVisible), "New images are eligible for display but remain private while model is draft");
        var retryId = Guid.NewGuid();
        Status(await anonymous.GetAsync(path + $"/requests/{retryId}"), HttpStatusCode.Unauthorized, "Anonymous cannot inspect upload requests");
        Status(await admin.GetAsync(path + $"/requests/{retryId}"), HttpStatusCode.NotFound, "Unknown upload request is absent");
        Status(await Upload(admin, token: null, requestId: retryId), HttpStatusCode.BadRequest, "Idempotent upload requires CSRF");
        var attempts = await Task.WhenAll(Upload(admin, requestId: retryId), Upload(admin, requestId: retryId));
        foreach (var attempt in attempts)
        {
            Status(attempt, HttpStatusCode.Created, "Concurrent retries succeed");
            Check((await attempt.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid() == retryId, "Retries return the same image");
        }
        Status(await admin.GetAsync(path + $"/requests/{retryId}"), HttpStatusCode.OK, "Committed upload is discoverable after lost response");
        await using (var retryDb = new SangRentalDbContext(options))
            Check(await retryDb.Set<VehicleModelImage>().CountAsync(x => x.Id == retryId) == 1, "Concurrent retries create one image");
        var differentImage = TestImage(SKEncodedImageFormat.Jpeg);
        Status(await Upload(admin, bytes: differentImage, requestId: retryId), HttpStatusCode.BadRequest, "Invalid extension is rejected before replay");
        using (var changedBitmap = new SKBitmap(2, 3))
        {
            changedBitmap.Erase(SKColors.Blue);
            using var changed = SKImage.FromBitmap(changedBitmap);
            using var changedData = changed.Encode(SKEncodedImageFormat.Png, 100);
            Status(await Upload(admin, bytes: changedData.ToArray(), requestId: retryId), HttpStatusCode.Conflict, "Same request ID rejects different content");
        }
        var previewPath = path + $"/{firstId}/content";
        Status(await anonymous.GetAsync(previewPath), HttpStatusCode.Unauthorized, "Anonymous preview denied");
        var preview = await admin.GetAsync(previewPath);
        Status(preview, HttpStatusCode.OK, "Admin preview served");
        Check(preview.Content.Headers.ContentType?.MediaType == "image/webp" && preview.Headers.CacheControl?.NoStore == true, "Preview uses real output type and no-store");
        string publicPath;
        await using (var db = new SangRentalDbContext(options))
        {
            var row = await db.Set<VehicleModelImage>().SingleAsync(x => x.Id == firstId);
            var other = await db.Set<VehicleModelImage>().SingleAsync(x => x.Id == secondId);
            Check(row.StorageKey != other.StorageKey && row.ContentHash.SequenceEqual(other.ContentHash), "Distinct files despite equal content hash");
            Check(row.MediaType == "image/webp" && row.Width == 2 && row.Height == 3, "Image SQL metadata matches output");
            Check(await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "VehicleModelImage" && x.EntityId == firstId && x.ActionCode == "Uploaded"), "Image upload audited");
            publicPath = $"/media/catalog/{row.Id}/{Path.GetFileName(row.StorageKey)}";
        }
        var draftPublic = await anonymous.GetAsync(publicPath);
        Status(draftPublic, HttpStatusCode.NotFound, "Draft public URL denied");
        Check(draftPublic.Headers.CacheControl?.NoStore == true, "Denied media is not cached");
        var version = summaries.Single(x => x.Id == firstId).RowVersion;
        Status(await SendAsync(admin, HttpMethod.Post, path + $"/{firstId}/hide", null), (HttpStatusCode)428, "Image visibility change needs version");
        Status(await SendAsync(admin, HttpMethod.Post, path + $"/{firstId}/hide", null, version), HttpStatusCode.NoContent, "Image can be hidden");
        Status(await SendAsync(admin, HttpMethod.Post, path + $"/{firstId}/hide", null, version), HttpStatusCode.PreconditionFailed, "Stale image version denied");
        summaries = (await admin.GetFromJsonAsync<List<CatalogImageSummary>>(path))!;
        Status(await SendAsync(admin, HttpMethod.Post, path + $"/{firstId}/show", null, summaries.Single(x => x.Id == firstId).RowVersion), HttpStatusCode.NoContent, "Hidden image restored");
        Status(await anonymous.GetAsync(publicPath), HttpStatusCode.NotFound, "Image stays private while model draft");
        // Simulate approved publication setup only on the test DB; not a new publication API.
        await using (var db = new SangRentalDbContext(options))
        {
            var m = await db.Set<VehicleModel>().SingleAsync(x => x.Id == model);
            var category = await db.Set<VehicleCategory>().SingleAsync(x => x.Id == m.VehicleCategoryId);
            m.Status = "Active"; category.Status = "Active";
            var categoryTranslation = await db.Set<VehicleCategoryTranslation>().SingleAsync(x => x.VehicleCategoryId == category.Id && x.Locale == "vi");
            categoryTranslation.TranslationStatus = "Draft";
            categoryTranslation.SourceRevision = category.ContentRevision;
            var modelTranslation = await db.Set<VehicleModelTranslation>().SingleOrDefaultAsync(x => x.VehicleModelId == m.Id && x.Locale == "vi");
            if (modelTranslation is null)
            {
                modelTranslation = new VehicleModelTranslation { VehicleModelId = m.Id, Locale = "vi", DisplayName = m.CommercialName, Slug = m.Code };
                db.Add(modelTranslation);
            }
            modelTranslation.TranslationStatus = "Reviewed";
            modelTranslation.SourceRevision = m.ContentRevision;
            await db.SaveChangesAsync();
        }
        var published = await anonymous.GetAsync(publicPath);
        Status(published, HttpStatusCode.OK, "Published catalog image served anonymously");
        Check(published.Headers.CacheControl?.NoStore == true, "Public media is not cached across status changes");
        Check(published.Headers.ETag != null, "Public media has ETag");
        using (var conditional = new HttpRequestMessage(HttpMethod.Get, publicPath))
        {
            conditional.Headers.IfNoneMatch.Add(published.Headers.ETag!);
            Status(await anonymous.SendAsync(conditional), HttpStatusCode.NotModified, "ETag revalidation returns 304");
        }
        summaries = (await admin.GetFromJsonAsync<List<CatalogImageSummary>>(path))!;
        Status(await SendAsync(admin, HttpMethod.Post, path + $"/{firstId}/primary", null, summaries.Single(x => x.Id == firstId).RowVersion),
            HttpStatusCode.NoContent, "Visible image becomes primary without individual approval");
        summaries = (await admin.GetFromJsonAsync<List<CatalogImageSummary>>(path))!;
        var primaryRace = await Task.WhenAll(
            SendAsync(admin, HttpMethod.Post, path + $"/{secondId}/primary", null, summaries.Single(x => x.Id == secondId).RowVersion),
            SendAsync(admin, HttpMethod.Post, path + $"/{secondId}/primary", null, summaries.Single(x => x.Id == secondId).RowVersion));
        Check(primaryRace.Count(x => x.StatusCode == HttpStatusCode.NoContent) == 1
            && primaryRace.Count(x => x.StatusCode == HttpStatusCode.PreconditionFailed) == 1, "Concurrent primary switch succeeds once");
        summaries = (await admin.GetFromJsonAsync<List<CatalogImageSummary>>(path))!;
        Check(summaries.Count(x => x.IsPrimary) == 1 && summaries.Single(x => x.IsPrimary).Id == secondId, "Filtered primary index and old primary preserved correctly");
        var invalid = await Upload(admin, [1, 2, 3]);
        Status(invalid, HttpStatusCode.BadRequest, "Broken image rejected");
        Check((await admin.GetFromJsonAsync<List<CatalogImageSummary>>(path))!.Count == 3, "Rejected upload creates no metadata");
        var newImage = await Upload(admin);
        Status(newImage, HttpStatusCode.Created, "Image added to a published model without individual approval");
        var newImageId = (await newImage.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        await using (var db = new SangRentalDbContext(options))
        {
            var row = await db.Set<VehicleModelImage>().SingleAsync(x => x.Id == newImageId);
            Status(await anonymous.GetAsync($"/media/catalog/{row.Id}/{Path.GetFileName(row.StorageKey)}"), HttpStatusCode.OK,
                "New image of published model is public immediately");
        }
        Status(await Upload(admin, new byte[10 * 1024 * 1024 + 65537]), HttpStatusCode.RequestEntityTooLarge, "Oversized multipart rejected");
        await using (var scope = services.CreateAsyncScope())
        {
            var storage = scope.ServiceProvider.GetRequiredService<IMediaStorage>();
            var capture = new CapturingStorage(storage);
            var service = new CatalogImageService(scope.ServiceProvider.GetRequiredService<SangRentalDbContext>(),
                new MediaActor(), new InvalidMetadataProcessor(), capture, TimeProvider.System, NullLogger<CatalogImageService>.Instance);
            await ExpectAsync<DbUpdateException>(() => service.UploadAsync(model, new MemoryStream(imageBytes), "same-name.png", default));
            Check(!capture.Cleaned && capture.Saved != null, "DB write failure retains object for reconciliation");
            using var retained = await storage.OpenCatalogReadAsync(capture.Saved!.StorageKey);
            Check(retained.Length > 0, "Ambiguous object remains available");
        }
#if LEGACY_BLAZOR
        var html = await blazor.GetStringAsync(uiPath);
        Check(html.Contains("multipart/form-data") && html.Contains("name=\"file\""), "Admin image page has native multipart form");
        var formToken = Regex.Match(html, "name=\"__RequestVerificationToken\"[^>]*value=\"([^\"]+)\"");
        Check(formToken.Success, "Image page has antiforgery token");
        Status(await Upload(blazor, new byte[10 * 1024 * 1024 + 65537], WebUtility.HtmlDecode(formToken.Groups[1].Value), ui: true),
            HttpStatusCode.Redirect, "Oversized native upload returns to Admin page");
        Check(WebUtility.HtmlDecode(await blazor.GetStringAsync(uiPath)).Contains("Ảnh vượt giới hạn"), "Oversized upload validation is inline");
        Status(await Upload(blazor, token: WebUtility.HtmlDecode(formToken.Groups[1].Value), ui: true), HttpStatusCode.Redirect, "Admin native upload redirects after commit");
        Check((await blazor.GetStringAsync(uiPath)).Contains("Ảnh #"), "Admin displays persisted images");
#endif
        summaries = (await admin.GetFromJsonAsync<List<CatalogImageSummary>>(path))!;
        var current = summaries.Single(x => x.Id == firstId);
        Status(await SendAsync(admin, HttpMethod.Post, path + $"/{firstId}/retire", null, current.RowVersion), HttpStatusCode.NoContent, "Retire keeps image history");
        Status(await anonymous.GetAsync(publicPath), HttpStatusCode.NotFound, "Retired image origin no longer public");
        await using (var db = new SangRentalDbContext(options))
        {
            var row = await db.Set<VehicleModelImage>().SingleAsync(x => x.Id == firstId);
            using var stream = await services.GetRequiredService<IMediaStorage>().OpenCatalogReadAsync(row.StorageKey);
            Check(stream.Length > 0 && row.RetiredAtUtc != null, "Retirement preserves immutable file");
            var m = await db.Set<VehicleModel>().SingleAsync(x => x.Id == model);
            var category = await db.Set<VehicleCategory>().SingleAsync(x => x.Id == m.VehicleCategoryId);
            m.Status = "Paused"; category.Status = "Paused";
            await db.SaveChangesAsync();
        }
    }
    private sealed class MediaEnvironment : IHostEnvironment
    {
        public string EnvironmentName { get; set; } = "Development";
        public string ApplicationName { get; set; } = "MediaTests";
        public string ContentRootPath { get; set; } = Directory.GetCurrentDirectory();
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
    }
    private sealed class MediaActor : ICatalogFleetActorSource
    {
        public CatalogFleetActor GetRequiredActor() => new("media-rollback-test", true, false, false, false);
    }
    private sealed class InvalidMetadataProcessor : IImageProcessingService
    {
        public Task<PreparedMedia> PrepareAsync(Stream input, string name, MediaPurpose purpose, CancellationToken ct = default)
            => Task.FromResult(new PreparedMedia(TestImage(), ".webp", "image/webp", 0, 3, purpose));
    }
    private sealed class CapturingStorage(IMediaStorage storage) : IMediaStorage
    {
        public StoredMedia? Saved;
        public bool Cleaned;
        public async Task<StoredMedia> SaveNewAsync(PreparedMedia media, CancellationToken ct = default) => Saved = await storage.SaveNewAsync(media, ct);
        public Task<Stream> OpenCatalogReadAsync(string key, CancellationToken ct = default) => storage.OpenCatalogReadAsync(key, ct);
        public Task<byte[]> ReadPrivateOriginalAsync(string key, CancellationToken ct = default) => storage.ReadPrivateOriginalAsync(key, ct);
        public Task DeletePrivateCustomerDocumentAsync(string key, CancellationToken ct = default) => storage.DeletePrivateCustomerDocumentAsync(key, ct);
        public string ReservePrivateCustomerDocumentKey(MediaPurpose purpose, string extension) => storage.ReservePrivateCustomerDocumentKey(purpose, extension);
        public Task<StoredMedia> SaveReservedPrivateCustomerDocumentAsync(string key, PreparedMedia media, CancellationToken ct = default) => storage.SaveReservedPrivateCustomerDocumentAsync(key, media, ct);
        public async Task DeleteUncommittedAsync(StoredMedia media, CancellationToken ct = default) { await storage.DeleteUncommittedAsync(media, ct); Cleaned = true; }
    }
}
