using System.Globalization;
using System.Text.RegularExpressions;

namespace SangRental.Infrastructure.Maps;

/// <summary>Resolves only Google Maps sharing links without following redirects automatically.</summary>
public sealed class GoogleMapLocationResolver(HttpClient client)
{
    public async Task<string?> ResolveAsync(string value, CancellationToken ct)
    {
        var input = value.Trim();
        if (!Uri.TryCreate(input, UriKind.Absolute, out var uri)) return input.Length is > 0 and <= 500 ? input : null;
        if (!Allowed(uri)) return null;
        if (uri.Host == "maps.app.goo.gl")
        {
            try
            {
                using var request = new HttpRequestMessage(HttpMethod.Head, uri);
                using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
                if ((int)response.StatusCode is < 300 or >= 400 || response.Headers.Location is null
                    || !response.Headers.Location.IsAbsoluteUri || !Allowed(response.Headers.Location)
                    || response.Headers.Location.Host == "maps.app.goo.gl") return null;
                uri = response.Headers.Location;
            }
            catch (HttpRequestException) { return null; }
            catch (OperationCanceledException) when (!ct.IsCancellationRequested) { return null; }
        }
        var match = Regex.Match(uri.AbsoluteUri, @"!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)", RegexOptions.CultureInvariant);
        if (!match.Success) match = Regex.Match(uri.AbsoluteUri, @"@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)", RegexOptions.CultureInvariant);
        if (match.Success && double.TryParse(match.Groups[1].Value, CultureInfo.InvariantCulture, out var lat)
            && double.TryParse(match.Groups[2].Value, CultureInfo.InvariantCulture, out var lng)
            && Math.Abs(lat) <= 90 && Math.Abs(lng) <= 180)
            return $"{match.Groups[1].Value},{match.Groups[2].Value}";
        foreach (var part in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var pair = part.Split('=', 2);
            if (pair.Length == 2 && pair[0] is "q" or "query")
            {
                var query = Uri.UnescapeDataString(pair[1].Replace('+', ' '));
                if (query.Length is > 0 and <= 500) return query;
            }
        }
        var place = Regex.Match(uri.AbsolutePath, @"^/maps/place/([^/]+)", RegexOptions.CultureInvariant);
        if (!place.Success) return null;
        var name = Uri.UnescapeDataString(place.Groups[1].Value).Replace('+', ' ');
        return name.Length is > 0 and <= 500 ? name : null;
    }

    private static bool Allowed(Uri uri) => uri.Scheme == Uri.UriSchemeHttps && uri.IsDefaultPort && uri.UserInfo.Length == 0
        && (uri.Host == "maps.app.goo.gl" && Regex.IsMatch(uri.AbsolutePath, @"\A/[A-Za-z0-9_-]{4,100}/?\z", RegexOptions.CultureInvariant)
            || uri.Host is "www.google.com" or "maps.google.com" or "google.com" && uri.AbsolutePath.StartsWith("/maps", StringComparison.Ordinal));
}
