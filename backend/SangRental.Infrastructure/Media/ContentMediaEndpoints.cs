using AngleSharp.Html.Parser;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Infrastructure.Media;

public static class ContentMediaEndpoints
{
    private static readonly SemaphoreSlim UploadGate = new(2, 2);
    // R2 currently buffers the full object to support seeking. Bound concurrent reads.
    private static readonly SemaphoreSlim DownloadGate = new(2, 2);

    public static void MapContentMediaEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapPost("/api/admin/content-media/{kind}/{ownerId:guid}", UploadAsync).RequireAuthorization();
        endpoints.MapGet("/media/content/{id:guid}", GetAsync).AllowAnonymous();
    }

    private static async Task<IResult> UploadAsync(string kind, Guid ownerId, HttpContext context, SangRentalDbContext db,
        IMediaStorage storage, IImageProcessingService images, IOptions<MediaOptions> options, ICatalogFleetActorSource actors)
    {
        context.Response.Headers.CacheControl = "no-store";
        if (!context.Request.IsHttps) return Results.BadRequest();
        var actor = actors.GetRequiredActor();
        if (!actor.IsAdmin && !(kind == "article" && (context.User.IsInRole("Staff") || context.User.IsInRole("Manager")) && context.User.HasClaim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageArticles))) return Results.Forbid();
        if (!options.Value.Enabled) return Results.StatusCode(503);
        if (kind != "model" && kind != "category" && kind != "article") return Results.NotFound();
        if (ownerId == Guid.Empty) return Results.BadRequest();
        if (kind == "article")
        {
            if (!await db.Set<Article>().AnyAsync(x => x.Id == ownerId) &&
                await db.Set<ArticleMedia>().AnyAsync(x => x.DraftId == ownerId && x.CreatedByReference != actor.Reference)) return Results.Conflict();
        }
        else
        {
            var exists = kind == "model" ? await db.Set<VehicleModel>().AnyAsync(x => x.Id == ownerId) : await db.Set<VehicleCategory>().AnyAsync(x => x.Id == ownerId);
            if (!exists) return Results.NotFound();
        }
        var limit = ContentVideoValidation.MaxBytes + 65536;
        if (context.Request.ContentLength > limit) return Results.StatusCode(413);
        var max = context.Features.Get<IHttpMaxRequestBodySizeFeature>();
        if (max is { IsReadOnly: false }) max.MaxRequestBodySize = limit;
        context.Features.Set<IFormFeature>(new FormFeature(context.Request, new FormOptions { MultipartBodyLengthLimit = limit, ValueCountLimit = 10, ValueLengthLimit = 4096 }));
        try
        {
            await context.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(context);
            var form = await context.Request.ReadFormAsync(context.RequestAborted);
            if (form.Files.Count != 1 || form.Files[0].Name != "upload") return Results.BadRequest();
            var file = form.Files[0];
            if (file.Length <= 0 || file.Length > ContentVideoValidation.MaxBytes) return Results.StatusCode(413);
            await UploadGate.WaitAsync(context.RequestAborted);
            try
            {
                var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
                PreparedMedia prepared;
                await using var input = file.OpenReadStream();
                if (extension is ".mp4" or ".webm")
                {
                    using var buffer = new MemoryStream();
                    await input.CopyToAsync(buffer, context.RequestAborted);
                    if (buffer.Length != file.Length || buffer.Length > ContentVideoValidation.MaxBytes) return Results.BadRequest();
                    var bytes = buffer.ToArray();
                    try
                    {
                        var type = ContentVideoValidation.DetectType(bytes, bytes.LongLength);
                        if ((extension == ".mp4" && type != "video/mp4") || (extension == ".webm" && type != "video/webm")) return Results.BadRequest();
                        prepared = new(bytes, extension, type, 0, 0, MediaPurpose.Content);
                    }
                    catch (MediaValidationException ex) when (ex.Code == "media.video_type_invalid")
                    {
                        await using var imageStream = new MemoryStream(bytes);
                        prepared = (await images.PrepareAsync(imageStream, file.FileName, MediaPurpose.Catalog, context.RequestAborted)) with { Purpose = MediaPurpose.Content };
                    }
                }
                else
                {
                    prepared = (await images.PrepareAsync(input, file.FileName, MediaPurpose.Catalog, context.RequestAborted)) with { Purpose = MediaPurpose.Content };
                }
                var stored = await storage.SaveNewAsync(prepared, context.RequestAborted);
                if (kind == "article")
                {
                    var articleMedia = new ArticleMedia { DraftId = ownerId, StorageKey = stored.StorageKey,
                        MediaType = stored.MediaType, Length = prepared.Bytes.LongLength, CreatedAtUtc = DateTime.UtcNow, CreatedByReference = actor.Reference };
                    db.Add(articleMedia);
                    db.Add(new CatalogFleetAuditEvent { EntityType = "Article", EntityId = ownerId,
                        ActionCode = "ContentMediaUploaded", ActorReference = actor.Reference, OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
                    await db.SaveChangesAsync(context.RequestAborted);
                    return Results.Ok(new { url = $"/media/content/{articleMedia.Id:N}" });
                }
                var item = new ContentMedia { VehicleModelId = kind == "model" ? ownerId : null,
                    VehicleCategoryId = kind == "category" ? ownerId : null, StorageKey = stored.StorageKey,
                    MediaType = stored.MediaType, Length = prepared.Bytes.LongLength, CreatedAtUtc = DateTime.UtcNow, CreatedByReference = actor.Reference };
                db.Add(item);
                db.Add(new CatalogFleetAuditEvent { EntityType = kind == "model" ? "VehicleModel" : "VehicleCategory", EntityId = ownerId,
                    ActionCode = "ContentMediaUploaded", ActorReference = actor.Reference, OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
                // A failed DB write can have an ambiguous commit: retain the object for reconciliation.
                await db.SaveChangesAsync(context.RequestAborted);
                return Results.Ok(new { url = $"/media/content/{item.Id:N}" });
            }
            finally { UploadGate.Release(); }
        }
        catch (AntiforgeryValidationException) { return Results.BadRequest(); }
        catch (MediaValidationException) { return Results.BadRequest(); }
        catch (InvalidDataException) { return Results.StatusCode(413); }
        catch (IOException) { return Results.StatusCode(503); }
    }

    private static async Task<IResult> GetAsync(Guid id, HttpContext context, SangRentalDbContext db, IMediaStorage storage, CancellationToken ct)
    {
        context.Response.Headers.CacheControl = "no-store";
        context.Response.Headers.XContentTypeOptions = "nosniff";
        var item = await db.Set<ContentMedia>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
        if (item is null)
        {
            var articleMedia = await db.Set<ArticleMedia>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (articleMedia is null) return Results.NotFound();
            var isAdmin = context.User.Identity?.IsAuthenticated == true && context.User.IsInRole("Admin");
            var article = await db.Set<Article>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == articleMedia.DraftId, ct);
            if (isAdmin && article is null)
            {
                var actor = context.RequestServices.GetRequiredService<ICatalogFleetActorSource>().GetRequiredActor();
                if (articleMedia.CreatedByReference != actor.Reference) return Results.NotFound();
            }
            else if (!isAdmin)
            {
                if (article is null || !article.IsPublished) return Results.NotFound();
                if (article.CoverMediaId != id)
                {
                    if (!article.Content.StartsWith(CatalogRichText.Prefix, StringComparison.Ordinal)) return Results.NotFound();
                    var doc = new HtmlParser().ParseDocument(article.Content[CatalogRichText.Prefix.Length..]);
                    if (!doc.QuerySelectorAll("img[src],video[src]").Any(node => node.GetAttribute("src") == $"/media/content/{id:N}")) return Results.NotFound();
                }
            }
            await DownloadGate.WaitAsync(ct);
            try
            {
                var articleStream = await storage.OpenCatalogReadAsync(articleMedia.StorageKey, ct);
                return Results.Stream(new ReleasingReadStream(articleStream, DownloadGate), articleMedia.MediaType, enableRangeProcessing: true);
            }
            catch (Exception error) when (error is FileNotFoundException or DirectoryNotFoundException or MediaValidationException) { DownloadGate.Release(); return Results.NotFound(); }
            catch (IOException) { DownloadGate.Release(); return Results.StatusCode(503); }
            catch { DownloadGate.Release(); throw; }
        }
        var admin = context.User.Identity?.IsAuthenticated == true && context.User.IsInRole("Admin");
        if (!admin && !await IsPublishedAsync(db, item, ct)) return Results.NotFound();
        await DownloadGate.WaitAsync(ct);
        try
        {
            var stream = await storage.OpenCatalogReadAsync(item.StorageKey, ct);
            return Results.Stream(new ReleasingReadStream(stream, DownloadGate), item.MediaType, enableRangeProcessing: true);
        }
        catch (Exception error) when (error is FileNotFoundException or DirectoryNotFoundException or MediaValidationException) { DownloadGate.Release(); return Results.NotFound(); }
        catch (IOException) { DownloadGate.Release(); return Results.StatusCode(503); }
        catch { DownloadGate.Release(); throw; }
    }

    private static async Task<bool> IsPublishedAsync(SangRentalDbContext db, ContentMedia item, CancellationToken ct)
    {
        string? description;
        if (item.VehicleModelId is { } modelId)
        {
            description = await (from m in db.Set<VehicleModel>().AsNoTracking()
                join c in db.Set<VehicleCategory>().AsNoTracking() on m.VehicleCategoryId equals c.Id
                join b in db.Set<VehicleBrand>().AsNoTracking() on m.VehicleBrandId equals b.Id
                join t in db.Set<VehicleModelTranslation>().AsNoTracking() on m.Id equals t.VehicleModelId
                join ctg in db.Set<VehicleCategoryTranslation>().AsNoTracking() on c.Id equals ctg.VehicleCategoryId
                where m.Id == modelId && m.Status == "Active" && c.Status == "Active" && b.LifecycleStatus == "Active"
                    && t.Locale == "vi" && t.TranslationStatus == "Reviewed" && t.SourceRevision == m.ContentRevision
                    && ctg.Locale == "vi"
                    && db.Set<VehicleModelImage>().Any(i => i.VehicleModelId == m.Id && i.IsVisible && i.RetiredAtUtc == null)
                select t.Description).SingleOrDefaultAsync(ct);
        }
        else
        {
            description = await (from c in db.Set<VehicleCategory>().AsNoTracking()
                join t in db.Set<VehicleCategoryTranslation>().AsNoTracking() on c.Id equals t.VehicleCategoryId
                where c.Id == item.VehicleCategoryId && c.Status == "Active" && t.Locale == "vi"
                select t.Description).SingleOrDefaultAsync(ct);
        }
        if (description is null || !description.StartsWith(CatalogRichText.Prefix, StringComparison.Ordinal)) return false;
        var doc = new HtmlParser().ParseDocument(description[CatalogRichText.Prefix.Length..]);
        var expected = $"/media/content/{item.Id:N}";
        return doc.QuerySelectorAll("img[src],video[src]").Any(node => node.GetAttribute("src") == expected);
    }

    private sealed class ReleasingReadStream(Stream inner, SemaphoreSlim gate) : Stream
    {
        private int released;
        private void Release() { if (Interlocked.Exchange(ref released, 1) == 0) gate.Release(); }
        public override bool CanRead => inner.CanRead;
        public override bool CanSeek => inner.CanSeek;
        public override bool CanWrite => false;
        public override long Length => inner.Length;
        public override long Position { get => inner.Position; set => inner.Position = value; }
        public override void Flush() => inner.Flush();
        public override int Read(byte[] buffer, int offset, int count) => inner.Read(buffer, offset, count);
        public override ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default) => inner.ReadAsync(buffer, cancellationToken);
        public override long Seek(long offset, SeekOrigin origin) => inner.Seek(offset, origin);
        public override void SetLength(long value) => throw new NotSupportedException();
        public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();
        protected override void Dispose(bool disposing) { if (disposing) { try { inner.Dispose(); } finally { Release(); } } base.Dispose(disposing); }
        public override async ValueTask DisposeAsync() { try { await inner.DisposeAsync(); } finally { Release(); } GC.SuppressFinalize(this); }
    }
}
