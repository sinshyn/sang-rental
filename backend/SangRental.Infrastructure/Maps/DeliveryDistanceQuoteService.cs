using System.Text.Json;
using SangRental.Domain.Pricing;

namespace SangRental.Infrastructure.Maps;

public sealed record DeliveryDistanceQuote(long DistanceMeters, decimal Fee, string PolicySnapshotJson);

/// <summary>Calculates a quote using an explicitly supplied, server-controlled policy.</summary>
public sealed class DeliveryDistanceQuoteService(GoogleRoutesDistanceService routes)
{
    public async Task<DeliveryDistanceQuote?> QuoteAsync(string origin, string destination, string apiKey,
        IReadOnlyList<DeliveryFeeBand> bands, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(bands);
        // Validate the whole policy even if the route provider is unavailable.
        try { _ = DeliveryFeePolicy.Calculate(0, bands); }
        catch (ArgumentException) { return null; }
        if (bands.Any(b => decimal.Round(b.Fee, 2) != b.Fee)) return null;
        var distance = await routes.GetDistanceMetersAsync(origin, destination, apiKey, ct);
        if (distance is null) return null;
        var fee = DeliveryFeePolicy.Calculate(distance.Value, bands);
        return new DeliveryDistanceQuote(distance.Value, fee,
            JsonSerializer.Serialize(new { distanceMeters = distance.Value, bands }));
    }
}
