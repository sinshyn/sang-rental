using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Media;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;
using SangRental.Infrastructure.Notifications;
using SangRental.Domain.Notifications;

namespace SangRental.Api;

public static class SystemSettingsEndpoints
{
    private static readonly Regex LogoPath = new(@"\A/media/system-logo/[0-9]{4}/[0-9]{2}/[0-9]{2}/[a-f0-9]{32}\.(webp|jpg)\z", RegexOptions.CultureInvariant);
    private static readonly Regex FaviconPath = new(@"\A/media/system-logo/[0-9]{4}/[0-9]{2}/[0-9]{2}/[a-f0-9]{32}\.(webp|jpg|ico)\z", RegexOptions.CultureInvariant);
    public sealed record UpdateSettings(string? CompanyName, string? LogoUrl, string? FacebookUrl, string? YoutubeUrl,
        string? InstagramUrl, string? Hotline, string? ZaloUrl, string? Email, string? OpeningHours, string? Address, string? DisplayAddress, string? Version, string? OfferOneTag, string? OfferOneTitle, string? OfferOneDescription, string? OfferTwoTag, string? OfferTwoTitle, string? OfferTwoDescription, bool UpdateOfferOnePercent, bool UpdateOfferTwoPercent, decimal? OfferOnePercent, decimal? OfferTwoPercent, string? TaxCode, string? FaviconUrl);
    public sealed record UpdateOfferImages(string? OfferOneImageUrl, string? OfferTwoImageUrl, string? Version);
    public sealed record UpdateBrevoKey(string? ApiKey, string? Version);
    public sealed record UpdateBrevoSettings(string? ApiKey, string? SenderEmail, string? SenderName, string? Version);
    public sealed record TestBrevoEmail(Guid RequestId, string? Recipient);

