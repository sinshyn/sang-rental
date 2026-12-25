namespace SangRental.Infrastructure.Security;

public static class CustomerUsername
{
    public static bool TryNormalize(string? value, out string normalized)
    {
        normalized = "";
        if (string.IsNullOrEmpty(value) || value.Length > 256) return false;
        foreach (var character in value)
            if (character is not (>= 'a' and <= 'z') and not (>= 'A' and <= 'Z') and not (>= '0' and <= '9'))
                return false;
        normalized = value.ToLowerInvariant();
        return true;
    }
}
