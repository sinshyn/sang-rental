namespace SangRental.Domain.Pricing;

/// <summary>Converts an elapsed duration to full days and a configurable fractional-day surcharge.</summary>
public static class RentalDurationPricing
{
    /// <summary>Without custom thresholds every positive remainder counts as a full day.</summary>
    public static decimal ChargeableDaysDefault(TimeSpan duration)
    {
        if (duration < TimeSpan.Zero) throw new ArgumentOutOfRangeException(nameof(duration));
        return duration.Ticks / TimeSpan.TicksPerDay + (duration.Ticks % TimeSpan.TicksPerDay > 0 ? 1m : 0m);
    }

    /// <summary>For a rental quote the minimum charge is one day; a late-return surcharge has no minimum.</summary>
    public static decimal RentalChargeableDays(TimeSpan duration, int halfDayThresholdMinutes,
        decimal halfDayPercent, int fullDayThresholdMinutes, decimal fullDayPercent)
    {
        if (duration <= TimeSpan.Zero) throw new ArgumentOutOfRangeException(nameof(duration));
        return Math.Max(1m, ChargeableDays(duration, halfDayThresholdMinutes, halfDayPercent,
            fullDayThresholdMinutes, fullDayPercent));
    }

    public static decimal ChargeableDays(TimeSpan duration, int halfDayThresholdMinutes,
        decimal halfDayPercent, int fullDayThresholdMinutes, decimal fullDayPercent)
    {
        if (duration < TimeSpan.Zero) throw new ArgumentOutOfRangeException(nameof(duration));
        if (halfDayThresholdMinutes <= 0 || fullDayThresholdMinutes <= halfDayThresholdMinutes || fullDayThresholdMinutes >= 24 * 60)
            throw new ArgumentOutOfRangeException(nameof(halfDayThresholdMinutes));
        if (halfDayPercent < 0 || halfDayPercent > 100 || fullDayPercent < halfDayPercent || fullDayPercent > 100)
            throw new ArgumentOutOfRangeException(nameof(halfDayPercent));

        var fullDays = duration.Ticks / TimeSpan.TicksPerDay;
        var remainder = duration.Ticks % TimeSpan.TicksPerDay;
        var percent = remainder >= fullDayThresholdMinutes * TimeSpan.TicksPerMinute ? fullDayPercent
            : remainder >= halfDayThresholdMinutes * TimeSpan.TicksPerMinute ? halfDayPercent : 0m;
        return fullDays + percent / 100m;
    }
}
