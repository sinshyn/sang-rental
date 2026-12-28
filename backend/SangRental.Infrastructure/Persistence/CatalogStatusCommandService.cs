using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;

namespace SangRental.Infrastructure.Persistence;

public sealed partial class CatalogFleetCommandService
{
    public async Task ChangeCategoryStatusAsync(Guid id, string status, byte[] version, CancellationToken ct = default)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageCategories);
        if (!CatalogStatus.IsValid(status) || version.Length != 8) throw new CatalogFleetRuleException("catalog.invalid");
        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:CatalogPublication:Category:{id}", ct);
            var category = await db.Set<VehicleCategory>().SingleOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new CatalogFleetRuleException("catalog.category_not_found");
            CheckVersion(category.RowVersion, version);
            var models = await db.Set<VehicleModel>().Where(x => x.VehicleCategoryId == id).OrderBy(x => x.Id).ToListAsync(ct);
            var changes = CatalogStatus.ChangeModelsForCategory(category.Status, status,
                models.Select(x => new ModelStatusChange(x.Id, x.Status, x.StatusBeforeCategoryInactive)));
            var now = clock.GetUtcNow().UtcDateTime;
            for (var i = 0; i < models.Count; i++)
            {
                var model = models[i];
                if (model.Status == changes[i].Status && model.StatusBeforeCategoryInactive == changes[i].BeforeCategoryInactive) continue;
                var previous = model.Status;
                model.Status = changes[i].Status;
                model.StatusBeforeCategoryInactive = changes[i].BeforeCategoryInactive;
                model.UpdatedAtUtc = now;
                model.UpdatedByReference = actor.Reference;
                AddAudit("VehicleModel", model.Id, "StatusChanged", actor, $"{previous} -> {model.Status}; category {id}");
            }
            var old = category.Status;
            if (old != status)
            {
                category.Status = status;
                category.UpdatedAtUtc = now;
                category.UpdatedByReference = actor.Reference;
                AddAudit("VehicleCategory", id, "StatusChanged", actor, $"{old} -> {status}");
            }
            await db.SaveChangesAsync(ct);
            return true;
        }, ct);
    }

    public async Task ChangeModelStatusAsync(Guid id, string status, byte[] version, CancellationToken ct = default)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageModels);
        if (!CatalogStatus.IsValid(status) || version.Length != 8) throw new CatalogFleetRuleException("catalog.invalid");
        await InTransactionAsync(async () =>
        {
            var categoryId = await db.Set<VehicleModel>().Where(x => x.Id == id).Select(x => (Guid?)x.VehicleCategoryId).SingleOrDefaultAsync(ct)
                ?? throw new CatalogFleetRuleException("catalog.model_not_found");
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:CatalogPublication:Category:{categoryId}", ct);
            var category = await db.Set<VehicleCategory>().SingleAsync(x => x.Id == categoryId, ct);
            var model = await db.Set<VehicleModel>().SingleAsync(x => x.Id == id, ct);
            CheckVersion(model.RowVersion, version);
            if (category.Status != CatalogStatus.Active || model.StatusBeforeCategoryInactive is not null)
                throw new CatalogFleetRuleException("catalog.parent_unavailable");
            if (model.Status != status)
            {
                var previous = model.Status;
                model.Status = status;
                model.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime;
                model.UpdatedByReference = actor.Reference;
                AddAudit("VehicleModel", id, "StatusChanged", actor, $"{previous} -> {status}");
                await db.SaveChangesAsync(ct);
            }
            return true;
        }, ct);
    }
}
