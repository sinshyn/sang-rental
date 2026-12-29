using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using System.Globalization;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class CatalogManagementEndpoints
{
    public static void MapCatalogManagementEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/admin/catalog/management").RequireAuthorization(AdminIdentityServices.CatalogPageAccess);
        group.MapGet("/categories", async (SangRentalDbContext db, int? page, int? pageSize, string? q, string? status, string? family, string? sort, CancellationToken ct) =>
        {
            var index = Page(page);
            var size = PageSize(pageSize);
            if (q?.Length > 160 || (status is not null && status is not ("Active" or "Paused" or "Discontinued")) || (family is not null && family is not ("Motorcycle" or "Car")) || (sort is not null && sort is not ("code" or "name"))) throw new ValidationException("filter.invalid");
            var query = db.Set<VehicleCategory>().AsNoTracking().AsQueryable();
            if (!string.IsNullOrWhiteSpace(q)) { var term = q.Trim(); query = query.Where(x => x.Code.Contains(term) || db.Set<VehicleCategoryTranslation>().Any(t => t.VehicleCategoryId == x.Id && t.Locale == "vi" && t.Name.Contains(term))); }
            if (status is not null) query = query.Where(x => x.Status == status);
            if (family is not null) query = query.Where(x => x.VehicleFamilyCode == family);
            var ordered = sort switch {
                "code" => query.OrderBy(x => x.Code).ThenBy(x => x.Id),
                "name" => query.OrderBy(x => db.Set<VehicleCategoryTranslation>().Where(t => t.VehicleCategoryId == x.Id && t.Locale == "vi").Select(t => t.Name).FirstOrDefault()).ThenBy(x => x.Id),
                _ => query.OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id)
            };
            var categories = await ordered
                .Skip((index - 1) * size).Take(size + 1).ToListAsync(ct);
            var ids = categories.Select(x => x.Id).ToList();
            var names = await db.Set<VehicleCategoryTranslation>().AsNoTracking().Where(x => ids.Contains(x.VehicleCategoryId) && x.Locale == "vi")
                .ToDictionaryAsync(x => x.VehicleCategoryId, x => x.Name, ct);
            return Results.Ok(new { page = index, hasNext = categories.Count > size, items = categories.Take(size).Select(x => new { x.Id, x.Code, name = names.GetValueOrDefault(x.Id, ""), family = x.VehicleFamilyCode, x.Status, rowVersion = Convert.ToBase64String(x.RowVersion) }) });
        });
        group.MapGet("/brands", async (SangRentalDbContext db, int? page, int? pageSize, string? q, string? status, string? sort, CancellationToken ct) =>
        {
            var index = Page(page);
            var size = PageSize(pageSize);
            if (q?.Length > 160 || (status is not null && status is not ("Active" or "Retired")) || (sort is not null && sort is not ("code" or "name"))) throw new ValidationException("filter.invalid");
            var query = db.Set<VehicleBrand>().AsNoTracking().AsQueryable();
            if (!string.IsNullOrWhiteSpace(q)) { var term = q.Trim(); query = query.Where(x => x.Code.Contains(term) || x.DisplayName.Contains(term)); }
            if (status is not null) query = query.Where(x => x.LifecycleStatus == status);
            var ordered = sort switch {
                "code" => query.OrderBy(x => x.Code).ThenBy(x => x.Id),
                "name" => query.OrderBy(x => x.DisplayName).ThenBy(x => x.Id),
                _ => query.OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id)
            };
            var brands = await ordered
                .Skip((index - 1) * size).Take(size + 1).ToListAsync(ct);
            return Results.Ok(new { page = index, hasNext = brands.Count > size, items = brands.Take(size).Select(x => new { x.Id, x.Code, name = x.DisplayName, x.LogoUrl, status = x.LifecycleStatus, rowVersion = Convert.ToBase64String(x.RowVersion) }) });
        });
        group.MapPut("/categories/{id:guid}", async (Guid id, CategoryEdit request, HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        { await service.ManageCategoryAsync(id, "edit", request.Name, request.Family, Version(context), ct); return Results.NoContent(); }).AddEndpointFilter<SecureMutationFilter>();
        group.MapDelete("/categories/{id:guid}", async (Guid id, HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        { await service.ManageCategoryAsync(id, "delete", null, null, Version(context), ct); return Results.NoContent(); }).AddEndpointFilter<SecureMutationFilter>();
        group.MapPut("/brands/{id:guid}", async (Guid id, BrandEdit request, HttpContext context, CatalogFleetCommandService service, IMediaStorage storage, CancellationToken ct) =>
        { await BrandLogoValidation.ValidateAsync(request.LogoUrl, storage, ct); await service.ManageBrandAsync(id, "edit", request.Name, Version(context), ct, request.LogoUrl); return Results.NoContent(); }).AddEndpointFilter<SecureMutationFilter>();
        group.MapPut("/brands/{id:guid}/status", async (Guid id, BrandStatusChange request, HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        { await service.ChangeBrandStatusAsync(id, request.Status, Version(context), ct); return Results.NoContent(); }).AddEndpointFilter<SecureMutationFilter>();
        group.MapGet("/models", async (SangRentalDbContext db, TimeProvider clock, CancellationToken ct) =>
        {
            var now = clock.GetUtcNow().UtcDateTime;
            var models = await db.Set<VehicleModel>().AsNoTracking().OrderBy(x => x.DisplayOrder).ThenBy(x => x.Id)
                .Select(x => new { x.Id, x.Code,
                    name = db.Set<VehicleModelTranslation>().Where(t => t.VehicleModelId == x.Id && t.Locale == "vi")
                        .Select(t => t.DisplayName).FirstOrDefault() ?? x.CommercialName,
                    x.Status, x.DisplayOrder, x.RowVersion,
                    categoryName = db.Set<VehicleCategoryTranslation>().Where(t => t.VehicleCategoryId == x.VehicleCategoryId && t.Locale == "vi").Select(t => t.Name).FirstOrDefault(),
                    vehicleFamilyCode = db.Set<VehicleCategory>().Where(c => c.Id == x.VehicleCategoryId).Select(c => c.VehicleFamilyCode).FirstOrDefault(),
                    dailyRate = db.Set<ModelDailyPrice>().Where(p => p.VehicleModelId == x.Id && p.EffectiveFromUtc <= now && (p.EffectiveToUtc == null || p.EffectiveToUtc > now)).OrderByDescending(p => p.EffectiveFromUtc).Select(p => (decimal?)p.DailyRate).FirstOrDefault(),
                    primaryImageId = db.Set<VehicleModelImage>().Where(i => i.VehicleModelId == x.Id && i.IsPrimary && i.RetiredAtUtc == null)
                        .Select(i => (Guid?)i.Id).FirstOrDefault() }).ToListAsync(ct);
            return Results.Ok(models.Select(x => new { x.Id, x.Code, x.name, x.Status, x.DisplayOrder, x.primaryImageId, x.categoryName, x.vehicleFamilyCode, dailyRate = x.dailyRate?.ToString(CultureInfo.InvariantCulture), rowVersion = Convert.ToBase64String(x.RowVersion) }));
        });
        group.MapGet("/model-options", async (SangRentalDbContext db, CancellationToken ct) =>
        {
            var categories = await (from c in db.Set<VehicleCategory>().AsNoTracking()
                join t in db.Set<VehicleCategoryTranslation>().AsNoTracking() on c.Id equals t.VehicleCategoryId
                where c.Status == "Active" && t.Locale == "vi" orderby t.Name
                select new { c.Id, t.Name }).ToListAsync(ct);
            var brands = await db.Set<VehicleBrand>().AsNoTracking().Where(x => x.LifecycleStatus == "Active")
                .OrderBy(x => x.DisplayName).Select(x => new { x.Id, Name = x.DisplayName }).ToListAsync(ct);
            return Results.Ok(new { categories, brands });
        });
        group.MapGet("/models/{id:guid}/publication", async (Guid id, SangRentalDbContext db, CancellationToken ct) =>
        {
            var model = await db.Set<VehicleModel>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (model is null) return Results.NotFound();
            var translation = await db.Set<VehicleModelTranslation>().AsNoTracking().SingleOrDefaultAsync(x => x.VehicleModelId == id && x.Locale == "vi", ct);
            var categoryName = await db.Set<VehicleCategoryTranslation>().AsNoTracking().Where(x => x.VehicleCategoryId == model.VehicleCategoryId && x.Locale == "vi").Select(x => x.Name).FirstOrDefaultAsync(ct);
            var brandName = await db.Set<VehicleBrand>().AsNoTracking().Where(x => x.Id == model.VehicleBrandId).Select(x => x.DisplayName).FirstOrDefaultAsync(ct);
            return Results.Ok(new { model.Id, name = translation?.DisplayName ?? model.CommercialName, summary = translation?.Summary,
                description = EditorValue(translation?.Description), categoryName, brandName, model.IsFeatured, rowVersion = Convert.ToBase64String(model.RowVersion) });
        });
        group.MapGet("/categories/{id:guid}/publication", async (Guid id, SangRentalDbContext db, CancellationToken ct) =>
        {
            var category = await db.Set<VehicleCategory>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (category is null) return Results.NotFound();
            var translation = await db.Set<VehicleCategoryTranslation>().AsNoTracking().SingleOrDefaultAsync(x => x.VehicleCategoryId == id && x.Locale == "vi", ct);
            return Results.Ok(new { category.Id, name = translation?.Name ?? "", description = EditorValue(translation?.Description), rowVersion = Convert.ToBase64String(category.RowVersion) });
        });
        group.MapGet("/models/{id:guid}/pricing", async (Guid id, SangRentalDbContext db, CancellationToken ct) =>
        {
            var model = await db.Set<VehicleModel>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (model is null) return Results.NotFound();
            var prices = await db.Set<ModelDailyPrice>().AsNoTracking().Where(x => x.VehicleModelId == id).OrderByDescending(x => x.EffectiveFromUtc).ToListAsync(ct);
            var policy = await db.Set<ModelSurchargePolicy>().AsNoTracking().SingleOrDefaultAsync(x => x.VehicleModelId == id, ct);
            return Results.Ok(new { model.Id, name = model.CommercialName, rowVersion = Convert.ToBase64String(model.RowVersion),
                prices = prices.Select(x => new { dailyRate = x.DailyRate.ToString(CultureInfo.InvariantCulture), x.EffectiveFromUtc, x.EffectiveToUtc }),
                policy = policy is null ? null : new { policy.FirstThresholdMinutes, firstPercent = policy.FirstPercent.ToString(CultureInfo.InvariantCulture), policy.SecondThresholdMinutes, secondPercent = policy.SecondPercent.ToString(CultureInfo.InvariantCulture) } });
        });
        group.MapPut("/models/{id:guid}/price", async (Guid id, PriceEdit request, HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            if (!decimal.TryParse(request.Rate, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var rate)) throw new ValidationException("pricing.invalid");
            await service.SetDailyPriceAsync(id, rate, Version(context), ct); return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        group.MapPut("/models/{id:guid}/surcharge", async (Guid id, SurchargeEdit request, HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.SetModelSurchargePolicyAsync(id, request.FirstMinutes, ParsePercent(request.FirstPercent), request.SecondMinutes, ParsePercent(request.SecondPercent), Version(context), ct); return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        group.MapPost("/models/draft-with-price", async (CreateModelDraft request, CatalogFleetSetupService setup, CancellationToken ct) =>
        {
            if (!decimal.TryParse(request.DailyRate, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var rate)) throw new ValidationException("pricing.invalid");
            decimal? first = ParsePercent(request.FirstPercent), second = ParsePercent(request.SecondPercent);
            var result = await setup.CreateModelDraftWithPriceAsync(new(request.CategoryId, request.BrandId, request.Code, request.Name, true),
                rate, request.Summary, request.Description, request.ShowOnHome, request.FirstMinutes, first, request.SecondMinutes, second, ct);
            return Results.Ok(new { id = result.Id, existing = result.Existing });
        }).AddEndpointFilter<SecureMutationFilter>();
        group.MapPut("/models/{id:guid}/visibility", async (Guid id, VisibilityChange request, HttpContext context, CatalogFleetCommandService commands, CancellationToken ct) =>
        { await commands.ChangeModelVisibilityAsync(id, request.Action, Version(context), ct); return Results.NoContent(); }).AddEndpointFilter<SecureMutationFilter>();
        group.MapGet("/vouchers", async (SangRentalDbContext db, CancellationToken ct) =>
        {
            var items = await db.Set<Voucher>().AsNoTracking().Where(x => !x.IsDeleted).OrderBy(x => x.GroupName).ThenBy(x => x.Code).ToListAsync(ct);
            var usageCounts = await db.Set<VoucherUsage>().AsNoTracking().GroupBy(x => x.VoucherId).Select(g => new { VoucherId = g.Key, Count = g.Count() }).ToDictionaryAsync(x => x.VoucherId, x => x.Count, ct);
            var categories = await db.Set<VehicleCategory>().AsNoTracking().OrderBy(x => x.Code).Select(x => new { x.Id, x.Code }).ToListAsync(ct);
            var models = await db.Set<VehicleModel>().AsNoTracking().OrderBy(x => x.CommercialName).Select(x => new { x.Id, name = x.CommercialName }).ToListAsync(ct);
            return Results.Ok(new { items = items.Select(x => new { x.Id, x.Code, x.GroupName, x.EligibilityKind,
                discountPercent = x.DiscountPercent.ToString(CultureInfo.InvariantCulture), minimumChargeableDays = x.MinimumChargeableDays.ToString(CultureInfo.InvariantCulture),
                x.VehicleCategoryId, x.VehicleModelId, x.IsEnabled, x.IsVisible, x.UsageLimit, usageCount = usageCounts.GetValueOrDefault(x.Id), rowVersion = Convert.ToBase64String(x.RowVersion) }), categories, models });
        });
        group.MapPost("/vouchers", async (VoucherEdit request, CatalogFleetCommandService service, CancellationToken ct) =>
        { await SaveVoucher(service, null, request, null, ct); return Results.NoContent(); }).AddEndpointFilter<SecureMutationFilter>();
        group.MapPut("/vouchers/{id:guid}", async (Guid id, VoucherEdit request, HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        { await SaveVoucher(service, id, request, Version(context), ct); return Results.NoContent(); }).AddEndpointFilter<SecureMutationFilter>();
        group.MapDelete("/vouchers/{id:guid}", async (Guid id, HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        { await service.DeleteVoucherAsync(id, Version(context), ct); return Results.NoContent(); }).AddEndpointFilter<SecureMutationFilter>();
    }

    private static int PageSize(int? size) => size is null ? 50 : size is >= 1 and <= 100 ? size.Value : throw new ValidationException("pagination.invalid_page_size");
    private static int Page(int? page) => page is < 1 or > 100000 ? throw new ValidationException("pagination.invalid_page") : page ?? 1;
    private static string? EditorValue(string? value) => value is null ? null : value.StartsWith(CatalogRichText.Prefix, StringComparison.Ordinal)
        ? value[CatalogRichText.Prefix.Length..] : "<p>" + System.Net.WebUtility.HtmlEncode(value).Replace("\n", "<br>") + "</p>";
    private static decimal? ParsePercent(string? value) => value is null ? null : decimal.TryParse(value, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var parsed) ? parsed : throw new ValidationException("pricing.invalid_policy");
    private static async Task SaveVoucher(CatalogFleetCommandService service, Guid? id, VoucherEdit request, byte[]? version, CancellationToken ct)
    {
        if (!decimal.TryParse(request.Percent, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var percent)
            || !decimal.TryParse(request.MinimumDays, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var days)) throw new ValidationException("pricing.invalid_voucher");
        await service.SaveVoucherAsync(id, request.Code, request.GroupName, request.Kind, percent, days,
            request.CategoryId, request.ModelId, request.Enabled, request.Visible, version, ct, request.UsageLimit);
    }
    private static byte[] Version(HttpContext context)
    {
        var value = context.Request.Headers.IfMatch.ToString();
        if (string.IsNullOrWhiteSpace(value)) throw new PreconditionRequiredException();
        if (value.Length < 3 || value[0] != '"' || value[^1] != '"') throw new ValidationException("concurrency.invalid_etag");
        try { var version = Convert.FromBase64String(value[1..^1]); return version.Length == 8 ? version : throw new ValidationException("concurrency.invalid_etag"); }
        catch (FormatException) { throw new ValidationException("concurrency.invalid_etag"); }
    }
    public sealed record CategoryEdit(string Name, string Family);
    public sealed record BrandEdit(string Name, string? LogoUrl = null);
    public sealed record BrandStatusChange(string Status);
    public sealed record VisibilityChange(string Action);
    public sealed record PriceEdit(string Rate);
    public sealed record SurchargeEdit(int? FirstMinutes, string? FirstPercent, int? SecondMinutes, string? SecondPercent);
    public sealed record VoucherEdit(string Code, string GroupName, string Kind, string Percent, string MinimumDays,
        Guid? CategoryId, Guid? ModelId, bool Enabled, bool Visible, int? UsageLimit);
    public sealed record CreateModelDraft(Guid CategoryId, Guid BrandId, string Code, string Name, string DailyRate,
        string? Summary, string? Description, bool ShowOnHome, int? FirstMinutes, string? FirstPercent, int? SecondMinutes, string? SecondPercent);
}
