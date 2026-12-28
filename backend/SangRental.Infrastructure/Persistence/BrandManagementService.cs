using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

public sealed partial class CatalogFleetCommandService
{
    public async Task ChangeBrandStatusAsync(Guid id, string status, byte[] version, CancellationToken ct)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageBrands);
        if (version.Length != 8 || status is not ("Active" or "Retired")) throw new CatalogFleetRuleException("catalog.invalid");
        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Catalog:BrandCreate", ct);
            var brand = await db.Set<VehicleBrand>().SingleOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new CatalogFleetRuleException("catalog.brand_not_found");
            CheckVersion(brand.RowVersion, version);
            if (brand.LifecycleStatus == status) return true;
            if (status == "Active" && await db.Set<VehicleBrand>().AnyAsync(x => x.Id != id && x.LifecycleStatus == "Active"
                && EF.Functions.Collate(x.DisplayName.Trim(), "Latin1_General_100_CI_AS") == brand.DisplayName.Trim(), ct))
                throw new CatalogFleetRuleException("catalog.brand_name_duplicate");
            var now = clock.GetUtcNow().UtcDateTime;
            brand.LifecycleStatus = status;
            brand.RetiredAtUtc = status == "Retired" ? now : null;
            brand.RetirementReason = null;
            brand.UpdatedAtUtc = now;
            brand.UpdatedByReference = actor.Reference;
            AddAudit("VehicleBrand", id, status == "Retired" ? "Retired" : "Restored", actor, null);
            await db.SaveChangesAsync(ct);
            return true;
        }, ct);
    }

    public async Task ManageBrandAsync(Guid id, string action, string? name, byte[] version, CancellationToken ct, string? logoUrl = null)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageBrands);
        if (version.Length != 8 || action is not ("edit" or "delete")) throw new CatalogFleetRuleException("catalog.invalid");
        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Catalog:BrandCreate", ct);
            var brand = await db.Set<VehicleBrand>().SingleOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new CatalogFleetRuleException("catalog.brand_not_found");
            CheckVersion(brand.RowVersion, version);
            if (action == "delete")
            {
                if (await db.Set<VehicleModel>().AnyAsync(x => x.VehicleBrandId == id, ct))
                    throw new CatalogFleetRuleException("catalog.brand_in_use");
                db.Set<VehicleBrand>().Remove(brand);
            }
            else
            {
                if (brand.LifecycleStatus != "Active") throw new CatalogFleetRuleException("catalog.brand_inactive");
                if (string.IsNullOrWhiteSpace(name) || name.Trim().Length > 160) throw new CatalogFleetRuleException("catalog.invalid");
                var formatted = BrandName.Format(name);
                if (await db.Set<VehicleBrand>().AnyAsync(x => x.Id != id && EF.Functions.Collate(x.DisplayName.Trim(), "Latin1_General_100_CI_AS") == formatted, ct))
                    throw new CatalogFleetRuleException("catalog.brand_name_duplicate");
                brand.DisplayName = formatted;
                if (logoUrl is not null) brand.LogoUrl = string.IsNullOrEmpty(logoUrl) ? null : logoUrl;
            }
            if (action == "edit")
            {
                brand.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime;
                brand.UpdatedByReference = actor.Reference;
            }
            AddAudit("VehicleBrand", id, action == "edit" ? "Edited" : "Deleted", actor, null);
            await db.SaveChangesAsync(ct);
            return true;
        }, ct);
    }
}
