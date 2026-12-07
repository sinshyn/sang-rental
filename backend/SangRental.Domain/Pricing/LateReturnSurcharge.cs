namespace SangRental.Domain.Pricing;

/// <summary>Calculates an undiscounted surcharge from the current daily rate at return.</summary>
public static class LateReturnSurcharge
{
    public static decimal CalculateDefault(TimeSpan lateDuration, decimal currentDailyRate)
    {
        if (currentDailyRate <= 0) throw new ArgumentOutOfRangeException(nameof(currentDailyRate));
        return currentDailyRate * RentalDurationPricing.ChargeableDaysDefault(lateDuration);
    }

    public static decimal Calculate(TimeSpan lateDuration, decimal currentDailyRate, int firstMinutes,
        decimal firstPercent, int secondMinutes, decimal secondPercent)
    {
        if (currentDailyRate <= 0) throw new ArgumentOutOfRangeException(nameof(currentDailyRate));
        var chargeableDays = RentalDurationPricing.ChargeableDays(lateDuration, firstMinutes, firstPercent,
            secondMinutes, secondPercent);
        return currentDailyRate * chargeableDays;
    }
}
