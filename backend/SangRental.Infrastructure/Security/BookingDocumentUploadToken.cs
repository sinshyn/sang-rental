using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.WebUtilities;

namespace SangRental.Infrastructure.Security;

/// <summary>Short-lived bearer capability, issued only with a matching booking request.</summary>
public sealed class BookingDocumentUploadToken(IDataProtectionProvider protection, TimeProvider clock)
{
    private readonly IDataProtector protector = protection.CreateProtector("SangRental.BookingDocumentUpload.v1");
    private sealed record Payload(Guid BookingId, DateTimeOffset ExpiresAt);

    public string Issue(Guid bookingId, DateTimeOffset expiresAt)
    {
        if (bookingId == Guid.Empty || expiresAt <= clock.GetUtcNow()) throw new ArgumentException("Invalid upload capability.");
        return WebEncoders.Base64UrlEncode(protector.Protect(JsonSerializer.SerializeToUtf8Bytes(new Payload(bookingId, expiresAt.ToUniversalTime()))));
    }

    public bool IsValid(string? token, Guid bookingId)
    {
        if (string.IsNullOrEmpty(token) || token.Length > 2048 || bookingId == Guid.Empty) return false;
        try
        {
            var payload = JsonSerializer.Deserialize<Payload>(protector.Unprotect(WebEncoders.Base64UrlDecode(token)));
            return payload is not null && payload.BookingId == bookingId && payload.ExpiresAt > clock.GetUtcNow();
        }
        catch (Exception e) when (e is CryptographicException or FormatException or JsonException or ArgumentException) { return false; }
    }
}
