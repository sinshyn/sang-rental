using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;

namespace SangRental.Infrastructure.Persistence;

public sealed class PublicCatalogQueryService(SangRentalDbContext db)
{
    public async Task<PublicCatalogPage> GetModelsAsync(PublicCatalogQuery request, CancellationToken cancellationToken, bool featuredOnly = false)
    {
        var pageSize = request.PageSize;
        var term = request.Search?.Trim();
        var rows = await PublicRows(request.Family, request.CategoryCode, request.BrandCode, term)
            .Where(x => !featuredOnly || x.IsFeatured)
            .OrderBy(x => x.ModelDisplayOrder).ThenBy(x => x.ModelId)
            .Skip((request.Page - 1) * pageSize).Take(pageSize + 1)
            .ToListAsync(cancellationToken);
        var hasNext = rows.Count > pageSize;
        if (hasNext) rows.RemoveAt(rows.Count - 1);
        var images = await LoadImagesAsync(rows.Select(x => x.ModelId), cancellationToken);
        var ids = rows.Select(x => x.ModelId).ToArray();
        var rates = await db.Set<ModelDailyPrice>().AsNoTracking().Where(x => ids.Contains(x.VehicleModelId) && x.EffectiveToUtc == null)
            .ToDictionaryAsync(x => x.VehicleModelId, x => x.DailyRate, cancellationToken);
        var specs = await db.Set<VehicleModelSpecification>().AsNoTracking()
            .Where(x => ids.Contains(x.VehicleModelId) && x.VerificationStatus == "Verified")
            .ToDictionaryAsync(x => x.VehicleModelId, cancellationToken);
        var items = rows.Where(x => images.ContainsKey(x.ModelId))
            .Select(x => ToCard(x, images[x.ModelId][0], rates.TryGetValue(x.ModelId, out var rate) ? rate : null, specs.GetValueOrDefault(x.ModelId))).ToList();
        return new PublicCatalogPage(items, request.Page, pageSize, hasNext);
    }

    public async Task<PublicCatalogModelDetail?> GetModelAsync(string code, CancellationToken cancellationToken)
    {
        var row = await PublicRows(null, null, null, null)
            .Where(x => x.ModelCode == code)
            .SingleOrDefaultAsync(cancellationToken);
        if (row is null) return null;
        var images = await LoadImagesAsync([row.ModelId], cancellationToken);
        if (!images.TryGetValue(row.ModelId, out var modelImages) || modelImages.Count == 0) return null;
        var rate = await db.Set<ModelDailyPrice>().AsNoTracking().Where(x => x.VehicleModelId == row.ModelId && x.EffectiveToUtc == null)
            .Select(x => (decimal?)x.DailyRate).SingleOrDefaultAsync(cancellationToken);
        return new PublicCatalogModelDetail(row.ModelCode, row.DisplayName, row.Summary, CatalogRichText.ForPublic(row.Description),
            row.SeoTitle, row.SeoDescription, row.Family,
            new PublicCatalogCategory(row.CategoryCode, row.CategoryName, row.Family),
            new PublicCatalogBrand(row.BrandCode, BrandName.Format(row.BrandName), row.BrandLogoUrl), row.IsFeatured,
            modelImages.Take(20).Select(x => ToImage(x, row.DisplayName)).ToList(), FormatRate(rate));
    }

    public async Task<PublicCatalogFacets> GetFacetsAsync(string? family, CancellationToken cancellationToken)
    {
        var rows = await PublicRows(family, null, null, null).ToListAsync(cancellationToken);
        var categories = rows.GroupBy(x => new { x.CategoryCode, x.CategoryName, x.Family })
            .OrderBy(x => x.Key.Family).ThenBy(x => x.Key.CategoryName)
            .Select(x => new PublicCatalogCategory(x.Key.CategoryCode, x.Key.CategoryName, x.Key.Family)).ToList();
        var brands = rows.GroupBy(x => new { x.BrandCode, x.BrandName })
            .OrderBy(x => x.Key.BrandName)
            .Select(x => new PublicCatalogBrand(x.Key.BrandCode, BrandName.Format(x.Key.BrandName))).ToList();
        return new PublicCatalogFacets(categories, brands);
    }

