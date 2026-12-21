namespace SangRental.Domain.Pricing;

public enum BookingPaymentChoice { Full, Advance }

public sealed record BookingPaymentAmounts(decimal Total, decimal DueNow, decimal DueAtPickup);

public static class BookingPaymentPlan
{
    public const decimal AdvanceAmount = 100_000m;

    public static BookingPaymentAmounts Calculate(decimal rentalAfterDiscount, decimal deliveryFee, BookingPaymentChoice choice)
    {
        if (rentalAfterDiscount < 0 || deliveryFee < 0)
            throw new ArgumentOutOfRangeException(nameof(rentalAfterDiscount));
        var total = checked(rentalAfterDiscount + deliveryFee);
        if (total < AdvanceAmount)
            throw new ArgumentOutOfRangeException(nameof(rentalAfterDiscount), "Booking total is below the supported minimum.");
        if (choice == BookingPaymentChoice.Advance && rentalAfterDiscount < AdvanceAmount)
            throw new ArgumentOutOfRangeException(nameof(rentalAfterDiscount), "Rental amount is below the required advance.");
        var dueNow = choice switch
        {
            BookingPaymentChoice.Full => total,
            BookingPaymentChoice.Advance => AdvanceAmount,
            _ => throw new ArgumentOutOfRangeException(nameof(choice))
        };
        return new(total, dueNow, total - dueNow);
    }
}
