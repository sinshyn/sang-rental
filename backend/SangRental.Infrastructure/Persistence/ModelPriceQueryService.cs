using Microsoft.EntityFrameworkCore;
using SangRental.Domain.Pricing;

namespace SangRental.Infrastructure.Persistence;

public sealed class ModelPriceQueryService(SangRentalDbContext db)
{
    /// <summary>Calculates late return from the model policy and the rate in effect at return.</summary>
    public async Task<decimal?> CalculateLateReturnAsync(Guid modelId, DateTimeOffset returnTime, TimeSpan lateDuration, CancellationToken ct = default)
    {
        var rate = await GetAtAsync(modelId, returnTime, ct);
        if (rate is null) return null;
        var policy = await db.Set<ModelSurchargePolicy>().AsNoTracking().SingleOrDefaultAsync(x => x.VehicleModelId == modelId, ct);
        return policy is null ? LateReturnSurcharge.CalculateDefault(lateDuration, rate.DailyRate)
            : LateReturnSurcharge.Calculate(lateDuration, rate.DailyRate, policy.FirstThresholdMinutes,
                policy.FirstPercent, policy.SecondThresholdMinutes, policy.SecondPercent);
    }

    /// <summary>Reads the price in effect at an instant, including historical return times.</summary>
    public Task<ModelDailyPrice?> GetAtAsync(Guid modelId, DateTimeOffset instant, CancellationToken ct = default)
    {
        var utc = instant.UtcDateTime;
        return db.Set<ModelDailyPrice>().AsNoTracking().SingleOrDefaultAsync(x => x.VehicleModelId == modelId
            && x.EffectiveFromUtc <= utc && (x.EffectiveToUtc == null || x.EffectiveToUtc > utc), ct);
    }
}