    private IQueryable<PublicModelRow> PublicRows(string? family, string? categoryCode, string? brandCode, string? term)
    {
        var query = from model in db.Set<VehicleModel>().AsNoTracking()
                    join category in db.Set<VehicleCategory>().AsNoTracking() on model.VehicleCategoryId equals category.Id
                    join brand in db.Set<VehicleBrand>().AsNoTracking() on model.VehicleBrandId equals brand.Id
                    join modelTranslation in db.Set<VehicleModelTranslation>().AsNoTracking()
                        on model.Id equals modelTranslation.VehicleModelId
                    join categoryTranslation in db.Set<VehicleCategoryTranslation>().AsNoTracking()
                        on category.Id equals categoryTranslation.VehicleCategoryId
                    where model.Status == "Active"
                        && category.Status == "Active"
                        && brand.LifecycleStatus == "Active"
                        && modelTranslation.Locale == "vi" && modelTranslation.TranslationStatus == "Reviewed"
                        && modelTranslation.SourceRevision == model.ContentRevision
                        && categoryTranslation.Locale == "vi"
                        && db.Set<VehicleModelImage>().Any(image => image.VehicleModelId == model.Id
                            && image.IsVisible && image.RetiredAtUtc == null)
                        && (family == null || category.VehicleFamilyCode == family)
                        && (categoryCode == null || category.Code == categoryCode)
                        && (brandCode == null || brand.Code == brandCode)
                        && (term == null || EF.Functions.Like(modelTranslation.DisplayName, $"%{term}%")
                            || EF.Functions.Like(modelTranslation.Summary ?? "", $"%{term}%")
                            || EF.Functions.Like(model.CommercialName, $"%{term}%"))
                    select new PublicModelRow { ModelId = model.Id, ModelCode = model.Code, DisplayName = modelTranslation.DisplayName,
                        Summary = modelTranslation.Summary, Description = modelTranslation.Description, SeoTitle = modelTranslation.SeoTitle,
                        SeoDescription = modelTranslation.SeoDescription, CategoryCode = category.Code, CategoryName = categoryTranslation.Name,
                        Family = category.VehicleFamilyCode, BrandCode = brand.Code, BrandName = brand.DisplayName, BrandLogoUrl = brand.LogoUrl,
                        IsFeatured = model.IsFeatured, ModelDisplayOrder = model.DisplayOrder };
        return query;
    }

    private async Task<Dictionary<Guid, List<ImageRow>>> LoadImagesAsync(IEnumerable<Guid> modelIds, CancellationToken cancellationToken)
    {
        var ids = modelIds.Distinct().ToArray();
        if (ids.Length == 0) return [];
        var rows = await db.Set<VehicleModelImage>().AsNoTracking()
            .Where(image => ids.Contains(image.VehicleModelId)
                && image.IsVisible && image.RetiredAtUtc == null)
            .OrderByDescending(image => image.IsPrimary).ThenBy(image => image.DisplayOrder).ThenBy(image => image.Id)
            .Select(image => new ImageRow(image.VehicleModelId, image.Id, image.StorageKey, image.MediaType,
                image.Width, image.Height))
            .ToListAsync(cancellationToken);
        return rows.GroupBy(x => x.ModelId).ToDictionary(x => x.Key, x => x.ToList());
    }

    private static PublicCatalogModelCard ToCard(PublicModelRow row, ImageRow image, decimal? rate, VehicleModelSpecification? spec) =>
        new(row.ModelCode, row.DisplayName, row.Summary, row.Family,
            new PublicCatalogCategory(row.CategoryCode, row.CategoryName, row.Family),
            new PublicCatalogBrand(row.BrandCode, BrandName.Format(row.BrandName)), row.IsFeatured,
            ToImage(image, row.DisplayName), FormatRate(rate), spec?.SeatCount, spec?.EngineDisplacementCc, spec?.TransmissionCode);

    private static string? FormatRate(decimal? rate) => rate?.ToString("0.00", System.Globalization.CultureInfo.InvariantCulture);

    private static PublicCatalogImage ToImage(ImageRow image, string fallbackAlt) =>
        new(image.ImageId.ToString(), Path.GetFileName(image.StorageKey), image.MediaType, image.Width, image.Height, fallbackAlt);

    private sealed class PublicModelRow
    {
        public Guid ModelId { get; init; }
        public string ModelCode { get; init; } = "";
        public string DisplayName { get; init; } = "";
        public string? Summary { get; init; }
        public string? Description { get; init; }
        public string? SeoTitle { get; init; }
        public string? SeoDescription { get; init; }
        public string CategoryCode { get; init; } = "";
        public string CategoryName { get; init; } = "";
        public string Family { get; init; } = "";
        public string BrandCode { get; init; } = "";
        public string BrandName { get; init; } = "";
        public string? BrandLogoUrl { get; init; }
        public bool IsFeatured { get; init; }
        public int ModelDisplayOrder { get; init; }
    }

    private sealed record ImageRow(Guid ModelId, Guid ImageId, string StorageKey, string MediaType, int Width, int Height);
}

