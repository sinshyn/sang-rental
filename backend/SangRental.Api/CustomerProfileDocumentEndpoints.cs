using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Infrastructure.Media;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class CustomerProfileDocumentEndpoints
{
    public static void MapCustomerProfileDocumentEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/customer/documents").RequireAuthorization(CustomerIdentityServices.Scheme);
        group.AddEndpointFilter(async (context, next) =>
        {
            context.HttpContext.Response.Headers.CacheControl = "private, no-store";
            if (!context.HttpContext.RequestServices.GetRequiredService<IConfiguration>().GetValue<bool>("CustomerIdentity:Enabled")) return Results.StatusCode(503);
            return await next(context);
        });
        group.MapGet("/", async (HttpContext context, CustomerIdentityDbContext db, CancellationToken ct) =>
        {
            if (!Guid.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)) return Results.Unauthorized();
            var docs = await db.Set<CustomerProfileDocument>().AsNoTracking().Where(x => x.CustomerId == id && x.State == "Active").Select(x => new { x.Kind, version = x.Id.ToString("N") }).ToListAsync(ct);
            return Results.Ok(docs);
        });
        group.MapGet("/{kind}", async (string kind, HttpContext context, CustomerIdentityDbContext db, IMediaStorage storage, CustomerProfileDocumentService service, CancellationToken ct) =>
        {
            if (!Guid.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)) return Results.Unauthorized();
            if (Purpose(kind) is null) return Results.NotFound();
            return await ReadAsync(id, kind, "customer:" + id, context, db, storage, service, ct);
        });
        group.MapPost("/{kind}", async (string kind, HttpContext context, IImageProcessingService images, IOptions<MediaOptions> settings, CustomerProfileDocumentService service, CancellationToken ct) =>
        {
            if (!Guid.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)) return Results.Unauthorized();
            var purpose = Purpose(kind); var version = context.Request.Headers.IfMatch.ToString();
            if (!settings.Value.Enabled) return Results.StatusCode(503);
            if (purpose is null || (version != "none" && !Guid.TryParseExact(version, "N", out _)) || !context.Request.HasFormContentType) return Results.BadRequest();
            var form = await context.Request.ReadFormAsync(ct);
            if (form.Count != 0 || form.Files.Count != 1 || form.Files[0].Length <= 0 || form.Files[0].Length > Math.Min(settings.Value.MaxUploadBytes, 10 * 1024 * 1024)) return Results.BadRequest();
            try
            {
                await using var input = form.Files[0].OpenReadStream();
                var image = await images.PrepareAsync(input, form.Files[0].FileName, purpose.Value, ct);
                return await service.StoreAsync(id, kind, version, image, ct) ? Results.NoContent() : Results.Conflict();
            }
            catch (MediaValidationException) { return Results.BadRequest(); }
        }).RequireRateLimiting("inquiries").AddEndpointFilter<SecureMutationFilter>().WithMetadata(new RequestSizeLimitAttribute(11 * 1024 * 1024));
        group.MapDelete("/{kind}", async (string kind, HttpContext context, CustomerProfileDocumentService service, CancellationToken ct) =>
        {
            if (!Guid.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)) return Results.Unauthorized();
            var version = context.Request.Headers.IfMatch.ToString();
            if (Purpose(kind) is null || !Guid.TryParseExact(version, "N", out _)) return Results.BadRequest();
            return await service.RemoveAsync(id, kind, version, ct) ? Results.NoContent() : Results.Conflict();
        }).AddEndpointFilter<SecureMutationFilter>();

        app.MapGet("/api/admin/customers/{id:guid}/documents/{kind}", async (Guid id, string kind, HttpContext context, CustomerIdentityDbContext db, IMediaStorage storage, CustomerProfileDocumentService service, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin) return Results.Forbid();
            if (Purpose(kind) is null) return Results.NotFound();
            return await ReadAsync(id, kind, actor.Reference, context, db, storage, service, ct);
        }).RequireAuthorization(AdminIdentityServices.ManageCustomers);
    }

    private static MediaPurpose? Purpose(string kind) => kind switch { "identity" => MediaPurpose.IdentityDocument, "license" => MediaPurpose.DrivingLicense, "avatar" => MediaPurpose.CustomerAvatar, _ => null };

    private static async Task<IResult> ReadAsync(Guid id, string kind, string actor, HttpContext context, CustomerIdentityDbContext db, IMediaStorage storage, CustomerProfileDocumentService service, CancellationToken ct)
    {
        context.Response.Headers.CacheControl = "private, no-store";
        context.Response.Headers.XContentTypeOptions = "nosniff";
        var document = await db.Set<CustomerProfileDocument>().AsNoTracking().SingleOrDefaultAsync(x => x.CustomerId == id && x.Kind == kind && x.State == "Active", ct);
        if (document is null) return Results.NotFound();
        var bytes = await storage.ReadPrivateOriginalAsync(document.StorageKey, ct);
        await service.AuditAsync(id, "PrivateDocumentViewed", kind, actor, ct);
        return Results.File(bytes, document.MediaType, enableRangeProcessing: false);
    }
}
