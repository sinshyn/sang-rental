namespace SangRental.Domain.CatalogFleet;

public sealed class SystemSettings
{
    public int Id { get; set; } = 1;
    public string CompanyName { get; set; } = "";
    public string LogoUrl { get; set; } = "";
    public string FacebookUrl { get; set; } = "";
    public string YoutubeUrl { get; set; } = "";
    public string InstagramUrl { get; set; } = "";
    public string Hotline { get; set; } = "";
    public string ZaloUrl { get; set; } = "";
    public string Email { get; set; } = "";
    public string OpeningHours { get; set; } = "";
    public string Address { get; set; } = "";
    public string DisplayAddress { get; set; } = "";
    public byte[] RowVersion { get; set; } = [];
}
