using System.ComponentModel.DataAnnotations;

namespace SangRental.Application.CatalogFleet;

public sealed record PublicCatalogQuery(
    [property: RegularExpression("^(Motorcycle|Car)$")] string? Family,
    [property: StringLength(64)] string? CategoryCode,
    [property: StringLength(64)] string? BrandCode,
    [property: StringLength(120)] string? Search,
    [property: Range(1, 100000)] int Page = 1,
    [property: Range(1, 50)] int PageSize = 12);

public sealed record PublicCatalogImage(
    string ImageId,
    string FileName,
    string MediaType,
    int Width,
    int Height,
    string AltText);

public sealed record PublicCatalogCategory(string Code, string Name, string Family);

public sealed record PublicCatalogBrand(string Code, string Name, string? LogoUrl = null);

public sealed record PublicCatalogModelCard(
    string Code,
    string DisplayName,
    string? Summary,
    string Family,
    PublicCatalogCategory Category,
    PublicCatalogBrand Brand,
    bool IsFeatured,
    PublicCatalogImage PrimaryImage,
    string? DailyRate = null,
    byte? SeatCount = null,
    decimal? EngineDisplacementCc = null,
    string? TransmissionCode = null);

public sealed record PublicCatalogModelDetail(
    string Code,
    string DisplayName,
    string? Summary,
    string? Description,
    string? SeoTitle,
    string? SeoDescription,
    string Family,
    PublicCatalogCategory Category,
    PublicCatalogBrand Brand,
    bool IsFeatured,
    IReadOnlyList<PublicCatalogImage> Images,
    string? DailyRate = null);

public sealed record PublicCatalogPage(
    IReadOnlyList<PublicCatalogModelCard> Items,
    int Page,
    int PageSize,
    bool HasNext);

public sealed record PublicCatalogFacets(
    IReadOnlyList<PublicCatalogCategory> Categories,
    IReadOnlyList<PublicCatalogBrand> Brands);

public sealed record PublishCategoryRequest(
    [property: Required, StringLength(1000, MinimumLength = 1)] string Reason,
    [property: Required, StringLength(160, MinimumLength = 1)] string NameVi,
    [property: StringLength(2000)] string? DescriptionVi,
    bool ConfirmApproval);

public sealed record PublishModelRequest(
    [property: StringLength(1000)] string? Reason,
    [property: Required, StringLength(200, MinimumLength = 1)] string DisplayNameVi,
    [property: StringLength(1000)] string? SummaryVi,
    [property: StringLength(10000)] string? DescriptionVi,
    bool ConfirmApproval,
    bool ShowOnHome = false);

