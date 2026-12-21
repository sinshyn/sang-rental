using System.Net.Http.Json;
using System.Text.Json;
using System.Globalization;
using System.Text.RegularExpressions;

namespace SangRental.Infrastructure.Maps;

/// <summary>Queries road distance from Google Routes; callers must handle unavailable results without guessing a fee.</summary>
public sealed class GoogleRoutesDistanceService(HttpClient client)
{
    public async Task<long?> GetDistanceMetersAsync(string origin, string destination, string apiKey, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(origin) || origin.Length > 500 || string.IsNullOrWhiteSpace(destination)
            || destination.Length > 500 || string.IsNullOrWhiteSpace(apiKey)) return null;
        using var request = new HttpRequestMessage(HttpMethod.Post, "https://routes.googleapis.com/directions/v2:computeRoutes");
        request.Headers.TryAddWithoutValidation("X-Goog-Api-Key", apiKey);
        request.Headers.Add("X-Goog-FieldMask", "routes.distanceMeters");
        static object Waypoint(string value)
        {
            var match = Regex.Match(value, @"\A(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)\z", RegexOptions.CultureInvariant);
            if (match.Success && double.TryParse(match.Groups[1].Value, CultureInfo.InvariantCulture, out var lat)
                && double.TryParse(match.Groups[2].Value, CultureInfo.InvariantCulture, out var lng)
                && Math.Abs(lat) <= 90 && Math.Abs(lng) <= 180)
                return new { location = new { latLng = new { latitude = lat, longitude = lng } } };
            return new { address = value };
        }
        request.Content = JsonContent.Create(new { origin = Waypoint(origin), destination = Waypoint(destination), travelMode = "DRIVE" });
        try
        {
            using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
            if (!response.IsSuccessStatusCode) return null;
            using var json = await JsonDocument.ParseAsync(await response.Content.ReadAsStreamAsync(ct), cancellationToken: ct);
            if (json.RootElement.ValueKind != JsonValueKind.Object || !json.RootElement.TryGetProperty("routes", out var routes) || routes.ValueKind != JsonValueKind.Array || routes.GetArrayLength() == 0
                || routes[0].ValueKind != JsonValueKind.Object || !routes[0].TryGetProperty("distanceMeters", out var distance)
                || distance.ValueKind != JsonValueKind.Number || !distance.TryGetInt64(out var meters) || meters < 0) return null;
            return meters;
        }
        catch (HttpRequestException) { return null; }
        catch (JsonException) { return null; }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested) { return null; }
    }
}
