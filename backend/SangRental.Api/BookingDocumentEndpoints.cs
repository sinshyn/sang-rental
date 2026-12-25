using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Options;
using Microsoft.Net.Http.Headers;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Media;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class BookingDocumentEndpoints
{
    public static void MapBookingDocumentEndpoints(this WebApplication app)
    {
        app.MapPost("/api/bookings/{bookingId:guid}/documents", async (Guid bookingId, HttpContext context,
            IConfiguration config, BookingDocumentUploadToken tokens, IImageProcessingService processor,
            BookingDocumentUploadService upload, IOptions<MediaOptions> settings, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!config.GetValue<bool>("BookingDocuments:Enabled") || !config.GetValue<bool>("BookingDocuments:RetentionEnabled")
                || !settings.Value.Enabled) return Results.StatusCode(503);
            if (!context.Request.IsHttps) return Results.BadRequest();
            if (!tokens.IsValid(context.Request.Headers["X-Booking-Document-Token"].ToString(), bookingId)) return Results.Unauthorized();
            if (!MediaTypeHeaderValue.TryParse(context.Request.ContentType, out var contentType)
                || !string.Equals(contentType.MediaType.Value, "multipart/form-data", StringComparison.OrdinalIgnoreCase)) return Results.BadRequest();
            var boundary = HeaderUtilities.RemoveQuotes(contentType.Boundary).Value;
            if (string.IsNullOrWhiteSpace(boundary) || boundary.Length > 128) return Results.BadRequest();
            var maxFileSize = Math.Min(settings.Value.MaxUploadBytes, 10 * 1024 * 1024);
            var reader = new MultipartReader(boundary, context.Request.Body) { BodyLengthLimit = maxFileSize, HeadersCountLimit = 8, HeadersLengthLimit = 8192 };
            var prepared = new List<PreparedMedia>();
            var seen = new HashSet<MediaPurpose>();
            try
            {
                MultipartSection? section;
                while ((section = await reader.ReadNextSectionAsync(ct)) is not null)
                {
                    if (!ContentDispositionHeaderValue.TryParse(section.ContentDisposition, out var disposition)
                        || !string.Equals(disposition.DispositionType.Value, "form-data", StringComparison.OrdinalIgnoreCase)) return Results.BadRequest();
                    var field = HeaderUtilities.RemoveQuotes(disposition.Name).Value;
                    var name = HeaderUtilities.RemoveQuotes(disposition.FileNameStar.HasValue ? disposition.FileNameStar : disposition.FileName).Value;
                    var purpose = field switch { "identity" => MediaPurpose.IdentityDocument, "license" => MediaPurpose.DrivingLicense, _ => (MediaPurpose?)null };
                    if (purpose is null || string.IsNullOrEmpty(name) || !seen.Add(purpose.Value) || seen.Count > 2) return Results.BadRequest();
                    prepared.Add(await processor.PrepareAsync(section.Body, name, purpose.Value, ct));
                }
            }
            catch (InvalidDataException) { return Results.StatusCode(413); }
            if (prepared.Count == 0) return Results.BadRequest();
            if (!tokens.IsValid(context.Request.Headers["X-Booking-Document-Token"].ToString(), bookingId)) return Results.Unauthorized();
            foreach (var file in prepared) await upload.StoreAsync(bookingId, file, ct);
            return Results.NoContent();
        }).AllowAnonymous().RequireRateLimiting("inquiries").WithMetadata(new RequestSizeLimitAttribute(22 * 1024 * 1024));

        var group = app.MapGroup("/api/admin/bookings/{bookingId:guid}/documents").RequireAuthorization("AdminAccess");
        group.MapPost("/", async (Guid bookingId, HttpContext context, IConfiguration config, ICatalogFleetActorSource actors,
            IImageProcessingService processor, BookingDocumentUploadService upload, IOptions<MediaOptions> settings, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            if (!config.GetValue<bool>("BookingDocuments:AdminUploadEnabled") || !config.GetValue<bool>("BookingDocuments:Enabled")
                || !config.GetValue<bool>("BookingDocuments:RetentionEnabled") || !settings.Value.Enabled) return Results.StatusCode(503);
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin) return Results.Forbid();
            if (!context.Request.IsHttps || !context.Request.HasFormContentType) return Results.BadRequest();
            var form = await context.Request.ReadFormAsync(ct);
            if (form.Files.Count != 1 || form.Count != 0) return Results.BadRequest();
            var file = form.Files[0];
            var purpose = file.Name switch { "identity" => MediaPurpose.IdentityDocument, "license" => MediaPurpose.DrivingLicense, _ => (MediaPurpose?)null };
            if (purpose is null || file.Length <= 0 || file.Length > Math.Min(settings.Value.MaxUploadBytes, 10 * 1024 * 1024)) return Results.BadRequest();
            await using var stream = file.OpenReadStream();
            var prepared = await processor.PrepareAsync(stream, file.FileName, purpose.Value, ct);
            await upload.StoreAsync(bookingId, prepared, ct, actor.Reference);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>().WithMetadata(new RequestSizeLimitAttribute(11 * 1024 * 1024));
        group.MapGet("/", async (Guid bookingId, HttpContext context, IConfiguration config,
            SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            if (!config.GetValue<bool>("BookingDocuments:Enabled")) return Results.StatusCode(503);
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin) return Results.Forbid();
            var now = clock.GetUtcNow().UtcDateTime;
            var expiredBefore = now.AddDays(-BookingDocumentRetention.RetentionDays);
            var documents = await (from document in db.Set<BookingDocument>().AsNoTracking()
                join booking in db.Set<Booking>().AsNoTracking() on document.BookingId equals booking.Id
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                where booking.Id == bookingId && document.IsStored && document.DeletedAtUtc == null
                    && (document.DeleteAfterUtc == null || document.DeleteAfterUtc > now)
                    && !(hold.Status == "Held" && hold.ExpiresAtUtc <= expiredBefore)
                orderby document.Kind
                select new { document.Id, document.Kind }).ToListAsync(ct);
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "PrivateDocumentListViewed",
                ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync(ct);
            return Results.Ok(documents);
        });
        group.MapGet("/{documentId:guid}", async (Guid bookingId, Guid documentId, HttpContext context,
            IConfiguration config, SangRentalDbContext db, IMediaStorage storage, ICatalogFleetActorSource actors,
            TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            context.Response.Headers.XContentTypeOptions = "nosniff";
            if (!config.GetValue<bool>("BookingDocuments:Enabled")) return Results.StatusCode(503);
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin) return Results.Forbid();
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            await SqlApplicationLock.AcquireAsync(db, "SangRental:BookingDocument:Retention", ct);
            var now = clock.GetUtcNow().UtcDateTime;
            var expiredBefore = now.AddDays(-BookingDocumentRetention.RetentionDays);
            var document = await (from item in db.Set<BookingDocument>().AsNoTracking()
                join booking in db.Set<Booking>().AsNoTracking() on item.BookingId equals booking.Id
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                where item.BookingId == bookingId && item.Id == documentId && item.IsStored && item.DeletedAtUtc == null
                    && (item.DeleteAfterUtc == null || item.DeleteAfterUtc > now)
                    && !(hold.Status == "Held" && hold.ExpiresAtUtc <= expiredBefore)
                select item).SingleOrDefaultAsync(ct);
            if (document is null) return Results.NotFound();
            var bytes = await storage.ReadPrivateOriginalAsync(document.StorageKey, ct);
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "PrivateDocumentViewed",
                ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid(), Reason = document.Kind });
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.File(bytes, document.MediaType);
        });
    }
}
