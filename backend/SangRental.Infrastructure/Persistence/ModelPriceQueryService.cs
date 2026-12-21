using Microsoft.EntityFrameworkCore;
using SangRental.Domain.Pricing;

namespace SangRental.Infrastructure.Persistence;

public sealed class ModelPriceQueryService(SangRentalDbContext db)
{
    /// <summary>Calculates late return using the daily rate captured for the rental.</summary>
    public async Task<decimal> CalculateLateReturnAsync(Guid modelId, decimal rentalDailyRate, TimeSpan lateDuration, CancellationToken ct = default)
    {
        var policy = await db.Set<ModelSurchargePolicy>().AsNoTracking().SingleOrDefaultAsync(x => x.VehicleModelId == modelId, ct);
        return policy is null ? LateReturnSurcharge.CalculateDefault(lateDuration, rentalDailyRate)
            : LateReturnSurcharge.Calculate(lateDuration, rentalDailyRate, policy.FirstThresholdMinutes,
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
