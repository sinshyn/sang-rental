using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

public sealed partial class CatalogFleetCommandService
{
    public async Task ManageBrandAsync(Guid id, string action, string? name, byte[] version, CancellationToken ct)
    {
        var actor = RequireActor(a => a.IsAdmin);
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
