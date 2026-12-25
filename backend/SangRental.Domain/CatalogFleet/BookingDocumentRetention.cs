namespace SangRental.Domain.CatalogFleet;

/// <summary>Retention is anchored to an actual terminal event, never to the planned return time.</summary>
public static class BookingDocumentRetention
{
    public const int RetentionDays = 60;

    public static DateTimeOffset? DeleteAfter(DateTimeOffset? returnedAt, DateTimeOffset? cancelledAt,
        DateTimeOffset? expiredAt)
    {
        // At most one terminal event is valid. Refuse to guess if inconsistent data is supplied.
        var events = new[] { returnedAt, cancelledAt, expiredAt }.Where(value => value.HasValue).ToArray();
        if (events.Length > 1) throw new InvalidOperationException("A booking cannot have multiple terminal retention events.");
        return events.Length == 0 ? null : events[0]!.Value.ToUniversalTime().AddDays(RetentionDays);
    }
}
