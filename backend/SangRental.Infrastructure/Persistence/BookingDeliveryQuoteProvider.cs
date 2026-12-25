using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Maps;

namespace SangRental.Infrastructure.Persistence;

/// <summary>Uses configured pickup delivery bands; the customer's return location adds no delivery charge.</summary>
public sealed class BookingDeliveryQuoteProvider(SangRentalDbContext db, GoogleRoutesDistanceService routes, GoogleMapLocationResolver resolver,
    IConfiguration configuration) : IBookingDeliveryQuoteProvider
{
    public async Task<BookingDeliveryQuote?> QuoteAsync(string pickupLocation, string returnLocation, CancellationToken ct)
    {
        var settings = await db.Set<SystemSettings>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == 1, ct);
        if (settings is null || string.IsNullOrWhiteSpace(settings.Address)) return null;
        var store = settings.Address.Trim();
        var locations = await db.Set<BookingLocationSettings>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == 1, ct);
        BookingLocation? location;
        try { location = (locations is null ? BookingLocationPolicy.Defaults.Select(x => new BookingLocation(x, 0)) : BookingLocationPolicy.Read(locations.LocationsJson)).SingleOrDefault(x => string.Equals(x.Name, pickupLocation.Trim(), StringComparison.OrdinalIgnoreCase)); }
        catch (Exception ex) when (ex is JsonException or InvalidOperationException) { return null; }
        if (location is not null)
        {
            if (location.Fee < 0 || location.Fee > 100000000 || decimal.Truncate(location.Fee) != location.Fee) return null;
            return new BookingDeliveryQuote(location.Fee, JsonSerializer.Serialize(new { type = "suggested_location", location = location.Name, fee = location.Fee, returnFee = 0 }), settings.RowVersion, null, false, true, locations?.RowVersion);
        }
        if (string.Equals(store, pickupLocation.Trim(), StringComparison.OrdinalIgnoreCase))
            return new BookingDeliveryQuote(0, JsonSerializer.Serialize(new { type = "store_pickup", returnFee = 0 }), settings.RowVersion, null, false, true, locations?.RowVersion);
        var stored = await db.Set<DeliveryFeeSettings>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == 1, ct);
        DeliveryFeeBand[]? bands;
        try { bands = stored is null ? [new(10000, 0), new(null, 20000)] : JsonSerializer.Deserialize<DeliveryFeeBand[]>(stored.BandsJson); }
        catch (JsonException) { return null; }
        if (bands is null) return null;
        var key = configuration["GoogleRoutes:ApiKey"];
        if (string.IsNullOrWhiteSpace(key)) return null;
        var origin = await resolver.ResolveAsync(store, ct);
        var destination = await resolver.ResolveAsync(pickupLocation, ct);
        if (origin is null || destination is null) return null;
        var quote = await new DeliveryDistanceQuoteService(routes).QuoteAsync(origin, destination, key, bands, ct);
        return quote is null ? null : new BookingDeliveryQuote(quote.Fee, quote.PolicySnapshotJson, settings.RowVersion, stored?.RowVersion, true, true, locations?.RowVersion);
    }
}
