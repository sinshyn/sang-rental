using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;

namespace SangRental.Infrastructure.Persistence;

public sealed partial class CatalogFleetCommandService
{
    public async Task SetModelSurchargePolicyAsync(Guid modelId, int? firstMinutes, decimal? firstPercent,
        int? secondMinutes, decimal? secondPercent, byte[] modelVersion, CancellationToken ct = default)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageModels);
        var custom = firstMinutes.HasValue || firstPercent.HasValue || secondMinutes.HasValue || secondPercent.HasValue;
        if (modelVersion.Length != 8 || (custom && (!firstMinutes.HasValue || !firstPercent.HasValue || !secondMinutes.HasValue || !secondPercent.HasValue)))
            throw new CatalogFleetRuleException("pricing.invalid_policy");
        if (custom)
        {
            try { _ = RentalDurationPricing.ChargeableDays(TimeSpan.Zero, firstMinutes!.Value, firstPercent!.Value, secondMinutes!.Value, secondPercent!.Value); }
            catch (ArgumentOutOfRangeException) { throw new CatalogFleetRuleException("pricing.invalid_policy"); }
            if (decimal.Round(firstPercent!.Value, 2) != firstPercent || decimal.Round(secondPercent!.Value, 2) != secondPercent)
                throw new CatalogFleetRuleException("pricing.invalid_policy");
        }
        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Pricing:Model:{modelId}", ct);
            var model = await db.Set<VehicleModel>().SingleOrDefaultAsync(x => x.Id == modelId, ct)
                ?? throw new CatalogFleetRuleException("catalog.model_not_found");
            CheckVersion(model.RowVersion, modelVersion);
            var policy = await db.Set<ModelSurchargePolicy>().SingleOrDefaultAsync(x => x.VehicleModelId == modelId, ct);
            if (!custom && policy is not null) db.Remove(policy);
            else if (custom)
            {
                if (policy is null) { policy = new ModelSurchargePolicy { VehicleModelId = modelId }; db.Add(policy); }
                policy.FirstThresholdMinutes = firstMinutes!.Value; policy.FirstPercent = firstPercent!.Value;
                policy.SecondThresholdMinutes = secondMinutes!.Value; policy.SecondPercent = secondPercent!.Value;
                policy.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime; policy.UpdatedByReference = actor.Reference;
            }
            model.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime; model.UpdatedByReference = actor.Reference;
            AddAudit("VehicleModel", modelId, "SurchargePolicyChanged", actor, null);
            await db.SaveChangesAsync(ct);
            return true;
        }, ct);
    }

    public async Task SetDailyPriceAsync(Guid modelId, decimal dailyRate, byte[] modelVersion, CancellationToken ct = default)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageModels);
        if (dailyRate <= 0 || dailyRate > 99999999999999999.99m || decimal.Round(dailyRate, 2) != dailyRate || modelVersion.Length != 8)
            throw new CatalogFleetRuleException("pricing.invalid");
        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Pricing:Model:{modelId}", ct);
            var model = await db.Set<VehicleModel>().SingleOrDefaultAsync(x => x.Id == modelId, ct)
                ?? throw new CatalogFleetRuleException("catalog.model_not_found");
            CheckVersion(model.RowVersion, modelVersion);
            var current = await db.Set<ModelDailyPrice>().SingleOrDefaultAsync(x => x.VehicleModelId == modelId && x.EffectiveToUtc == null, ct);
            if (current?.DailyRate == dailyRate) return true;
            var now = clock.GetUtcNow().UtcDateTime;
            if (current is not null)
            {
                if (now <= current.EffectiveFromUtc) throw new CatalogFleetRuleException("pricing.clock_invalid");
                current.EffectiveToUtc = now;
                await db.SaveChangesAsync(ct);
            }
            db.Add(new ModelDailyPrice { VehicleModelId = modelId, DailyRate = dailyRate, EffectiveFromUtc = now, CreatedByReference = actor.Reference });
            model.UpdatedAtUtc = now;
            model.UpdatedByReference = actor.Reference;
            AddAudit("VehicleModel", modelId, "DailyPriceChanged", actor, null);
            await db.SaveChangesAsync(ct);
            return true;
        }, ct);
    }

    public async Task SaveVoucherAsync(Guid? id, string code, string groupName, string eligibilityKind,
        decimal percent, decimal minimumDays, Guid? categoryId, Guid? modelId, bool enabled, bool visible,
        byte[]? version, CancellationToken ct = default, int? usageLimit = null)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageVouchers);
        code = (code ?? "").Trim().ToUpperInvariant();
        groupName = (groupName ?? "").Trim();
        if (!Regex.IsMatch(code, "^[A-Z0-9_-]{1,64}$") || groupName.Length is < 1 or > 100
            || eligibilityKind is not ("Duration" or "ReturningCustomer" or "OnlinePayment")
            || percent < 0 || percent > 100 || decimal.Round(percent, 2) != percent
            || minimumDays < 0 || minimumDays > 9999999.99m || decimal.Round(minimumDays, 2) != minimumDays
            || usageLimit is <= 0
            || (categoryId is not null && modelId is not null) || (id is not null && version?.Length != 8))
            throw new CatalogFleetRuleException("pricing.invalid_voucher");
        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Pricing:Voucher", ct);
            if (categoryId is not null && !await db.Set<VehicleCategory>().AnyAsync(x => x.Id == categoryId, ct)
                || modelId is not null && !await db.Set<VehicleModel>().AnyAsync(x => x.Id == modelId, ct))
                throw new CatalogFleetRuleException("pricing.scope_not_found");
            if (await db.Set<Voucher>().AnyAsync(x => x.Code == code && x.Id != id, ct))
                throw new CatalogFleetRuleException("pricing.voucher_code_duplicate");
            var now = clock.GetUtcNow().UtcDateTime;
            Voucher voucher;
            if (id is null)
            {
                voucher = new Voucher { CreatedAtUtc = now, CreatedByReference = actor.Reference };
                db.Add(voucher);
            }
            else
            {
                voucher = await db.Set<Voucher>().SingleOrDefaultAsync(x => x.Id == id, ct)
                    ?? throw new CatalogFleetRuleException("pricing.voucher_not_found");
                if (voucher.IsDeleted) throw new CatalogFleetRuleException("pricing.voucher_not_found");
                CheckVersion(voucher.RowVersion, version);
                voucher.UpdatedAtUtc = now;
                voucher.UpdatedByReference = actor.Reference;
            }
            voucher.Code = code; voucher.GroupName = groupName; voucher.EligibilityKind = eligibilityKind;
            voucher.DiscountPercent = percent; voucher.MinimumChargeableDays = minimumDays; voucher.UsageLimit = usageLimit;
            voucher.VehicleCategoryId = categoryId; voucher.VehicleModelId = modelId;
            voucher.IsEnabled = enabled; voucher.IsVisible = visible;
            await db.SaveChangesAsync(ct);
            AddAudit("Voucher", voucher.Id, id is null ? "Created" : "Updated", actor, null);
            await db.SaveChangesAsync(ct);
            return true;
        }, ct);
    }

    public async Task DeleteVoucherAsync(Guid id, byte[] version, CancellationToken ct = default)
    {
        var actor = RequireActor(a => a.IsAdmin || a.CanManageVouchers);
        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Pricing:Voucher", ct);
            var voucher = await db.Set<Voucher>().SingleOrDefaultAsync(x => x.Id == id, ct)
                ?? throw new CatalogFleetRuleException("pricing.voucher_not_found");
            CheckVersion(voucher.RowVersion, version);
            if (voucher.IsDeleted) return true;
            voucher.IsDeleted = true;
            voucher.IsEnabled = false;
            voucher.IsVisible = false;
            voucher.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime;
            voucher.UpdatedByReference = actor.Reference;
            AddAudit("Voucher", voucher.Id, "Deleted", actor, null);
            await db.SaveChangesAsync(ct);
            return true;
        }, ct);
    }

    public async Task SetSurchargePolicyAsync(int firstMinutes, decimal firstPercent, int secondMinutes,
        decimal secondPercent, byte[]? version, CancellationToken ct = default)
    {
        var actor = RequireActor(a => a.IsAdmin);
        try { _ = RentalDurationPricing.ChargeableDays(TimeSpan.Zero, firstMinutes, firstPercent, secondMinutes, secondPercent); }
        catch (ArgumentOutOfRangeException) { throw new CatalogFleetRuleException("pricing.invalid_policy"); }
        if (decimal.Round(firstPercent, 2) != firstPercent || decimal.Round(secondPercent, 2) != secondPercent)
            throw new CatalogFleetRuleException("pricing.invalid_policy");
        await InTransactionAsync(async () =>
        {
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Pricing:SurchargePolicy", ct);
            var policy = await db.Set<RentalSurchargePolicy>().SingleOrDefaultAsync(ct);
            if (policy is null)
            {
                if (version is not null) throw new DbUpdateConcurrencyException();
                policy = new RentalSurchargePolicy();
                db.Add(policy);
            }
            else
            {
                if (version?.Length != 8) throw new CatalogFleetRuleException("pricing.invalid_policy");
                CheckVersion(policy.RowVersion, version);
            }
            policy.FirstThresholdMinutes = firstMinutes; policy.FirstPercent = firstPercent;
            policy.SecondThresholdMinutes = secondMinutes; policy.SecondPercent = secondPercent;
            policy.UpdatedAtUtc = clock.GetUtcNow().UtcDateTime; policy.UpdatedByReference = actor.Reference;
            AddAudit("RentalSurchargePolicy", policy.Id, "Updated", actor, null);
            await db.SaveChangesAsync(ct);
            return true;
        }, ct);
    }
}
