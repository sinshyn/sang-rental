namespace SangRental.Domain.CatalogFleet;

public sealed class BookingLocationSettings
{
    public int Id { get; set; } = 1;
    public string LocationsJson { get; set; } = "[]";
    public byte[] RowVersion { get; set; } = null!;
}
