namespace SangRental.Domain.Pricing;

/// <summary>Calculates the combined discount against the undiscounted rental amount.</summary>
public static class VoucherDiscount
{
    public static decimal Calculate(decimal rentalAmount, IEnumerable<decimal> percentages)
    {
        if (rentalAmount < 0) throw new ArgumentOutOfRangeException(nameof(rentalAmount));
        ArgumentNullException.ThrowIfNull(percentages);
        decimal total = 0;
        foreach (var percentage in percentages)
        {
            if (percentage < 0 || percentage > 100) throw new ArgumentOutOfRangeException(nameof(percentages));
            total = Math.Min(100m, total + percentage);
        }
        return rentalAmount * total / 100m;
    }
}
