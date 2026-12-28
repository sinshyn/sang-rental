using System.Text.Json;
using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.AspNetCore.Mvc;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Media;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class VehicleIntakeEndpoints
{
    public static void MapVehicleIntakeEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/admin/fleet/intake").RequireAuthorization(AdminIdentityServices.ManageFleetPage);
        group.MapPost("/vehicles/check-duplicate", async (DuplicateVehicleIdentifier request, HttpContext context, SangRentalDbContext db, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            if (request.Kind == "plate")
            {
                var normalized = VehicleIntakeValidation.NormalizePlate(request.Value);
                return Results.Ok(new { duplicate = await db.Set<VehicleRegistration>().AsNoTracking().AnyAsync(r => r.ValidToUtc == null && r.RegistrationJurisdictionCode == "VN" && r.NormalizedPlate == normalized, ct) });
            }
            if (request.Kind == "vin")
            {
                var vin = request.Value?.Trim();
                if (string.IsNullOrEmpty(vin) || vin.Length > 100) throw new ValidationException("vehicle.invalid_vin");
                var normalized = vin.ToUpperInvariant();
                return Results.Ok(new { duplicate = await db.Set<PhysicalVehicle>().AsNoTracking().AnyAsync(v => v.NormalizedVinOrChassisNumber == normalized, ct) });
            }
            throw new ValidationException("vehicle.invalid_identifier_kind");
        }).AddEndpointFilter<SecureMutationFilter>();
        group.MapPost("/vehicles", async (HttpContext context, IImageProcessingService processor, IMediaStorage storage,
            CatalogFleetCommandService service, IOptions<MediaOptions> settings, CancellationToken ct) =>
        {
            if (!context.Request.HasFormContentType || !settings.Value.Enabled) return Results.BadRequest();
            var form = await context.Request.ReadFormAsync(ct);
            VehicleIntakeRequest? request;
            try { request = JsonSerializer.Deserialize<VehicleIntakeRequest>(form["data"].ToString(), JsonSerializerOptions.Web); }
            catch (JsonException) { return Results.BadRequest(); }
            if (request is null || form.Files.Count > 11 || form.Files.Count(x => x.Name == "document") > 1
                || form.Files.Any(x => x.Name is not ("photo" or "document")) || form.Files.Count(x => x.Name == "photo") > 10)
                return Results.BadRequest();
            var preparedFiles = new List<(PreparedMedia Media, bool IsPhoto)>();
            var photoIndex = 0;
            foreach (var file in form.Files)
            {
                var isPhoto = file.Name == "photo";
                if (isPhoto) photoIndex++;
                var field = isPhoto ? "photo" : "document";
                IResult InvalidFile(string code) => Results.Problem(statusCode: 400, title: code,
                    extensions: new Dictionary<string, object?> { ["code"] = code, ["field"] = field, ["index"] = isPhoto ? photoIndex : null });
                if (file.Length <= 0) return InvalidFile("media.invalid_image");
                if (file.Length > Math.Min(settings.Value.MaxUploadBytes, 10 * 1024 * 1024)) return InvalidFile("media.too_large");
                try
                {
                    await using var stream = file.OpenReadStream();
                    // Both kinds remain private; preserve original bytes and detect their actual image format.
                    var prepared = await processor.PrepareAsync(stream, file.FileName, MediaPurpose.VehicleMedia, ct);
                    preparedFiles.Add((prepared, isPhoto));
                }
                catch (MediaValidationException error) { return InvalidFile(error.Code); }
            }
            var savedFiles = new List<StoredMedia>();
            var media = new List<VehicleIntakeMedia>();
            try
            {
                foreach (var (prepared, isPhoto) in preparedFiles)
                {
                    var saved = await storage.SaveNewAsync(prepared, ct);
                    savedFiles.Add(saved);
                    media.Add(new VehicleIntakeMedia(isPhoto ? "VehiclePhoto" : "RegistrationDocument", saved.StorageKey,
                        saved.MediaType, isPhoto && !media.Any(x => x.Kind == "VehiclePhoto")));
                }
            }
            catch
            {
                foreach (var saved in savedFiles) await storage.DeleteUncommittedAsync(saved, CancellationToken.None);
                throw;
            }
            try
            {
                var id = await service.CreateVehicleIntakeAsync(request, media, ct);
                return Results.Created($"/api/admin/fleet/vehicles/{id}", new { id });
            }
            catch (Exception exception) when (exception is ValidationException or CatalogFleetRuleException)
            {
                foreach (var saved in savedFiles) await storage.DeleteUncommittedAsync(saved, CancellationToken.None);
                throw;
            }
        }).WithMetadata(new RequestSizeLimitAttribute(117440512)).AddEndpointFilter<SecureMutationFilter>();

        group.MapPost("/vehicles/{id:guid}/media/{action}", async (Guid id, string action, HttpContext context, IImageProcessingService processor,
            IMediaStorage storage, IOptions<MediaOptions> settings, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            var version = ReadVersion(context);
            if (action is not ("primary" or "photo" or "document") || !context.Request.HasFormContentType || !settings.Value.Enabled) return Results.BadRequest();
            var form = await context.Request.ReadFormAsync(ct);
            if (!Guid.TryParse(form["requestId"], out var requestId) || requestId == Guid.Empty || form.Files.Count != 1 || form.Files[0].Name != "file") return Results.BadRequest();
            var file = form.Files[0];
            if (file.Length <= 0 || file.Length > Math.Min(settings.Value.MaxUploadBytes, 10 * 1024 * 1024)) return Results.BadRequest();
            await using var stream = file.OpenReadStream();
            var prepared = await processor.PrepareAsync(stream, file.FileName, MediaPurpose.VehicleMedia, ct);
            var saved = await storage.SaveNewAsync(prepared, ct);
            try
            {
                var media = new VehicleIntakeMedia(action == "document" ? "RegistrationDocument" : "VehiclePhoto", saved.StorageKey, saved.MediaType, action == "primary");
                await service.AddVehicleMediaAsync(id, requestId, action, media, version, ct);
                return Results.Created($"/api/admin/fleet/intake/vehicles/{id}/media/{requestId}", new { id = requestId });
            }
            catch (Exception exception) when (exception is ValidationException or CatalogFleetRuleException or DbUpdateConcurrencyException)
            {
                await storage.DeleteUncommittedAsync(saved, CancellationToken.None);
                throw;
            }
        }).WithMetadata(new RequestSizeLimitAttribute(11534336)).AddEndpointFilter<SecureMutationFilter>();
        group.MapDelete("/vehicles/{id:guid}/media/{mediaId:guid}", async (Guid id, Guid mediaId, HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.RetireVehiclePhotoAsync(id, mediaId, ReadVersion(context), ct);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        group.MapGet("/vehicles/{id:guid}/media", async (Guid id, HttpContext context, SangRentalDbContext db, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            return Results.Ok(await db.Set<PhysicalVehicleMedia>().AsNoTracking().Where(x => x.PhysicalVehicleId == id && x.RetiredAtUtc == null)
                .OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id).Select(x => new { x.Id, x.Kind, x.IsPrimary }).ToListAsync(ct));
        });
        group.MapGet("/vehicles/{id:guid}/media/{mediaId:guid}", async (Guid id, Guid mediaId, HttpContext context,
            SangRentalDbContext db, IMediaStorage storage, ICatalogFleetActorSource actors, TimeProvider clock, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin && !actor.CanManageVehicleRecords) return Results.Forbid();
            var media = await db.Set<PhysicalVehicleMedia>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == mediaId && x.PhysicalVehicleId == id, ct);
            if (media is null) return Results.NotFound();
            var bytes = await storage.ReadPrivateOriginalAsync(media.StorageKey, ct);
            db.Add(new CatalogFleetAuditEvent { EntityType = "PhysicalVehicle", EntityId = id, ActionCode = "PrivateMediaViewed",
                ActorReference = actor.Reference, OccurredAtUtc = clock.GetUtcNow().UtcDateTime, CorrelationId = Guid.NewGuid(), Reason = media.Kind });
            await db.SaveChangesAsync(ct);
            context.Response.Headers.CacheControl = "private, no-store";
            context.Response.Headers.XContentTypeOptions = "nosniff";
            return Results.File(bytes, media.MediaType);
        });
    }

    private sealed record DuplicateVehicleIdentifier(string? Kind, string? Value);
    private static byte[] ReadVersion(HttpContext context)
    {
        var value = context.Request.Headers.IfMatch.ToString();
        if (string.IsNullOrWhiteSpace(value)) throw new PreconditionRequiredException();
        if (value.Length < 3 || value[0] != '"' || value[^1] != '"') throw new ValidationException("concurrency.invalid_etag");
        try
        {
            var bytes = Convert.FromBase64String(value[1..^1]);
            return bytes.Length == 8 ? bytes : throw new ValidationException("concurrency.invalid_etag");
        }
        catch (FormatException) { throw new ValidationException("concurrency.invalid_etag"); }
    }
}
