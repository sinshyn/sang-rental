using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyGoogleCustomerTokenAsync()
    {
        using var rsa = RSA.Create(2048);
        using var other = RSA.Create(2048);
        var key = new RsaSecurityKey(rsa) { KeyId = "test" };
        var wrongKey = new RsaSecurityKey(other) { KeyId = "test" };
        const string csrf = "synthetic-csrf";
        const string audience = "example.apps.googleusercontent.com";
        var nonce = WebEncoders.Base64UrlEncode(SHA256.HashData(Encoding.UTF8.GetBytes(csrf)));
        string Token(string aud, string n, DateTime expiration, bool emailVerified = true) => new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = "https://accounts.google.com", Audience = aud, Expires = expiration,
            Claims = new Dictionary<string, object> { ["sub"] = "google-subject", ["email"] = "test@example.com", ["email_verified"] = emailVerified, ["nonce"] = n },
            SigningCredentials = new SigningCredentials(key, SecurityAlgorithms.RsaSha256)
        });
        async Task Check(bool expected, string token, IEnumerable<SecurityKey> keys, string requestCsrf = csrf)
        {
            var result = await GoogleIdTokenVerifier.ValidateAsync(token, requestCsrf, audience, keys);
            if ((result is not null) != expected) throw new InvalidOperationException("Unexpected Google token validation result.");
        }
        var valid = Token(audience, nonce, DateTime.UtcNow.AddMinutes(5));
        await Check(true, valid, [key]);
        await Check(false, valid, [wrongKey]);
        await Check(false, valid, [key], "different-csrf");
        await Check(false, Token("other-client", nonce, DateTime.UtcNow.AddMinutes(5)), [key]);
        await Check(false, Token(audience, nonce, DateTime.UtcNow.AddMinutes(-5)), [key]);
        await Check(false, Token(audience, nonce, DateTime.UtcNow.AddMinutes(5), false), [key]);
        Console.WriteLine("PASS Google token signature, audience, nonce, expiry and verified-email checks; no network or database.");
    }
}
