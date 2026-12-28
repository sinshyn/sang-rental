using System.ComponentModel.DataAnnotations;
using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;

namespace SangRental.Infrastructure.Persistence;

public sealed class CatalogFleetSetupService(SangRentalDbContext db, ICatalogFleetActorSource actorSource, TimeProvider clock)
{
    public async Task<(Guid Id, bool Existing)> CreateModelDraftWithPriceAsync(CreateModelRequest request,
        decimal rate, string? summary, string? description, bool featured, int? firstMinutes, decimal? firstPercent,
        int? secondMinutes, decimal? secondPercent, CancellationToken ct)
    {
        Validate(request);
        var actor = actorSource.GetRequiredActor();
        if (!actor.IsAdmin && !actor.CanManageModels) throw new UnauthorizedAccessException();
        if (rate <= 0 || rate > 99999999999999999.99m || decimal.Round(rate, 2) != rate || summary?.Length > 1000)
            throw new CatalogFleetRuleException("pricing.invalid");
        var safeDescription = CatalogRichText.ForStorage(description);
        if (safeDescription?.Length > 10000) throw new CatalogFleetRuleException("catalog.description_too_long");
        var custom = firstMinutes.HasValue || firstPercent.HasValue || secondMinutes.HasValue || secondPercent.HasValue;
        if (custom && (!firstMinutes.HasValue || !firstPercent.HasValue || !secondMinutes.HasValue || !secondPercent.HasValue))
            throw new CatalogFleetRuleException("pricing.invalid_policy");
        if (custom)
        {
            try { _ = RentalDurationPricing.ChargeableDays(TimeSpan.Zero, firstMinutes!.Value, firstPercent!.Value, secondMinutes!.Value, secondPercent!.Value); }
            catch (ArgumentOutOfRangeException) { throw new CatalogFleetRuleException("pricing.invalid_policy"); }
            if (decimal.Round(firstPercent!.Value, 2) != firstPercent || decimal.Round(secondPercent!.Value, 2) != secondPercent)
                throw new CatalogFleetRuleException("pricing.invalid_policy");
        }
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        await SqlApplicationLock.AcquireAsync(db, "SangRental:Catalog:ModelOrder", ct);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:CatalogPublication:Category:{request.CategoryId}", ct);
        var existing = await db.Set<VehicleModel>().SingleOrDefaultAsync(x => x.Code == request.Code, ct);
        if (existing is not null)
        {
            if (existing.CreatedByReference != actor.Reference || existing.VehicleCategoryId != request.CategoryId || existing.VehicleBrandId != request.BrandId || existing.CommercialName != request.CommercialName.Trim())
                throw new CatalogFleetRuleException("catalog.model_code_duplicate");
            await transaction.CommitAsync(ct);
            return (existing.Id, true);
        }
        if (!await db.Set<VehicleCategory>().AnyAsync(x => x.Id == request.CategoryId && x.Status == "Active", ct)
            || !await db.Set<VehicleBrand>().AnyAsync(x => x.Id == request.BrandId && x.LifecycleStatus == "Active", ct))
            throw new CatalogFleetRuleException("catalog.parent_unavailable");
        var now = clock.GetUtcNow().UtcDateTime;
        var model = new VehicleModel { VehicleCategoryId = request.CategoryId, VehicleBrandId = request.BrandId,
            Code = request.Code, CommercialName = request.CommercialName.Trim(), Status = CatalogStatus.Active,
            IsFeatured = featured, CreatedByReference = actor.Reference, CreatedAtUtc = now,
            DisplayOrder = (await db.Set<VehicleModel>().MaxAsync(x => (int?)x.DisplayOrder, ct) ?? 0) + 1 };
        db.Add(model);
        db.Add(new VehicleModelTranslation { VehicleModelId = model.Id, Locale = "vi", Slug = model.Code,
            DisplayName = model.CommercialName, Summary = string.IsNullOrWhiteSpace(summary) ? null : summary.Trim(), Description = safeDescription });
        db.Add(new ModelDailyPrice { VehicleModelId = model.Id, DailyRate = rate, EffectiveFromUtc = now, CreatedByReference = actor.Reference });
        if (custom) db.Add(new ModelSurchargePolicy { VehicleModelId = model.Id, FirstThresholdMinutes = firstMinutes!.Value,
            FirstPercent = firstPercent!.Value, SecondThresholdMinutes = secondMinutes!.Value, SecondPercent = secondPercent!.Value,
            UpdatedAtUtc = now, UpdatedByReference = actor.Reference });
        db.Add(new CatalogFleetAuditEvent { EntityType = "VehicleModel", EntityId = model.Id, ActionCode = "DraftCreated",
            ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid() });
        db.Add(new CatalogFleetAuditEvent { EntityType = "VehicleModel", EntityId = model.Id, ActionCode = "DailyPriceChanged",
            ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid() });
        db.Add(new CatalogFleetAuditEvent { EntityType = "VehicleModel", EntityId = model.Id, ActionCode = "SurchargePolicyChanged",
            ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid() });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return (model.Id, false);
    }

