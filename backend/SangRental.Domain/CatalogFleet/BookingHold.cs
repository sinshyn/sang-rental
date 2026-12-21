namespace SangRental.Domain.CatalogFleet;

/// <summary>A temporary inventory reservation, or a confirmed allocation after payment.</summary>
public sealed class BookingHold
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid VehicleModelId { get; set; }
    public Guid PhysicalVehicleId { get; set; }
    public DateTime PickupUtc { get; set; }
    public DateTime ReturnUtc { get; set; }
    public DateTime ReservedStartUtc { get; set; }
    public DateTime ReservedEndUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime ExpiresAtUtc { get; set; }
    public string Status { get; set; } = "Held";
}
