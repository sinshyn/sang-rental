namespace SangRental.Domain.Pricing;

/// <summary>Calculates an undiscounted surcharge from the daily rate captured for the rental.</summary>
public static class LateReturnSurcharge
{
    public static decimal CalculateDefault(TimeSpan lateDuration, decimal rentalDailyRate)
    {
        if (rentalDailyRate <= 0) throw new ArgumentOutOfRangeException(nameof(rentalDailyRate));
        return rentalDailyRate * RentalDurationPricing.ChargeableDaysDefault(lateDuration);
    }

    public static decimal Calculate(TimeSpan lateDuration, decimal rentalDailyRate, int firstMinutes,
        decimal firstPercent, int secondMinutes, decimal secondPercent)
    {
        if (rentalDailyRate <= 0) throw new ArgumentOutOfRangeException(nameof(rentalDailyRate));
        var chargeableDays = RentalDurationPricing.ChargeableDays(lateDuration, firstMinutes, firstPercent,
            secondMinutes, secondPercent);
        return rentalDailyRate * chargeableDays;
    }
}
