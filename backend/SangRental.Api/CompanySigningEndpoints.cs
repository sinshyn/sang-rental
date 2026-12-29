using System.Data;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Media;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class CompanySigningEndpoints
{
    public static void MapCompanySigningEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/admin/handover-signing-assets").RequireAuthorization(AdminIdentityServices.ManageOrders);
        group.MapGet("/current", async (SangRentalDbContext db, HttpContext context, IConfiguration config, IOptions<MediaOptions> options, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            if (!config.GetValue<bool>("CompanySigning:Enabled") || !options.Value.Enabled) return Results.StatusCode(503);
            var asset = await db.Set<CompanySigningAsset>().AsNoTracking().OrderByDescending(x => x.CreatedAtUtc).ThenByDescending(x => x.Id).Select(x => new { x.Id, x.CreatedAtUtc, combined = x.SignatureStorageKey == x.SealStorageKey }).FirstOrDefaultAsync(ct);
            return Results.Ok(new { configured = asset is not null, asset });
        });
        group.MapGet("/{assetId:guid}/{kind}", async (Guid assetId, string kind, HttpContext context,
            IConfiguration config, SangRentalDbContext db, IMediaStorage storage, ICatalogFleetActorSource actors,
            TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            context.Response.Headers.XContentTypeOptions = "nosniff";
            if (!config.GetValue<bool>("CompanySigning:Enabled")) return Results.StatusCode(503);
            if (kind is not ("signature" or "seal")) return Results.NotFound();
            var actor = actors.GetRequiredActor();
            var asset = await db.Set<CompanySigningAsset>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == assetId, ct);
            if (asset is null) return Results.NotFound();
            var key = kind == "signature" ? asset.SignatureStorageKey : asset.SealStorageKey;
            var expectedHash = kind == "signature" ? asset.SignatureHash : asset.SealHash;
            var contentType = Path.GetExtension(key).ToLowerInvariant() switch
            {
                ".jpg" or ".jpeg" => "image/jpeg",
                ".png" => "image/png",
                ".webp" => "image/webp",
                _ => null
            };
            if (contentType is null) return Results.Problem(statusCode: 500);
            var bytes = await storage.ReadPrivateOriginalAsync(key, ct);
            if (!CryptographicOperations.FixedTimeEquals(SHA256.HashData(bytes), expectedHash)) return Results.Problem(statusCode: 500);
            db.Add(new CatalogFleetAuditEvent { EntityType = "CompanySigningAsset", EntityId = asset.Id, ActionCode = "SigningAssetViewed",
                ActorReference = actor.Reference, OccurredAtUtc = clock.GetUtcNow().UtcDateTime, CorrelationId = Guid.NewGuid(), Reason = kind });
            await db.SaveChangesAsync(ct);
            return Results.File(bytes, contentType);
        });
        group.MapPost("/", async (HttpContext context, IMediaStorage storage, IImageProcessingService images,
            IOptions<MediaOptions> options, SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock, IConfiguration config, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!config.GetValue<bool>("CompanySigning:Enabled") || !options.Value.Enabled) return Results.StatusCode(503);
            var limit = options.Value.MaxUploadBytes + 65536;
            if (!context.Request.HasFormContentType || context.Request.ContentLength > limit) return Results.BadRequest();
            var max = context.Features.Get<IHttpMaxRequestBodySizeFeature>();
            if (max is { IsReadOnly: false }) max.MaxRequestBodySize = limit;
            context.Features.Set<IFormFeature>(new FormFeature(context.Request, new FormOptions { MultipartBodyLengthLimit = limit, ValueCountLimit = 4, ValueLengthLimit = 4096 }));
            var form = await context.Request.ReadFormAsync(ct);
            if (form.Files.Count != 1 || form.Count != 0) return Results.BadRequest();
            var image = form.Files.GetFile("image");
            if (image is null || image.Length <= 0 || image.Length > options.Value.MaxUploadBytes) return Results.BadRequest();
            await using var stream = image.OpenReadStream();
            var prepared = await images.PrepareAsync(stream, image.FileName, MediaPurpose.HandoverEvidence, ct);
            if (prepared.MediaType != "image/png" || prepared.Extension != ".png")
                return Results.BadRequest(new { code = "signing.image_png_required" });
            var stored = await storage.SaveNewAsync(prepared, ct);
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Handover:CompanySigningAsset", ct);
            var now = clock.GetUtcNow().UtcDateTime;
            var actor = actors.GetRequiredActor();
            var asset = new CompanySigningAsset { SignatureStorageKey = stored.StorageKey, SignatureHash = stored.ContentHash, SealStorageKey = stored.StorageKey, SealHash = stored.ContentHash, CreatedAtUtc = now, CreatedByReference = actor.Reference };
            db.Add(asset);
            db.Add(new CatalogFleetAuditEvent { EntityType = "CompanySigningAsset", EntityId = asset.Id, ActionCode = "SigningAssetConfigured", ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.Ok(new { asset.Id, asset.CreatedAtUtc });
        }).RequireAuthorization("AdminAccess").AddEndpointFilter<SecureMutationFilter>();
    }
}