    public Task<Guid> CreateCategoryAsync(CreateCategoryRequest request, CancellationToken ct) => WriteAsync(async actor =>
    {
        Validate(request);
        var code = CategoryCode.FromName(request.NameVi);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:Catalog:CategoryCreate:{code}", ct);
        if (await db.Set<VehicleCategory>().AnyAsync(c => c.Code == code, ct)
            || await db.Set<VehicleCategoryTranslation>().AnyAsync(t => t.Locale == "vi" && t.Slug == code, ct))
            throw new CatalogFleetRuleException("catalog.category_code_duplicate");
        var category = new VehicleCategory { Code = code, VehicleFamilyCode = request.VehicleFamilyCode, Status = request.IsActive ? CatalogStatus.Active : CatalogStatus.Paused,
            CreatedByReference = actor.Reference, CreatedAtUtc = clock.GetUtcNow().UtcDateTime };
        db.Add(category);
        try
        {
            await db.SaveChangesAsync(ct);
            db.Add(new VehicleCategoryTranslation { VehicleCategoryId = category.Id, Locale = "vi",
                Name = request.NameVi.Trim(), Slug = code });
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException error) when (error.InnerException is SqlException sql && sql.Number is 2601 or 2627)
        {
            throw new CatalogFleetRuleException("catalog.category_code_duplicate");
        }
        return ("VehicleCategory", category.Id);
    }, ct, allowCategory: true);

