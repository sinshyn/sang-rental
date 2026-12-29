using System.Data;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Media;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class HandoverConfirmationEndpoints
{
    public sealed record EvidenceRequest(string Kind, string DataBase64);
    public sealed record ConfirmRequest(string ContractCode, string PreviewHash, string SignatureBase64, string? VehiclePhotoBase64,
        bool DocumentsVerified, bool VehicleDelivered, bool CustomerAccepted, EvidenceRequest[]? VehicleEvidence = null);
    public sealed record ReceiptPreview(string ContractCode, Guid BookingId, string CustomerName, string Phone, string? Email,
        string PickupLocation, string ReturnLocation, DateTime PickupUtc, DateTime ReturnUtc, string ModelName, string Plate,
        string? ColorName, decimal DailyRate, decimal ChargeableDays, decimal RentalAmount, decimal DiscountAmount,
        decimal DeliveryFee, decimal TotalAmount, decimal VerifiedAmount, string CompanyName, string CompanyAddress,
        string CompanyPhone, string CompanyEmail, Guid CompanySigningAssetId);

    public static async Task<ReceiptPreview> CreatePreviewAsync(SangRentalDbContext db, Booking booking, BookingHold hold,
        PhysicalVehicle vehicle, string plate, decimal paid, CompanySigningAsset asset, CancellationToken ct)
    {
        var modelName = await db.Set<VehicleModel>().AsNoTracking().Where(x => x.Id == hold.VehicleModelId).Select(x => x.CommercialName).SingleAsync(ct);
        var company = await db.Set<SystemSettings>().AsNoTracking().Where(x => x.Id == 1).SingleOrDefaultAsync(ct);
        return new(booking.PaymentReference, booking.Id, booking.CustomerName, booking.Phone, booking.Email,
            booking.PickupLocation, booking.ReturnLocation, hold.PickupUtc, hold.ReturnUtc, modelName, plate, vehicle.ColorName,
            booking.DailyRate, booking.ChargeableDays, booking.RentalAmount, booking.DiscountAmount, booking.DeliveryFee,
            booking.TotalAmount, paid, company?.CompanyName ?? "", company?.DisplayAddress is { Length: > 0 } address ? address : company?.Address ?? "",
            company?.Hotline ?? "", company?.Email ?? "", asset.Id);
    }

    public static string PreviewHash(ReceiptPreview preview) => Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(preview)));

    public static void MapHandoverConfirmationEndpoints(this WebApplication app)
    {
        app.MapPost("/api/admin/bookings/{bookingId:guid}/handover", async (Guid bookingId, ConfirmRequest request,
            HttpContext context, IConfiguration config, SangRentalDbContext db, ICatalogFleetActorSource actors,
            IImageProcessingService images, IMediaStorage storage, IOptions<MediaOptions> options,
            IDataProtectionProvider protection, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!config.GetValue<bool>("Handover:Enabled") || !config.GetValue<bool>("Handover:ConfirmationEnabled") || !options.Value.Enabled) return Results.StatusCode(503);
            var actor = actors.GetRequiredActor();
            if (!request.DocumentsVerified || !request.VehicleDelivered || !request.CustomerAccepted ||
                string.IsNullOrWhiteSpace(request.ContractCode) || request.ContractCode.Length > 64 || request.PreviewHash is not { Length: 64 } ||
                string.IsNullOrEmpty(request.SignatureBase64) || request.SignatureBase64.Length > 1_400_000)
                return Results.BadRequest(new { code = "handover.invalid_request" });
            var evidenceRequests = request.VehicleEvidence ?? (string.IsNullOrEmpty(request.VehiclePhotoBase64) ? [] : [new EvidenceRequest("image", request.VehiclePhotoBase64)]);
            if (evidenceRequests.Length is < 1 or > 5 || evidenceRequests.Any(x => x is null || x.Kind is not ("image" or "video") || string.IsNullOrEmpty(x.DataBase64)) || evidenceRequests.Sum(x => (long)x.DataBase64.Length) > 16_777_220)
                return Results.BadRequest(new { code = "handover.invalid_request" });
            byte[] signatureBytes;
            byte[][] evidenceBytes;
            try { signatureBytes = Convert.FromBase64String(request.SignatureBase64); evidenceBytes = evidenceRequests.Select(x => Convert.FromBase64String(x.DataBase64)).ToArray(); }
            catch (FormatException) { return Results.BadRequest(new { code = "handover.invalid_image" }); }
            if (evidenceBytes.Sum(x => (long)x.Length) > 12_582_912 || evidenceBytes.Any(x => x.Length == 0)) return Results.BadRequest(new { code = "handover.invalid_request" });
            PreparedMedia signature;
            var evidenceTypes = new List<string>();
            try
            {
                signature = await images.PrepareAsync(new MemoryStream(signatureBytes), "signature.png", MediaPurpose.CustomerSignature, ct);
                for (var i = 0; i < evidenceBytes.Length; i++)
                {
                    if (evidenceRequests[i].Kind == "video") evidenceTypes.Add(ContentVideoValidation.DetectType(evidenceBytes[i], evidenceBytes[i].LongLength));
                    else
                    {
                        var image = await images.PrepareAsync(new MemoryStream(evidenceBytes[i]), "vehicle.jpg", MediaPurpose.HandoverEvidence, ct);
                        if (image.MediaType is not ("image/jpeg" or "image/png" or "image/webp")) throw new MediaValidationException("media.invalid_image");
                        evidenceTypes.Add(image.MediaType);
                    }
                }
            }
            catch (MediaValidationException) { return Results.BadRequest(new { code = "handover.invalid_image" }); }
            var signatureHash = SHA256.HashData(signatureBytes);
            var evidenceHashes = evidenceBytes.Select(x => Convert.ToHexString(SHA256.HashData(x))).ToArray();
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            await SqlApplicationLock.AcquireAsync(db, "SangRental:BookingDocument:Retention", ct);
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Pricing:Voucher", ct);
            var booking = await db.Set<Booking>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == bookingId, ct);
            if (booking is null) return Results.NotFound();
            if (!string.Equals(booking.PaymentReference, request.ContractCode, StringComparison.Ordinal)) return Results.Conflict(new { code = "handover.contract_mismatch" });
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:SePay:Reference:{booking.PaymentReference}", ct);
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Booking:Return:{bookingId}", ct);
            var existing = await db.Set<HandoverRecord>().AsNoTracking().SingleOrDefaultAsync(x => x.BookingId == bookingId, ct);
            if (existing is not null)
            {
                try
                {
                    var saved = new HandoverReceiptProtection(protection).Unprotect(bookingId, existing.ProtectedReceiptSnapshot, existing.ReceiptSnapshotHash);
                    using var document = JsonDocument.Parse(saved);
                    var samePhoto = document.RootElement.TryGetProperty("vehicleEvidence", out var savedEvidence)
                        ? savedEvidence.ValueKind == JsonValueKind.Array && savedEvidence.GetArrayLength() == evidenceHashes.Length && savedEvidence.EnumerateArray().Select(x => x.GetProperty("hash").GetString()).SequenceEqual(evidenceHashes)
                        : evidenceHashes.Length == 1 && document.RootElement.TryGetProperty("vehiclePhotoHash", out var savedHash) && savedHash.GetString() == evidenceHashes[0];
                    var samePreview = document.RootElement.TryGetProperty("previewHash", out var savedPreview) && savedPreview.GetString() == request.PreviewHash;
                    if (samePreview && samePhoto && CryptographicOperations.FixedTimeEquals(existing.CustomerSignatureHash, signatureHash)) return Results.NoContent();
                }
                catch (Exception error) when (error is CryptographicException or JsonException) { return Results.Problem(statusCode: 500); }
                return Results.Conflict(new { code = "handover.already_recorded" });
            }
            var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == booking.HoldId, ct);
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Maintenance:Vehicle:{hold.PhysicalVehicleId}", ct);
            await db.Entry(hold).ReloadAsync(ct);
            var now = clock.GetUtcNow().UtcDateTime;
            if (hold.Status != "Confirmed" || await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "VehicleReturned", ct)) return Results.Conflict(new { code = "handover.invalid_state" });
            var vehicle = await db.Set<PhysicalVehicle>().AsNoTracking().SingleAsync(x => x.Id == hold.PhysicalVehicleId, ct);
            var plate = await db.Set<VehicleRegistration>().AsNoTracking().Where(x => x.PhysicalVehicleId == vehicle.Id && x.ValidFromUtc <= now && (x.ValidToUtc == null || x.ValidToUtc > now)).OrderByDescending(x => x.ValidFromUtc).Select(x => x.PlateDisplay).FirstOrDefaultAsync(ct);
            var maintenance = await db.Set<MaintenanceEpisode>().AnyAsync(x => x.PhysicalVehicleId == vehicle.Id && x.StatusCode != "Cancelled" && x.ScheduledStartUtc < hold.ReservedEndUtc && (x.ActualEndUtc != null ? x.ActualEndUtc > hold.ReservedStartUtc : x.ScheduledEndUtc == null || x.ScheduledEndUtc <= now || x.ScheduledEndUtc > hold.ReservedStartUtc), ct);
            if (vehicle.RecordLifecycle != "Active" || vehicle.OperationalStatus != "Ready" || vehicle.VehicleModelId != hold.VehicleModelId || string.IsNullOrEmpty(plate) || maintenance) return Results.Conflict(new { code = "handover.vehicle_unavailable" });
            var paid = await db.Set<SePayTransaction>().Where(x => x.BookingId == bookingId && x.Disposition == "Confirmed").SumAsync(x => (decimal?)x.Amount, ct) ?? 0m;
            var manuallyPaid = await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "ManualPaymentConfirmed", ct);
            var dueNowRecorded = manuallyPaid && await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "ManualPaymentDueNowConfirmed", ct);
            var balancePaid = await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "HandoverBalanceConfirmed", ct);
            var verifiedAmount = RecordedBookingPayment.Amount(booking.TotalAmount, booking.DueNow, paid, manuallyPaid, dueNowRecorded, balancePaid);
            if (!verifiedAmount.HasValue || verifiedAmount.Value < booking.TotalAmount) return Results.Conflict(new { code = "handover.payment_incomplete" });
            var asset = await db.Set<CompanySigningAsset>().AsNoTracking().OrderByDescending(x => x.CreatedAtUtc).ThenByDescending(x => x.Id).FirstOrDefaultAsync(ct);
            if (asset is null) return Results.Conflict(new { code = "handover.company_signature_missing" });
            try
            {
                var signatureAsset = await storage.ReadPrivateOriginalAsync(asset.SignatureStorageKey, ct);
                var sealAsset = asset.SealStorageKey == asset.SignatureStorageKey ? signatureAsset : await storage.ReadPrivateOriginalAsync(asset.SealStorageKey, ct);
                if (!CryptographicOperations.FixedTimeEquals(SHA256.HashData(signatureAsset), asset.SignatureHash) || !CryptographicOperations.FixedTimeEquals(SHA256.HashData(sealAsset), asset.SealHash)) return Results.Problem(statusCode: 500);
            }
            catch (Exception error) when (error is CryptographicException or FileNotFoundException or DirectoryNotFoundException or MediaValidationException) { return Results.Problem(statusCode: 500); }
            var preview = await CreatePreviewAsync(db, booking, hold, vehicle, plate, verifiedAmount.Value, asset, ct);
            if (!string.Equals(PreviewHash(preview), request.PreviewHash, StringComparison.Ordinal)) return Results.Conflict(new { code = "handover.preview_changed" });
            var stored = await storage.SaveNewAsync(signature with { Purpose = MediaPurpose.HandoverEvidence }, ct);
            try
            {
                var vehicleEvidence = evidenceBytes.Select((bytes, i) => new { hash = evidenceHashes[i], mediaType = evidenceTypes[i], data = Convert.ToBase64String(bytes) }).ToArray();
                var snapshot = new { preview, previewHash = request.PreviewHash, customerSignatureHash = Convert.ToHexString(signatureHash), vehicleEvidence, documentsVerified = true, vehicleDelivered = true, customerAccepted = true, handedOverAtUtc = now };
                var protectedReceipt = new HandoverReceiptProtection(protection).Protect(bookingId, snapshot);
                db.Add(new HandoverRecord { BookingId = bookingId, CompanySigningAssetId = asset.Id, CustomerSignatureStorageKey = stored.StorageKey, CustomerSignatureHash = signatureHash, ProtectedReceiptSnapshot = protectedReceipt.ProtectedBytes, ReceiptSnapshotHash = protectedReceipt.Hash, HandedOverAtUtc = now, CreatedByReference = actor.Reference });
                db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "VehicleHandedOver", ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid() });
                await db.SaveChangesAsync(ct);
            }
            catch
            {
                // Commit has not been attempted, so this upload cannot be referenced by a committed handover.
                try { await storage.DeleteUncommittedAsync(stored, CancellationToken.None); }
                catch (Exception cleanupError) when (cleanupError is IOException or MediaValidationException) { }
                throw;
            }
            await tx.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageOrders).AddEndpointFilter<SecureMutationFilter>().WithMetadata(new RequestSizeLimitAttribute(18_500_000)).DisableAntiforgery();
    }
}
