using System.Globalization;

namespace SangRental.Application.CatalogFleet;

public static class BrandName
{
    public static string Format(string name)
    {
        var value = name.Trim().Normalize();
        if (value.Length == 0) return value;
        var first = StringInfo.GetNextTextElement(value);
        return first.ToUpperInvariant() + value[first.Length..];
    }
}
