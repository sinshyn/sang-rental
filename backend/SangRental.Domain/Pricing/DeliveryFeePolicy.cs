namespace SangRental.Domain.Pricing;

/// <summary>A distance band applies up to and including its limit; a null limit is the final band.</summary>
public sealed record DeliveryFeeBand(long? MaximumDistanceMeters, decimal Fee);

public static class DeliveryFeePolicy
{
    public static decimal Calculate(long distanceMeters, IReadOnlyList<DeliveryFeeBand> bands)
    {
        ArgumentNullException.ThrowIfNull(bands);
        if (distanceMeters < 0) throw new ArgumentOutOfRangeException(nameof(distanceMeters));
        if (bands.Count == 0) throw new ArgumentException("At least one distance band is required.", nameof(bands));

        long previous = -1;
        for (var i = 0; i < bands.Count; i++)
        {
            var band = bands[i] ?? throw new ArgumentException("Invalid distance band.", nameof(bands));
            if (band.Fee < 0 || (band.MaximumDistanceMeters is null) != (i == bands.Count - 1))
                throw new ArgumentException("Invalid distance band.", nameof(bands));
            if (band.MaximumDistanceMeters is { } limit)
            {
                if (limit <= previous) throw new ArgumentException("Distance bands must be strictly increasing.", nameof(bands));
                previous = limit;
            }
        }

        return bands.First(band => band.MaximumDistanceMeters is null || distanceMeters <= band.MaximumDistanceMeters.Value).Fee;
    }
}
