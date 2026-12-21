namespace SangRental.Domain.CatalogFleet;

/// <summary>Half-open reservation window, including the buffer captured when the hold was made.</summary>
public readonly record struct RentalTimeWindow
{
    public DateTimeOffset StartUtc { get; }
    public DateTimeOffset EndUtc { get; }

    private RentalTimeWindow(DateTimeOffset startUtc, DateTimeOffset endUtc)
    {
        StartUtc = startUtc;
        EndUtc = endUtc;
    }

    public static RentalTimeWindow Create(DateTimeOffset pickup, DateTimeOffset dropoff, int beforeMinutes, int afterMinutes)
    {
        if (dropoff <= pickup) throw new ArgumentException("Drop-off must follow pickup.");
        if (beforeMinutes < 0) throw new ArgumentOutOfRangeException(nameof(beforeMinutes));
        if (afterMinutes < 0) throw new ArgumentOutOfRangeException(nameof(afterMinutes));
        return new RentalTimeWindow(pickup.ToUniversalTime().AddMinutes(-beforeMinutes), dropoff.ToUniversalTime().AddMinutes(afterMinutes));
    }

    public bool Overlaps(RentalTimeWindow other) => StartUtc < other.EndUtc && other.StartUtc < EndUtc;
}