    public static void MapSystemSettingsEndpoints(this WebApplication app)
    {
        if (app.Environment.IsDevelopment())
        {
            app.MapGet("/api/admin/system-settings/brevo", async (DevelopmentBrevoSecretStore store, HttpContext context, CancellationToken ct) =>
            {
                context.Response.Headers.CacheControl = "no-store";
                var status = await store.GetStatusAsync(ct);
                var sender = await store.ReadSenderAsync(ct);
                return Results.Ok(new { configured = status.Configured, version = status.Version, senderEmail = sender.Email, senderName = sender.Name });
            }).RequireAuthorization(AdminIdentityServices.ManageSystemSettings);
            app.MapPut("/api/admin/system-settings/brevo", async (UpdateBrevoSettings request, DevelopmentBrevoSecretStore store, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
            {
                var actor = actors.GetRequiredActor();
                if (!actor.IsAdmin && !actor.CanManageSystemSettings) return Results.Forbid();
                var email = request.SenderEmail?.Trim(); var name = request.SenderName?.Trim();
                if (string.IsNullOrWhiteSpace(email) || email.Length > 254 || !new EmailAddressAttribute().IsValid(email) || string.IsNullOrWhiteSpace(name) || name.Length > 100 || name.Any(char.IsControl)
                    || (request.ApiKey is not null && (request.ApiKey.Length is < 8 or > 512 || request.ApiKey.Any(c => char.IsWhiteSpace(c) || char.IsControl(c))))) throw new ValidationException();
                db.Add(new CatalogFleetAuditEvent { EntityType = "BrevoSettings", EntityId = Guid.Empty, ActionCode = "SettingsUpdateRequested", ActorReference = actor.Reference, OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
                await db.SaveChangesAsync(ct);
                if (!await store.SetSettingsAsync(request.ApiKey, email, name, request.Version, ct)) return Results.Conflict();
                return Results.NoContent();
            }).RequireAuthorization(AdminIdentityServices.ManageSystemSettings).AddEndpointFilter<SecureMutationFilter>();
            app.MapPost("/api/admin/system-settings/brevo/test", async (TestBrevoEmail request, NotificationOutboxService outbox, SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
            {
                var actor = actors.GetRequiredActor();
                if (!actor.IsAdmin && !actor.CanManageSystemSettings) return Results.Forbid();
                var recipient = request.Recipient?.Trim();
                if (request.RequestId == Guid.Empty || string.IsNullOrWhiteSpace(recipient) || recipient.Length > 254 || !new EmailAddressAttribute().IsValid(recipient)) throw new ValidationException();
                var existing = await db.Set<NotificationOutbox>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == request.RequestId, ct);
                if (existing is null)
                {
                    outbox.Enqueue(new BrevoEmail(request.RequestId, recipient, "SangRental - email kiem tra", "Day la email kiem tra cau hinh Brevo cua SangRental."));
                    db.Add(new CatalogFleetAuditEvent { EntityType = "NotificationOutbox", EntityId = request.RequestId, ActionCode = "TestEmailRequested", ActorReference = actor.Reference, OccurredAtUtc = DateTime.UtcNow, CorrelationId = request.RequestId });
                    await db.SaveChangesAsync(ct);
                    await outbox.DispatchOneAsync(ct, request.RequestId);
                }
                else
                {
                    var audit = await db.Set<CatalogFleetAuditEvent>().AsNoTracking().SingleOrDefaultAsync(x => x.CorrelationId == request.RequestId, ct);
                    if (audit is null || audit.ActionCode != "TestEmailRequested" || audit.EntityId != request.RequestId || audit.ActorReference != actor.Reference || outbox.GetRecipientForReconciliation(existing.EncryptedPayload) != recipient) return Results.Conflict();
                }
                var status = await db.Set<NotificationOutbox>().AsNoTracking().Where(x => x.Id == request.RequestId).Select(x => x.Status).SingleAsync(CancellationToken.None);
                return Results.Ok(new { status });
            }).RequireAuthorization(AdminIdentityServices.ManageSystemSettings).AddEndpointFilter<SecureMutationFilter>().RequireRateLimiting("brevo-test");
            app.MapGet("/api/admin/system-settings/brevo-key", async (DevelopmentBrevoSecretStore store, HttpContext context, CancellationToken ct) =>
            {
                context.Response.Headers.CacheControl = "no-store";
                var status = await store.GetStatusAsync(ct);
                return Results.Ok(new { configured = status.Configured, version = status.Version });
            }).RequireAuthorization(AdminIdentityServices.ManageSystemSettings);
            app.MapPut("/api/admin/system-settings/brevo-key", async (UpdateBrevoKey request, DevelopmentBrevoSecretStore store,
                SangRentalDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
            {
                var actor = actors.GetRequiredActor();
                if (!actor.IsAdmin && !actor.CanManageSystemSettings) return Results.Forbid();
                if (request.ApiKey is null || request.ApiKey.Length is < 8 or > 512 || request.ApiKey.Any(c => char.IsWhiteSpace(c) || char.IsControl(c)))
                    throw new ValidationException();
                db.Add(new CatalogFleetAuditEvent { EntityType = "BrevoSettings", EntityId = Guid.Empty, ActionCode = "KeyUpdateRequested",
                    ActorReference = actor.Reference, OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
                await db.SaveChangesAsync(ct);
                if (!await store.SetAsync(request.ApiKey, request.Version, ct)) return Results.Conflict();
                return Results.NoContent();
            }).RequireAuthorization(AdminIdentityServices.ManageSystemSettings).AddEndpointFilter<SecureMutationFilter>();
        }
        app.MapPost("/api/admin/system-settings/logo", async (HttpContext context, IMediaStorage storage, IImageProcessingService images, IOptions<MediaOptions> options, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            if (!actors.GetRequiredActor().IsAdmin && !actors.GetRequiredActor().CanManageBrands && !actors.GetRequiredActor().CanManageSystemSettings) return Results.Forbid();
            if (!options.Value.Enabled) return Results.StatusCode(503);
            if (!context.Request.HasFormContentType || context.Request.ContentLength > options.Value.MaxUploadBytes + 65536) return Results.BadRequest();
            var limit = options.Value.MaxUploadBytes + 65536;
            var max = context.Features.Get<IHttpMaxRequestBodySizeFeature>();
            if (max is { IsReadOnly: false }) max.MaxRequestBodySize = limit;
            context.Features.Set<IFormFeature>(new FormFeature(context.Request, new FormOptions { MultipartBodyLengthLimit = limit, ValueCountLimit = 10, ValueLengthLimit = 4096 }));
            var form = await context.Request.ReadFormAsync(ct);
            if (form.Files.Count != 1 || form.Files[0].Name != "upload" || form.Files[0].Length <= 0 || form.Files[0].Length > options.Value.MaxUploadBytes) return Results.BadRequest();
            var file = form.Files[0];
            await using var stream = file.OpenReadStream();
            PreparedMedia prepared;
            if (string.Equals(Path.GetExtension(file.FileName), ".ico", StringComparison.OrdinalIgnoreCase) && form["target"] == "favicon")
            {
                var actor = actors.GetRequiredActor();
                if (!actor.IsAdmin && !actor.CanManageSystemSettings) return Results.Forbid();
                prepared = (await images.PrepareAsync(stream, file.FileName, MediaPurpose.Favicon, ct)) with { Purpose = MediaPurpose.Content };
            }
            else
            {
                var original = await images.PrepareAsync(stream, file.FileName, MediaPurpose.HandoverEvidence, ct);
                if (original.MediaType is not ("image/jpeg" or "image/png" or "image/webp")) return Results.BadRequest();
                await using var verifiedStream = new MemoryStream(original.Bytes);
                prepared = (await images.PrepareAsync(verifiedStream, file.FileName, MediaPurpose.Catalog, ct)) with { Purpose = MediaPurpose.Content };
            }
            var stored = await storage.SaveNewAsync(prepared, ct);
            return Results.Ok(new { url = "/media/system-logo/" + stored.StorageKey["content/".Length..] });
        }).RequireAuthorization(AdminIdentityServices.LogoUploadAccess).AddEndpointFilter<SecureMutationFilter>();
        app.MapGet("/media/system-logo/{year}/{month}/{day}/{file}", async (string year, string month, string day, string file, SangRentalDbContext db, IMediaStorage storage, HttpContext context, CancellationToken ct) =>
        {
            var path = $"/media/system-logo/{year}/{month}/{day}/{file}";
            if (!FaviconPath.IsMatch(path) || !(await db.Set<SystemSettings>().AsNoTracking().AnyAsync(x => x.Id == 1 && (x.LogoUrl == path || x.FaviconUrl == path || x.OfferOneImageUrl == path || x.OfferTwoImageUrl == path), ct) || await db.Set<VehicleBrand>().AsNoTracking().AnyAsync(x => x.LogoUrl == path, ct))) return Results.NotFound();
            try
            {
                var stream = await storage.OpenCatalogReadAsync("content/" + path["/media/system-logo/".Length..], ct);
                context.Response.Headers.XContentTypeOptions = "nosniff";
                context.Response.Headers.CacheControl = "public, max-age=300";
                return Results.Stream(stream, Path.GetExtension(file) switch { ".webp" => "image/webp", ".ico" => "image/x-icon", _ => "image/jpeg" });
            }
            catch (FileNotFoundException) { return Results.NotFound(); }
            catch (DirectoryNotFoundException) { return Results.NotFound(); }
        }).AllowAnonymous();
        app.MapGet("/api/site-settings", async (SangRentalDbContext db, CancellationToken ct) =>
            Results.Ok(await db.Set<SystemSettings>().AsNoTracking().Where(x => x.Id == 1)
                .Select(x => new { x.CompanyName, x.TaxCode, x.LogoUrl, x.FaviconUrl, x.FacebookUrl, x.YoutubeUrl, x.InstagramUrl, x.Hotline, x.ZaloUrl, x.Email, x.OpeningHours, x.Address, x.DisplayAddress, x.OfferOneImageUrl, x.OfferTwoImageUrl, x.OfferOneTag, x.OfferOneTitle, x.OfferOneDescription, x.OfferTwoTag, x.OfferTwoTitle, x.OfferTwoDescription, x.OfferOnePercent, x.OfferTwoPercent }).SingleOrDefaultAsync(ct)))
            .AllowAnonymous();
        app.MapGet("/api/admin/system-settings", async (SangRentalDbContext db, CancellationToken ct) =>
        {
            var settings = await db.Set<SystemSettings>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == 1, ct);
            return Results.Ok(new { settings, version = settings is null ? null : Convert.ToBase64String(settings.RowVersion) });
        }).RequireAuthorization(AdminIdentityServices.ManageSystemSettings);

        app.MapPut("/api/admin/offer-images", async (UpdateOfferImages request, SangRentalDbContext db, IMediaStorage storage, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin && !actor.CanManageSystemSettings) return Results.Forbid();
            foreach (var path in new[] { request.OfferOneImageUrl, request.OfferTwoImageUrl })
            {
                if (string.IsNullOrEmpty(path)) continue;
                if (!LogoPath.IsMatch(path)) throw new ValidationException();
                try { await using var image = await storage.OpenCatalogReadAsync("content/" + path["/media/system-logo/".Length..], ct); }
                catch (FileNotFoundException) { throw new ValidationException(); }
                catch (DirectoryNotFoundException) { throw new ValidationException(); }
            }
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var settings = await db.Set<SystemSettings>().SingleOrDefaultAsync(x => x.Id == 1, ct);
            if (settings is null) { if (request.Version is not null) return Results.Conflict(); settings = new SystemSettings(); db.Add(settings); }
            else if (request.Version != Convert.ToBase64String(settings.RowVersion)) return Results.Conflict();
            settings.OfferOneImageUrl = request.OfferOneImageUrl ?? "";
            settings.OfferTwoImageUrl = request.OfferTwoImageUrl ?? "";
            db.Add(new CatalogFleetAuditEvent { EntityType = "SystemSettings", EntityId = Guid.Empty, ActionCode = "OfferImagesUpdated", ActorReference = actor.Reference, OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageSystemSettings).AddEndpointFilter<SecureMutationFilter>();

        app.MapPut("/api/admin/system-settings", async (UpdateSettings request, SangRentalDbContext db, IMediaStorage storage, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin && !actor.CanManageSystemSettings) return Results.Forbid();
            string Clean(string? value, int max)
            {
                var result = value?.Trim() ?? "";
                if (result.Length > max || result.Any(char.IsControl)) throw new ValidationException();
                return result;
            }
            string Url(string? value)
            {
                var result = Clean(value, 2048);
                if (result.Length > 0 && (!Uri.TryCreate(result, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps || !string.IsNullOrEmpty(uri.UserInfo))) throw new ValidationException();
                return result;
            }
            var company = Clean(request.CompanyName, 200);
            var logo = Clean(request.LogoUrl, 2048);
            if (logo.Length > 0 && !LogoPath.IsMatch(logo)) logo = Url(logo);
            if (LogoPath.IsMatch(logo))
            {
                try { await using var existingLogo = await storage.OpenCatalogReadAsync("content/" + logo["/media/system-logo/".Length..], ct); }
                catch (FileNotFoundException) { throw new ValidationException(); }
                catch (DirectoryNotFoundException) { throw new ValidationException(); }
            }
            var favicon = request.FaviconUrl is null ? null : Clean(request.FaviconUrl, 2048);
            if (favicon is { Length: > 0 })
            {
                if (!FaviconPath.IsMatch(favicon)) throw new ValidationException();
                try { await using var existingFavicon = await storage.OpenCatalogReadAsync("content/" + favicon["/media/system-logo/".Length..], ct); }
                catch (FileNotFoundException) { throw new ValidationException(); }
                catch (DirectoryNotFoundException) { throw new ValidationException(); }
            }
            var facebook = Url(request.FacebookUrl); var youtube = Url(request.YoutubeUrl); var instagram = Url(request.InstagramUrl);
            var hotline = Clean(request.Hotline, 50); var zalo = Url(request.ZaloUrl); var email = Clean(request.Email, 254);
            var hours = Clean(request.OpeningHours, 500); var address = Clean(request.Address, 500);
            if (email.Length > 0 && !new EmailAddressAttribute().IsValid(email)) throw new ValidationException();
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var settings = await db.Set<SystemSettings>().SingleOrDefaultAsync(x => x.Id == 1, ct);
            if (settings is null)
            {
                if (request.Version is not null) return Results.Conflict();
                settings = new SystemSettings(); db.Add(settings);
            }
            else if (request.Version != Convert.ToBase64String(settings.RowVersion)) return Results.Conflict();
            settings.CompanyName = company; settings.LogoUrl = logo; settings.FacebookUrl = facebook; settings.YoutubeUrl = youtube;
            if (favicon is not null) settings.FaviconUrl = favicon;
            settings.InstagramUrl = instagram; settings.Hotline = hotline; settings.ZaloUrl = zalo; settings.Email = email;
            settings.OpeningHours = hours; settings.Address = address;
            if (request.TaxCode is not null) settings.TaxCode = Clean(request.TaxCode, 50);
            if (request.DisplayAddress is not null) settings.DisplayAddress = Clean(request.DisplayAddress, 500);
            if (request.OfferOneTag is not null) settings.OfferOneTag = Clean(request.OfferOneTag, 200);
            if (request.OfferOneTitle is not null) settings.OfferOneTitle = Clean(request.OfferOneTitle, 200);
            if (request.OfferOneDescription is not null) settings.OfferOneDescription = Clean(request.OfferOneDescription, 500);
            if (request.OfferTwoTag is not null) settings.OfferTwoTag = Clean(request.OfferTwoTag, 200);
            if (request.OfferTwoTitle is not null) settings.OfferTwoTitle = Clean(request.OfferTwoTitle, 200);
            if (request.OfferTwoDescription is not null) settings.OfferTwoDescription = Clean(request.OfferTwoDescription, 500);
            if (request.UpdateOfferOnePercent || request.UpdateOfferTwoPercent)
            {
                if (request.OfferOnePercent is < 0 or > 100 || request.OfferTwoPercent is < 0 or > 100
                    || (request.OfferOnePercent is decimal one && decimal.Round(one, 2) != one)
                    || (request.OfferTwoPercent is decimal two && decimal.Round(two, 2) != two)) throw new ValidationException();
                if (request.UpdateOfferOnePercent) settings.OfferOnePercent = request.OfferOnePercent;
                if (request.UpdateOfferTwoPercent) settings.OfferTwoPercent = request.OfferTwoPercent;
            }
            db.Add(new CatalogFleetAuditEvent { EntityType = "SystemSettings", EntityId = Guid.Empty, ActionCode = "Updated", ActorReference = actor.Reference, OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageSystemSettings).AddEndpointFilter<SecureMutationFilter>();
    }
}