    public async Task<Guid> CreateBrandAsync(CreateBrandRequest request, CancellationToken ct)
    {
        var actor = actorSource.GetRequiredActor();
        if (!actor.IsAdmin && !actor.CanManageBrands) throw new UnauthorizedAccessException();
        Validate(request);
        var name = BrandName.Format(request.DisplayName);
        var code = BrandCode.FromName(name);
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        await SqlApplicationLock.AcquireAsync(db, "SangRental:Catalog:BrandCreate", ct);
        var matches = await db.Set<VehicleBrand>().Where(b =>
            EF.Functions.Collate(b.DisplayName.Trim(), "Latin1_General_100_CI_AS") == name).OrderBy(b => b.Id).ToListAsync(ct);
        if (matches.Any(b => b.LifecycleStatus == "Active"))
            throw new CatalogFleetRuleException("catalog.brand_name_duplicate");
        var brand = matches.FirstOrDefault(b => b.LifecycleStatus == "Retired");
        var restored = brand is not null;
        if (brand is not null)
        {
            if (request.LogoUrl is not null) brand.LogoUrl = string.IsNullOrEmpty(request.LogoUrl) ? null : request.LogoUrl;
            brand.LifecycleStatus = "Active";
            brand.RetiredAtUtc = null;
            brand.RetirementReason = null;
            brand.UpdatedByReference = actor.Reference;
            brand.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime;
        }
        else
        {
            if (await db.Set<VehicleBrand>().AnyAsync(b => b.Code == code, ct))
                throw new CatalogFleetRuleException("catalog.brand_code_duplicate");
            brand = new VehicleBrand { Code = code, DisplayName = name, LogoUrl = string.IsNullOrEmpty(request.LogoUrl) ? null : request.LogoUrl,
                CreatedByReference = actor.Reference, CreatedAtUtc = clock.GetUtcNow().UtcDateTime };
            db.Add(brand);
        }
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException error) when (error.InnerException is SqlException sql && sql.Number is 2601 or 2627)
        {
            throw new CatalogFleetRuleException("catalog.brand_code_duplicate");
        }
        db.Add(new CatalogFleetAuditEvent { EntityType = "VehicleBrand", EntityId = brand.Id,
            ActionCode = restored ? "Restored" : "DraftCreated", ActorReference = actor.Reference,
            OccurredAtUtc = clock.GetUtcNow().UtcDateTime, CorrelationId = Guid.NewGuid() });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return brand.Id;
    }

    public Task<Guid> CreateModelAsync(CreateModelRequest request, CancellationToken ct) => WriteAsync(async actor =>
    {
        Validate(request);
        await SqlApplicationLock.AcquireAsync(db, "SangRental:Catalog:ModelOrder", ct);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:CatalogPublication:Category:{request.CategoryId}", ct);
        if (!await db.Set<VehicleCategory>().AnyAsync(c => c.Id == request.CategoryId && c.Status == "Active", ct)
            || !await db.Set<VehicleBrand>().AnyAsync(b => b.Id == request.BrandId && b.LifecycleStatus == "Active", ct))
            throw new CatalogFleetRuleException("catalog.parent_unavailable");
        var model = new VehicleModel { VehicleCategoryId = request.CategoryId, VehicleBrandId = request.BrandId,
            Code = request.Code, CommercialName = request.CommercialName.Trim(), Status = request.IsActive ? CatalogStatus.Active : CatalogStatus.Paused, CreatedByReference = actor.Reference,
            CreatedAtUtc = clock.GetUtcNow().UtcDateTime, DisplayOrder = (await db.Set<VehicleModel>().MaxAsync(m => (int?)m.DisplayOrder, ct) ?? 0) + 1 };
        db.Add(model);
        await db.SaveChangesAsync(ct);
        return ("VehicleModel", model.Id);
    }, ct, allowModel: true);

    public Task<Guid> CreateDraftVehicleAsync(CreateVehicleRequest request, CancellationToken ct) => WriteAsync(async actor =>
    {
        Validate(request);
        await SqlApplicationLock.AcquireAsync(db, "SangRental:Fleet:VehicleCreate", ct);
        if (!await db.Set<VehicleModel>().AnyAsync(m => m.Id == request.ModelId && m.Status == "Active", ct))
            throw new CatalogFleetRuleException("vehicle.model_unavailable");
        var vin = string.IsNullOrWhiteSpace(request.Vin) ? null : request.Vin.Trim();
        var normalized = vin?.ToUpperInvariant();
        if (normalized is not null && await db.Set<PhysicalVehicle>().AnyAsync(v => v.NormalizedVinOrChassisNumber == normalized, ct))
            throw new CatalogFleetRuleException("vehicle.duplicate_vin");
        var vehicle = new PhysicalVehicle { VehicleModelId = request.ModelId, AssetCode = request.AssetCode.Trim(),
            VinOrChassisNumber = vin, NormalizedVinOrChassisNumber = normalized,
            CreatedByReference = actor.Reference, CreatedAtUtc = clock.GetUtcNow().UtcDateTime };
        db.Add(vehicle);
        await db.SaveChangesAsync(ct);
        return ("PhysicalVehicle", vehicle.Id);
    }, ct, allowFleet: true);

    private async Task<Guid> WriteAsync(Func<CatalogFleetActor, Task<(string Entity, Guid Id)>> action, CancellationToken ct, string? reason = null, bool allowCategory = false, bool allowFleet = false, bool allowModel = false)
    {
        var actor = actorSource.GetRequiredActor();
        if (!actor.IsAdmin && !(allowCategory && actor.CanManageCategories) && !(allowFleet && actor.CanManageVehicleRecords) && !(allowModel && actor.CanManageModels)) throw new UnauthorizedAccessException();
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var (entity, id) = await action(actor);
        db.Add(new CatalogFleetAuditEvent { EntityType = entity, EntityId = id, ActionCode = "DraftCreated",
            ActorReference = actor.Reference, OccurredAtUtc = clock.GetUtcNow().UtcDateTime, CorrelationId = Guid.NewGuid(), Reason = reason });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return id;
    }

    public static void Validate(object request) => Validator.ValidateObject(request, new ValidationContext(request), true);
}
