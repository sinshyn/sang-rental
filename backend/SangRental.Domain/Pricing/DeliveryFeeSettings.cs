namespace SangRental.Domain.Pricing;

public sealed class DeliveryFeeSettings
{
    public int Id { get; set; } = 1;
    public string BandsJson { get; set; } = null!;
    public byte[] RowVersion { get; set; } = null!;
}
