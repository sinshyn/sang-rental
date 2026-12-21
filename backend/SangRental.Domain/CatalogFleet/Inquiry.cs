namespace SangRental.Domain.CatalogFleet;

public sealed class Inquiry
{
    public Guid Id { get; set; }
    public string CustomerName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string VehicleInterest { get; set; } = "";
    public string PickupLocation { get; set; } = "";
    public string Note { get; set; } = "";
    public DateTime CreatedAtUtc { get; set; }
}
