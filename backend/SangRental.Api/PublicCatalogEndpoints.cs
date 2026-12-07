using System.ComponentModel.DataAnnotations;
using SangRental.Application.CatalogFleet;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Api;

public static class PublicCatalogEndpoints
{
    public static void MapPublicCatalogEndpoints(this WebApplication app)
    {
        var catalog = app.MapGroup("/api/catalog").WithTags("Public Catalog").AllowAnonymous();
        catalog.MapGet("/facets", async (string? family, PublicCatalogQueryService service, HttpContext context,
            CancellationToken cancellationToken) =>
        {
            ValidateFamily(family);
            NoStore(context);
            return Results.Ok(await service.GetFacetsAsync(family, cancellationToken));
        });
        catalog.MapGet("/models", async (string? family, string? categoryCode, string? brandCode, string? q,
            int? page, int? pageSize, bool? featured, PublicCatalogQueryService service, HttpContext context,
            CancellationToken cancellationToken) =>
        {
            var request = new PublicCatalogQuery(family, categoryCode, brandCode, q, page ?? 1, pageSize ?? 12);
            CatalogFleetSetupService.Validate(request);
            NoStore(context);
            return Results.Ok(await service.GetModelsAsync(request, cancellationToken, featured == true));
        });
        catalog.MapGet("/models/{code}", async (string code, PublicCatalogQueryService service, HttpContext context,
            CancellationToken cancellationToken) =>
        {
            if (string.IsNullOrWhiteSpace(code) || code.Length > 64) throw new ValidationException("catalog.invalid_code");
            NoStore(context);
            var detail = await service.GetModelAsync(code, cancellationToken);
            return detail is null ? Results.NotFound() : Results.Ok(detail);
        });
    }

    private static void ValidateFamily(string? family)
    {
        if (family is not null && family is not ("Motorcycle" or "Car"))
            throw new ValidationException("catalog.invalid_family");
    }

    private static void NoStore(HttpContext context)
    {
        context.Response.Headers.CacheControl = "no-store";
        context.Response.Headers.Pragma = "no-cache";
    }
}

