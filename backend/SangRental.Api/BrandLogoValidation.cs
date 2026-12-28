using System.ComponentModel.DataAnnotations;
using System.Text.RegularExpressions;
using SangRental.Application.Media;

namespace SangRental.Api;

internal static class BrandLogoValidation
{
    private static readonly Regex PathPattern = new(@"\A/media/system-logo/[0-9]{4}/[0-9]{2}/[0-9]{2}/[a-f0-9]{32}\.(webp|jpg)\z", RegexOptions.CultureInvariant);

    public static async Task ValidateAsync(string? url, IMediaStorage storage, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(url)) return;
        if (!PathPattern.IsMatch(url)) throw new ValidationException();
        try { await using var image = await storage.OpenCatalogReadAsync("content/" + url["/media/system-logo/".Length..], ct); }
        catch (FileNotFoundException) { throw new ValidationException(); }
        catch (DirectoryNotFoundException) { throw new ValidationException(); }
    }
}
