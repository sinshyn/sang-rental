using System.Globalization;
using System.Text;

namespace SangRental.Application.CatalogFleet;

internal static class CatalogCodeNormalizer
{
    internal static string Normalize(string name)
    {
        var result = new StringBuilder();
        foreach (var character in name.ToLowerInvariant().Normalize(NormalizationForm.FormD))
        {
            if (CharUnicodeInfo.GetUnicodeCategory(character) == UnicodeCategory.NonSpacingMark) continue;
            var value = character == 'đ' ? 'd' : character;
            if (value is >= 'a' and <= 'z' or >= '0' and <= '9') result.Append(value);
            else if (char.IsWhiteSpace(value) || value == '-') result.Append('-');
        }
        return string.Join('-', result.ToString().Split('-', StringSplitOptions.RemoveEmptyEntries));
    }
}
