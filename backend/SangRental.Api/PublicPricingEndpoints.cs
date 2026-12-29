using SangRental.Application.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using SangRental.Domain.CatalogFleet;
using Microsoft.AspNetCore.Authentication;
using SangRental.Infrastructure.Security;
using System.Security.Claims;

namespace SangRental.Api;

public static class PublicPricingEndpoints
{
    public static void MapPublicPricingEndpoints(this WebApplication app)
    {
        app.MapGet("/api/catalog/models/{code}/availability-suggestions", async (string code, DateTimeOffset start, DateTimeOffset end,
            HttpContext context, PublicCatalogQueryService catalog, SangRentalDbContext db, BookingInventoryService inventory, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (string.IsNullOrWhiteSpace(code) || code.Length > 64) return Results.BadRequest();
            if (await catalog.GetModelAsync(code, ct) is null) return Results.NotFound();
            var modelId = await db.Set<VehicleModel>().AsNoTracking().Where(m => m.Code == code).Select(m => m.Id).SingleOrDefaultAsync(ct);
            try
            {
                var suggestions = await inventory.SuggestAsync(modelId, start, end, ct);
                return Results.Ok(suggestions.Select(x => new { pickup = x.Pickup, dropoff = x.Return }));
            }
            catch (ArgumentException) { return Results.BadRequest(); }
        }).AllowAnonymous().RequireRateLimiting("availability");
        app.MapGet("/api/catalog/models/{code}/vouchers", async (string code, HttpContext context, PublicPricingQueryService service, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var result = await service.GetVoucherOptionsAsync(code, ct);
            return result is null ? Results.NotFound() : Results.Ok(result);
        }).AllowAnonymous();
        app.MapGet("/api/catalog/models/{code}/quote", async (string code, DateTimeOffset start, DateTimeOffset end,
            string[]? voucher, string? paymentMethod, HttpContext context, PublicPricingQueryService service, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            try
            {
                Guid? customerId = null;
                if (context.Request.Cookies.ContainsKey("__Host-SangRental.Customer"))
                {
                    var auth = await context.AuthenticateAsync(CustomerIdentityServices.Scheme);
                    if (!auth.Succeeded || !Guid.TryParse(auth.Principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id)) return Results.Unauthorized();
                    customerId = id;
                }
                var result = await service.GetQuoteAsync(code, start, end, voucher ?? [], paymentMethod, ct, customerId: customerId);
                return result is null ? Results.NotFound() : Results.Ok(result);
            }
            catch (CatalogFleetRuleException e)
            {
                return e.Code == "pricing.policy_unavailable" ? Results.Problem(statusCode: 503, title: "Pricing configuration unavailable")
                    : Results.BadRequest(new { code = e.Code });
            }
        }).AllowAnonymous();
    }
}
