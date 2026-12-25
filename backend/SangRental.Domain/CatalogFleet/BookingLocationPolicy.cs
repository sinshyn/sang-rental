using System.Text.Json;

namespace SangRental.Domain.CatalogFleet;

public sealed record BookingLocation(string Name, decimal Fee);

public static class BookingLocationPolicy
{
    public static readonly string[] Defaults = ["Sân bay quốc tế Đà Nẵng, Đà Nẵng", "Ga Đà Nẵng, Đà Nẵng", "Bến xe trung tâm Đà Nẵng, Đà Nẵng", "Cầu Rồng, Đà Nẵng", "Cầu Sông Hàn, Đà Nẵng", "Cầu Trần Thị Lý, Đà Nẵng", "Chợ Hàn, Đà Nẵng", "Chợ Cồn, Đà Nẵng", "Bãi biển Mỹ Khê, Đà Nẵng", "Công viên Biển Đông, Đà Nẵng", "Bảo tàng Điêu khắc Chăm Đà Nẵng"];
    public static BookingLocation[] Read(string json)
    {
        using var document = JsonDocument.Parse(json);
        return document.RootElement.EnumerateArray().Select(item => item.ValueKind == JsonValueKind.String
            ? new BookingLocation(item.GetString()!, 0)
            : JsonSerializer.Deserialize<BookingLocation>(item.GetRawText(), new JsonSerializerOptions { PropertyNameCaseInsensitive = true })
                ?? throw new JsonException()).ToArray();
    }
}
