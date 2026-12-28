using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

public sealed partial class CatalogFleetCommandService
{
    public async Task ManageCategoryAsync(Guid id, string action, string? name, string? family, byte[] version, CancellationToken ct)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageCategories);
        if (version.Length != 8 || action is not ("edit" or "delete")) throw new CatalogFleetRuleException("catalog.invalid");
        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:CatalogPublication:Category:{id}", ct);
            var category = await db.Set<VehicleCategory>().SingleOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new CatalogFleetRuleException("catalog.category_not_found");
            CheckVersion(category.RowVersion, version);
            if (action == "delete" && category.Status != "Paused")
                throw new CatalogFleetRuleException("catalog.category_not_draft");
            var hasModels = await db.Set<VehicleModel>().AnyAsync(x => x.VehicleCategoryId == id, ct);
            if (action == "delete")
            {
                if (hasModels) throw new CatalogFleetRuleException("catalog.category_in_use");
                category.Status = "Discontinued";
                category.RetiredAtUtc = clock.GetUtcNow().UtcDateTime;
                category.RetirementReason = "Removed by administrator";
            }
            else
            {
                if (string.IsNullOrWhiteSpace(name) || name.Trim().Length > 160 || family is not ("Motorcycle" or "Car"))
                    throw new CatalogFleetRuleException("catalog.invalid");
                if (hasModels && family != category.VehicleFamilyCode) throw new CatalogFleetRuleException("catalog.category_in_use");
                var translation = await db.Set<VehicleCategoryTranslation>().SingleAsync(x => x.VehicleCategoryId == id && x.Locale == "vi", ct);
                translation.Name = name.Trim();
                category.VehicleFamilyCode = family;
                category.ContentRevision++;
                translation.SourceRevision = category.ContentRevision;
                translation.TranslationStatus = "Draft";
            }
            category.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime;
            category.UpdatedByReference = actor.Reference;
            AddAudit("VehicleCategory", id, action == "edit" ? "Edited" : "Retired", actor, null);
            await db.SaveChangesAsync(ct);
            return true;
        }, ct);
    }
}
