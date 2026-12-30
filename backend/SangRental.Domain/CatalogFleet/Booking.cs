namespace SangRental.Domain.CatalogFleet;

/// <summary>Customer and financial snapshot created together with an inventory hold.</summary>
public sealed class Booking
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid HoldId { get; set; }
    public Guid? CustomerId { get; set; }
    public byte[] RequestFingerprint { get; set; } = null!;
    public string PaymentReference { get; set; } = null!;
    public string CustomerName { get; set; } = null!;
    public string Phone { get; set; } = null!;
    public string? Email { get; set; }
    public byte[]? ProtectedIdentityNumber { get; set; }
    public string? CustomerNote { get; set; }
    public string? VatCompanyName { get; set; }
    public string? VatTaxCode { get; set; }
    public string? VatEmail { get; set; }
    public string? VatAddress { get; set; }
    public DateOnly? DateOfBirth { get; set; }
    public string PickupLocation { get; set; } = null!;
    public string ReturnLocation { get; set; } = null!;
    public decimal DailyRate { get; set; }
    public decimal ChargeableDays { get; set; }
    public decimal RentalAmount { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal DeliveryFee { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal DueNow { get; set; }
    public decimal DueAtPickup { get; set; }
    public string PaymentChoice { get; set; } = null!;
    public string VoucherSnapshotJson { get; set; } = "[]";
    public string DeliveryPolicySnapshotJson { get; set; } = "{}";
    public DateTime CreatedAtUtc { get; set; }
}
