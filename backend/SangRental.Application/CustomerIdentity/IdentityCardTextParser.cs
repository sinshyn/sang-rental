using System.Text.RegularExpressions;

namespace SangRental.Application.CustomerIdentity;

public sealed record IdentityCardFields(string? FullName, string? IdentityNumber);

public static partial class IdentityCardTextParser
{
    // OCR is advisory: do not guess a name or identifier from unrelated lines.
    public static IdentityCardFields Parse(string text)
    {
        if (string.IsNullOrWhiteSpace(text) || text.Length > 100_000) return new(null, null);
        var lines = text.Split('\n').Select(x => x.Trim()).Where(x => x.Length > 0).ToArray();
        string? name = null, number = null;
        for (var i = 0; i < lines.Length; i++)
        {
            var line = lines[i];
            if (number is null && NumberLabel().IsMatch(line))
            {
                var candidate = NumberValue().Match(line);
                if (!candidate.Success && i + 1 < lines.Length) candidate = NumberValue().Match(lines[i + 1]);
                if (candidate.Success) number = candidate.Value;
            }
            if (name is null && NameLabel().IsMatch(line))
            {
                var separator = line.LastIndexOf(':');
                var candidate = separator >= 0 ? line[(separator + 1)..].Trim() : "";
                if (candidate.Length == 0 && i + 1 < lines.Length) candidate = lines[i + 1];
                if (candidate.Length is >= 3 and <= 200 && !OtherLabel().IsMatch(candidate) && candidate.Any(char.IsLetter) && !candidate.Any(char.IsDigit)) name = candidate;
            }
        }
        return new(name, number);
    }

    [GeneratedRegex(@"(?:^|\s)(?:số|so|no\.?)(?=\s|/|:|\.|$)", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex NumberLabel();
    [GeneratedRegex(@"(?<!\d)(?:\d{12}|\d{9})(?!\d)", RegexOptions.CultureInvariant)]
    private static partial Regex NumberValue();
    [GeneratedRegex(@"(?:họ\s*và\s*tên|ho\s*va\s*ten|full\s*name)", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex NameLabel();
    [GeneratedRegex(@"(?:ngày|sinh|birth|sex|giới|quốc|tịch|citizen|identity)", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
    private static partial Regex OtherLabel();
}
