using SangRental.Application.CatalogFleet;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Api;

public static class PublicPricingEndpoints
{
    public static void MapPublicPricingEndpoints(this WebApplication app)
    {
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
                var result = await service.GetQuoteAsync(code, start, end, voucher ?? [], paymentMethod, ct);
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
