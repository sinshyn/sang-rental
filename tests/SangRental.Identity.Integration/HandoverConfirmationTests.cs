using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;
using SkiaSharp;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyHandoverSqlAsync(string connection, DbContextOptions<SangRentalDbContext> options,
        Guid bookingId, Guid holdId, Guid vehicleId, DateTimeOffset start, string? race)
    {
        step = "prepare handover fixture";
        var assetId = Guid.NewGuid();
        var plateId = Guid.NewGuid();
        var paymentId = Guid.NewGuid();
        var fakeStorage = new HandoverTestStorage();
        var companyBytes = TestImage();
        var companyKey = "test-company/" + assetId.ToString("N");
        fakeStorage.Seed(companyKey, companyBytes);
        var signatureBytes = HandoverTestSignature();
        string reference;
        decimal dueNow;
        await using (var db = new SangRentalDbContext(options))
        {
            reference = await db.Set<Booking>().Where(x => x.Id == bookingId).Select(x => x.PaymentReference).SingleAsync();
            dueNow = await db.Set<Booking>().Where(x => x.Id == bookingId).Select(x => x.DueNow).SingleAsync();
            (await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId)).Status = "Confirmed";
            db.Add(new VehicleRegistration { Id = plateId, PhysicalVehicleId = vehicleId, RegistrationJurisdictionCode = "VN", PlateDisplay = "TEST-" + plateId.ToString("N")[..8], NormalizedPlate = "TEST" + plateId.ToString("N")[..8], ValidFromUtc = DateTime.UtcNow.AddDays(-1), CreatedAtUtc = DateTime.UtcNow, CreatedByReference = "handover-test" });
            db.Add(new CompanySigningAsset { Id = assetId, SignatureStorageKey = companyKey, SealStorageKey = companyKey, SignatureHash = SHA256.HashData(companyBytes), SealHash = SHA256.HashData(companyBytes), CreatedAtUtc = DateTime.UtcNow.AddDays(1), CreatedByReference = "handover-test" });
            db.Add(new CatalogFleetAuditEvent { Id = paymentId, EntityType = "Booking", EntityId = bookingId, ActionCode = "ManualPaymentConfirmed", ActorReference = "handover-test", OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync();
        }
        try
        {
            await using var app = CreateFactory(connection).WithWebHostBuilder(builder =>
            {
                builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?> { ["Handover:Enabled"] = "true", ["Handover:ConfirmationEnabled"] = "true", ["BookingReturns:Enabled"] = "true" }));
                builder.ConfigureServices(services =>
                {
                    services.RemoveAll<IMediaStorage>(); services.AddSingleton<IMediaStorage>(fakeStorage);
                    services.RemoveAll<TimeProvider>(); services.AddSingleton<TimeProvider>(new BookingTestClock(start.AddMinutes(1)));
                    services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "HandoverSqlAdmin"; o.DefaultChallengeScheme = "HandoverSqlAdmin"; })
                        .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("HandoverSqlAdmin", _ => { });
                });
            });
            using var admin = Client(app);
            using var second = Client(app);
            await using var staffApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "HandoverStaff"; o.DefaultChallengeScheme = "HandoverStaff"; })
                    .AddScheme<AuthenticationSchemeOptions, PageGuardHandler>("HandoverStaff", _ => { })));
            using var staff = Client(staffApp);
            staff.DefaultRequestHeaders.Add("X-Test-Role", "Staff");
            staff.DefaultRequestHeaders.Add("X-Test-Permission", AdminIdentityServices.ManageOrders);
            var path = $"/api/admin/bookings/{bookingId}/handover";
            await using (var db = new SangRentalDbContext(options))
            {
                var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId);
                hold.PickupUtc = start.AddMinutes(2).UtcDateTime;
                await db.SaveChangesAsync();
            }
            using (var notHandedOver = await SendAsync(admin, HttpMethod.Post, $"/api/admin/bookings/{bookingId}/return", null))
                Check(notHandedOver.StatusCode == HttpStatusCode.Conflict, "Return before scheduled pickup requires actual handover");
            await using (var db = new SangRentalDbContext(options))
            {
                var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId);
                hold.PickupUtc = start.UtcDateTime;
                await db.SaveChangesAsync();
            }
            var legacy = await staff.GetFromJsonAsync<System.Text.Json.JsonElement>($"/api/admin/bookings/{bookingId}/handover-readiness");
            Check(legacy.GetProperty("paymentNeedsReview").GetBoolean() && !legacy.GetProperty("canFinalize").GetBoolean(), "Legacy manual payment must be reconciled before handover");
            using (var ungranted = Client(staffApp))
            {
                ungranted.DefaultRequestHeaders.Add("X-Test-Role", "Staff");
                using var forbidden = await SendAsync(ungranted, HttpMethod.Post, $"/api/admin/bookings/{bookingId}/reconcile-manual-payment", new { verifiedAmount = dueNow });
                Check(forbidden.StatusCode == HttpStatusCode.Forbidden, "Staff without order permission cannot reconcile historical manual payment");
            }
            var reconciliations = await Task.WhenAll(SendAsync(admin, HttpMethod.Post, $"/api/admin/bookings/{bookingId}/reconcile-manual-payment", new { verifiedAmount = dueNow }), SendAsync(second, HttpMethod.Post, $"/api/admin/bookings/{bookingId}/reconcile-manual-payment", new { verifiedAmount = dueNow }));
            Check(reconciliations.Count(x => x.StatusCode == HttpStatusCode.NoContent) == 1 && reconciliations.Count(x => x.StatusCode == HttpStatusCode.Conflict) == 1, "Concurrent legacy reconciliations record the result once");
            foreach (var response in reconciliations) response.Dispose();
            var initial = await staff.GetFromJsonAsync<System.Text.Json.JsonElement>($"/api/admin/bookings/{bookingId}/handover-readiness");
            Check(!initial.GetProperty("canFinalize").GetBoolean() && initial.GetProperty("amountDue").GetDecimal() > 0, "Granted staff sees the unpaid balance and cannot hand over yet");
            using (var collect = await SendAsync(staff, HttpMethod.Post, $"/api/admin/bookings/{bookingId}/confirm-handover-balance", null))
                Check(collect.StatusCode == HttpStatusCode.NoContent, "Granted staff can record the balance");
            var readiness = await admin.GetFromJsonAsync<System.Text.Json.JsonElement>($"/api/admin/bookings/{bookingId}/handover-readiness");
            var previewHash = readiness.GetProperty("previewHash").GetString();
            Check(readiness.GetProperty("canFinalize").GetBoolean() && previewHash is not null, "Handover preview is available for the eligible fixture");
            byte[] videoBytes = [0, 0, 0, 16, 102, 116, 121, 112, 105, 115, 111, 109, 0, 0, 0, 0, 0, 0, 0, 9, 109, 111, 111, 118, 1, 0, 0, 0, 9, 109, 100, 97, 116, 2];
            var payload = new { contractCode = reference, previewHash, signatureBase64 = Convert.ToBase64String(signatureBytes), vehicleEvidence = new[] { new { kind = "image", dataBase64 = Convert.ToBase64String(TestImage()) }, new { kind = "video", dataBase64 = Convert.ToBase64String(videoBytes) } }, documentsVerified = true, vehicleDelivered = true, customerAccepted = true };
            fakeStorage.FailWrites = true;
            using (var failed = await SendAsync(admin, HttpMethod.Post, path, payload)) Check(failed.StatusCode == HttpStatusCode.InternalServerError, "Storage failure does not confirm handover");
            fakeStorage.FailWrites = false;
            await using (var verify = new SangRentalDbContext(options))
                Check(!await verify.Set<HandoverRecord>().AnyAsync(x => x.BookingId == bookingId) && !await verify.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityId == bookingId && x.ActionCode == "VehicleHandedOver"), "Storage failure leaves no handover or audit");
            if (race is not null)
            {
                step = "handover versus " + race;
                var competing = await Task.WhenAll(SendAsync(admin, HttpMethod.Post, path, payload),
                    SendAsync(second, HttpMethod.Post, $"/api/admin/bookings/{bookingId}/{race}", race == "cancel" ? new { vehicleNotHandedOver = true } : null));
                var handoverStatus = competing[0].StatusCode;
                var otherStatus = competing[1].StatusCode;
                foreach (var response in competing) response.Dispose();
                await using var verify = new SangRentalDbContext(options);
                var handed = await verify.Set<HandoverRecord>().CountAsync(x => x.BookingId == bookingId);
                var cancelled = await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityId == bookingId && x.ActionCode == "BookingCancelled");
                var returned = await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityId == bookingId && x.ActionCode == "VehicleReturned");
                if (race == "cancel")
                    Check((handoverStatus == HttpStatusCode.NoContent && otherStatus == HttpStatusCode.Conflict && handed == 1 && cancelled == 0) || (handoverStatus == HttpStatusCode.Conflict && otherStatus == HttpStatusCode.NoContent && handed == 0 && cancelled == 1), "Handover and cancellation cannot both succeed");
                else
                    Check(otherStatus == HttpStatusCode.NoContent && returned == 1 && ((handoverStatus == HttpStatusCode.NoContent && handed == 1) || (handoverStatus == HttpStatusCode.Conflict && handed == 0)), "Return and handover serialize without handover after return");
                Console.WriteLine("PASS handover versus " + race + " concurrency.");
                return;
            }
            step = "concurrent duplicate handover";
            var responses = await Task.WhenAll(SendAsync(staff, HttpMethod.Post, path, payload), SendAsync(second, HttpMethod.Post, path, payload));
            Check(responses.All(x => x.StatusCode == HttpStatusCode.NoContent), "Concurrent identical handovers are idempotent");
            foreach (var response in responses) response.Dispose();
            using (var different = await SendAsync(admin, HttpMethod.Post, path, new { contractCode = reference, previewHash, signatureBase64 = Convert.ToBase64String(signatureBytes), vehiclePhotoBase64 = Convert.ToBase64String(TestImage(SKEncodedImageFormat.Jpeg)), documentsVerified = true, vehicleDelivered = true, customerAccepted = true }))
                Check(different.StatusCode == HttpStatusCode.Conflict, "Different evidence cannot replace a handover");
            await using (var verify = new SangRentalDbContext(options))
                Check(await verify.Set<HandoverRecord>().CountAsync(x => x.BookingId == bookingId) == 1 && await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityId == bookingId && x.ActionCode == "VehicleHandedOver") == 1, "One handover and audit are committed");
            using (var receipt = await admin.GetAsync(path + "/receipt"))
            {
                Check(receipt.StatusCode == HttpStatusCode.OK, "Stored receipt can be read by an admin");
                using var body = System.Text.Json.JsonDocument.Parse(await receipt.Content.ReadAsByteArrayAsync());
                Check(body.RootElement.GetProperty("preview").GetProperty("ContractCode").GetString() == reference, "Stored receipt belongs to the booking");
                var evidence = body.RootElement.GetProperty("vehicleEvidence");
                Check(evidence.GetArrayLength() == 2 && evidence[1].GetProperty("mediaType").GetString() == "video/mp4" && Convert.FromBase64String(evidence[1].GetProperty("data").GetString()!).SequenceEqual(videoBytes), "Image and video evidence are stored with original bytes");
            }
            using (var detail = await admin.GetAsync($"/api/admin/bookings/{bookingId}"))
            {
                Check(detail.StatusCode == HttpStatusCode.OK, "Admin can read handed-over booking detail");
                using var body = System.Text.Json.JsonDocument.Parse(await detail.Content.ReadAsByteArrayAsync());
                Check(body.RootElement.GetProperty("handedOver").GetBoolean(), "Booking detail identifies a saved handover for signature printing");
            }
            using (var signature = await admin.GetAsync(path + "/signature"))
                Check(signature.StatusCode == HttpStatusCode.OK && (await signature.Content.ReadAsByteArrayAsync()).SequenceEqual(signatureBytes), "Stored signature can be read without modification");
            await using (var verify = new SangRentalDbContext(options))
            {
                var recordId = await verify.Set<HandoverRecord>().Where(x => x.BookingId == bookingId).Select(x => x.Id).SingleAsync();
                Check(await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "HandoverRecord" && x.EntityId == recordId && x.ActionCode == "HandoverEvidenceViewed") == 2, "Evidence reads are audited");
            }
            using (var cancelled = await SendAsync(admin, HttpMethod.Post, $"/api/admin/bookings/{bookingId}/cancel", new { vehicleNotHandedOver = true })) Check(cancelled.StatusCode == HttpStatusCode.Conflict, "Handed-over booking cannot be cancelled");
            await using (var db = new SangRentalDbContext(options))
            {
                var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId);
                hold.PickupUtc = start.AddMinutes(2).UtcDateTime;
                await db.SaveChangesAsync();
            }
            var returnPath = $"/api/admin/bookings/{bookingId}/return";
            var returns = await Task.WhenAll(SendAsync(admin, HttpMethod.Post, returnPath, null), SendAsync(second, HttpMethod.Post, returnPath, null));
            Check(returns.All(x => x.StatusCode == HttpStatusCode.NoContent), "Concurrent early returns after actual handover are idempotent");
            foreach (var response in returns) response.Dispose();
            using (var repeated = await SendAsync(admin, HttpMethod.Post, returnPath, null)) Check(repeated.StatusCode == HttpStatusCode.NoContent, "Early return replay succeeds");
            await using (var verify = new SangRentalDbContext(options))
            {
                Check(await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityId == bookingId && x.ActionCode == "VehicleReturned") == 1, "Early return recorded once");
                Check((await verify.Set<PhysicalVehicle>().SingleAsync(x => x.Id == vehicleId)).OperationalStatus == "ReturnInspection", "Early return requires inspection");
            }
            Console.WriteLine("PASS handover storage failure, duplicate confirmation, audit, cancellation and return.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            var recordIds = await db.Set<HandoverRecord>().Where(x => x.BookingId == bookingId && x.CompanySigningAssetId == assetId).Select(x => x.Id).ToArrayAsync();
            await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "HandoverRecord" && recordIds.Contains(x.EntityId) && x.ActionCode == "HandoverEvidenceViewed").ExecuteDeleteAsync();
            await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "Booking" && x.EntityId == bookingId && (x.ActionCode == "ManualPaymentConfirmed" || x.ActionCode == "ManualPaymentDueNowConfirmed" || x.ActionCode == "HandoverBalanceConfirmed" || x.ActionCode == "VehicleHandedOver" || x.ActionCode == "VehicleReturned" || x.ActionCode == "BookingCancelled")).ExecuteDeleteAsync();
            await db.Set<HandoverRecord>().Where(x => x.BookingId == bookingId && x.CompanySigningAssetId == assetId).ExecuteDeleteAsync();
            await db.Set<CompanySigningAsset>().Where(x => x.Id == assetId && x.CreatedByReference == "handover-test").ExecuteDeleteAsync();
            await db.Set<VehicleOperationalStatusHistory>().Where(x => x.PhysicalVehicleId == vehicleId && x.Reason == "Vehicle returned").ExecuteDeleteAsync();
            await db.Set<VehicleRegistration>().Where(x => x.Id == plateId && x.PhysicalVehicleId == vehicleId && x.CreatedByReference == "handover-test").ExecuteDeleteAsync();
        }
    }

    private static byte[] HandoverTestSignature()
    {
        using var bitmap = new SKBitmap(800, 280);
        bitmap.Erase(SKColors.Transparent); bitmap.SetPixel(20, 20, SKColors.Black);
        using var image = SKImage.FromBitmap(bitmap);
        using var bytes = image.Encode(SKEncodedImageFormat.Png, 100);
        return bytes.ToArray();
    }

    private sealed class HandoverTestStorage : IMediaStorage
    {
        private readonly ConcurrentDictionary<string, byte[]> items = new();
        public bool FailWrites { get; set; }
        public void Seed(string key, byte[] bytes) => items[key] = bytes;
        public Task<StoredMedia> SaveNewAsync(PreparedMedia media, CancellationToken ct = default)
        {
            if (FailWrites) throw new IOException("Synthetic storage failure");
            var key = "test/" + Guid.NewGuid().ToString("N"); items[key] = media.Bytes;
            return Task.FromResult(new StoredMedia(key, SHA256.HashData(media.Bytes), media.MediaType, media.Width, media.Height));
        }
        public Task<byte[]> ReadPrivateOriginalAsync(string key, CancellationToken ct = default) => Task.FromResult(items.TryGetValue(key, out var bytes) ? bytes : throw new FileNotFoundException());
        public Task DeleteUncommittedAsync(StoredMedia media, CancellationToken ct = default) { items.TryRemove(media.StorageKey, out _); return Task.CompletedTask; }
        public Task<Stream> OpenCatalogReadAsync(string key, CancellationToken ct = default) => throw new NotSupportedException();
        public Task DeletePrivateCustomerDocumentAsync(string storageKey, CancellationToken ct = default) => throw new NotSupportedException();
        public string ReservePrivateCustomerDocumentKey(MediaPurpose purpose, string extension) => throw new NotSupportedException();
        public Task<StoredMedia> SaveReservedPrivateCustomerDocumentAsync(string storageKey, PreparedMedia media, CancellationToken ct = default) => throw new NotSupportedException();
    }
}
