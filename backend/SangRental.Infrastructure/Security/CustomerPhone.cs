namespace SangRental.Infrastructure.Security;

public static class CustomerPhone
{
    public static bool TryNormalize(string? value, out string normalized)
    {
        normalized = "";
        if (string.IsNullOrWhiteSpace(value) || value.Length > 25) return false;
        var trimmed = value.Trim();
        if (trimmed.Any(c => !(c is >= '0' and <= '9' or ' ' or '-' or '(' or ')' or '+')) || trimmed.Count(c => c == '+') > 1 || (trimmed.Contains('+') && !trimmed.StartsWith('+'))) return false;
        var digits = new string(trimmed.Where(c => c is >= '0' and <= '9').ToArray());
        if (digits.Length is < 8 or > 15) return false;
        if (digits.Length == 10 && digits.StartsWith('0')) digits = "84" + digits[1..];
        normalized = digits;
        return true;
    }
}
