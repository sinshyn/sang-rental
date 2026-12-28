using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Infrastructure.Security;

namespace SangRental.Infrastructure.Persistence;

public static class BrandDeleteEndpoint
{
    public static void MapBrandDeleteEndpoint(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapDelete("/api/admin/catalog/brands/{id:guid}", DeleteAsync)
            .RequireAuthorization(AdminIdentityServices.ManageBrands);
    }

    private static async Task<IResult> DeleteAsync(Guid id, HttpContext context, IAntiforgery antiforgery,
        CatalogFleetCommandService commands, CancellationToken ct)
    {
        context.Response.Headers.CacheControl = "no-store";
        if (!context.Request.IsHttps) return Problem(400, "auth.https_required");
        try { await antiforgery.ValidateRequestAsync(context); }
        catch (AntiforgeryValidationException) { return Problem(400, "auth.csrf_invalid"); }
        var value = context.Request.Headers.IfMatch.ToString();
        if (string.IsNullOrWhiteSpace(value)) return Problem(428, "concurrency.if_match_required");
        if (value.Length < 3 || value[0] != '"' || value[^1] != '"') return Problem(400, "request.invalid");
        byte[] version;
        try { version = Convert.FromBase64String(value[1..^1]); }
        catch (FormatException) { return Problem(400, "request.invalid"); }
        if (version.Length != 8 || id == Guid.Empty) return Problem(400, "request.invalid");
        try
        {
            await commands.ManageBrandAsync(id, "delete", null, version, ct);
            return Results.NoContent();
        }
        catch (CatalogFleetRuleException e) { return Problem(e.Code == "catalog.brand_not_found" ? 404 : 409, e.Code); }
        catch (DbUpdateConcurrencyException) { return Problem(412, "concurrency.resource_changed"); }
        catch (UnauthorizedAccessException) { return Problem(403, "auth.forbidden"); }
        catch (DbUpdateException e) when (e.InnerException is SqlException { Number: 547 }) { return Problem(409, "resource.constraint_violation"); }
        catch (SqlException e) when (e.Number == 1205) { return Problem(409, "concurrency.retry_request"); }
        catch (SqlException) { return Problem(503, "database.unavailable_or_schema_pending"); }
    }

    private static IResult Problem(int status, string code) => Results.Problem(statusCode: status,
        title: code, extensions: new Dictionary<string, object?> { ["code"] = code });
}
