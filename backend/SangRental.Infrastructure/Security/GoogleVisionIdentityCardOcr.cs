using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Google.Apis.Auth.OAuth2;
using SangRental.Application.CustomerIdentity;

namespace SangRental.Infrastructure.Security;

public sealed class GoogleVisionIdentityCardOcr(HttpClient http) : IIdentityCardOcr
{
    public async Task<IdentityCardFields> RecognizeAsync(byte[] image, CancellationToken ct)
    {
        var credential = (await GoogleCredential.GetApplicationDefaultAsync(ct)).CreateScoped("https://www.googleapis.com/auth/cloud-platform");
        var token = await credential.UnderlyingCredential.GetAccessTokenForRequestAsync(cancellationToken: ct);
        using var request = new HttpRequestMessage(HttpMethod.Post, "https://vision.googleapis.com/v1/images:annotate");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        request.Content = JsonContent.Create(new { requests = new[] { new { image = new { content = Convert.ToBase64String(image) }, features = new[] { new { type = "DOCUMENT_TEXT_DETECTION", maxResults = 1 } } } } });
        using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
        response.EnsureSuccessStatusCode();
        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        using var buffer = new MemoryStream();
        var block = new byte[8192];
        int count;
        while ((count = await stream.ReadAsync(block, ct)) != 0)
        {
            if (buffer.Length + count > 2 * 1024 * 1024) throw new InvalidDataException("OCR response too large.");
            buffer.Write(block, 0, count);
        }
        using var json = JsonDocument.Parse(buffer.ToArray());
        if (!json.RootElement.TryGetProperty("responses", out var responses) || responses.ValueKind != JsonValueKind.Array || responses.GetArrayLength() != 1) throw new InvalidDataException("Invalid OCR response.");
        var item = responses[0];
        if (item.TryGetProperty("error", out _)) throw new InvalidDataException("OCR provider error.");
        var text = item.TryGetProperty("fullTextAnnotation", out var annotation) && annotation.TryGetProperty("text", out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;
        return IdentityCardTextParser.Parse(text ?? "");
    }
}
