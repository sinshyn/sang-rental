using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Notifications;

namespace SangRental.Infrastructure.Security;

public sealed record GoogleIdentity(string Subject, string Email);

public sealed class GoogleIdTokenVerifier(IConfiguration configuration)
{
    private readonly ConfigurationManager<OpenIdConnectConfiguration> metadata = new(
        "https://accounts.google.com/.well-known/openid-configuration", new OpenIdConnectConfigurationRetriever());

    public async Task<GoogleIdentity?> VerifyAsync(string token, string csrf, CancellationToken ct)
    {
        var clientId = configuration["CustomerIdentity:GoogleClientId"];
        if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrEmpty(csrf) || string.IsNullOrEmpty(token) || token.Length > 12000) return null;
        try
        {
            var config = await metadata.GetConfigurationAsync(ct);
            return await ValidateAsync(token, csrf, clientId, config.SigningKeys);
        }
        catch (Exception exception) when (exception is not OperationCanceledException) { return null; }
    }

    public static async Task<GoogleIdentity?> ValidateAsync(string token, string csrf, string clientId, IEnumerable<SecurityKey> signingKeys)
    {
        try
        {
            var result = await new JsonWebTokenHandler().ValidateTokenAsync(token, new TokenValidationParameters
            {
                ValidIssuers = ["https://accounts.google.com", "accounts.google.com"],
                ValidAudience = clientId, ValidateIssuer = true, ValidateAudience = true,
                ValidateLifetime = true, RequireExpirationTime = true, RequireSignedTokens = true,
                ValidateIssuerSigningKey = true, IssuerSigningKeys = signingKeys,
                ValidAlgorithms = [SecurityAlgorithms.RsaSha256], ClockSkew = TimeSpan.FromMinutes(1)
            });
            if (!result.IsValid) return null;
            var claims = result.ClaimsIdentity;
            var subject = claims.FindFirst("sub")?.Value;
            var email = claims.FindFirst("email")?.Value;
            var nonce = claims.FindFirst("nonce")?.Value;
            var expected = WebEncoders.Base64UrlEncode(SHA256.HashData(Encoding.UTF8.GetBytes(csrf)));
            if (nonce != expected || claims.FindFirst("email_verified")?.Value != "true"
                || string.IsNullOrWhiteSpace(subject) || subject.Length > 128
                || string.IsNullOrWhiteSpace(email) || email.Length > 254 || !new EmailAddressAttribute().IsValid(email)) return null;
            return new GoogleIdentity(subject, email);
        }
        catch (Exception exception) when (exception is not OperationCanceledException) { return null; }
    }
}

public sealed class CustomerGoogleSignInService(CustomerIdentityDbContext db, UserManager<CustomerUser> users,
    CustomerSignInService signIn, GoogleIdTokenVerifier verifier, TimeProvider clock, CustomerGoogleRegistrationNotifications notifications)
{
    public async Task<string> SignInAsync(HttpContext context, string token, string? username, CancellationToken ct)
    {
        var identity = await verifier.VerifyAsync(token, context.Request.Headers["X-CSRF-TOKEN"].ToString(), ct);
        if (identity is null) return "invalid";
        var existing = await users.FindByLoginAsync("Google", identity.Subject);
        if (existing is not null) return await signIn.SignInUserAsync(context, existing) ? "signed_in" : "invalid";
        if (await users.FindByEmailAsync(identity.Email) is not null) return "email_duplicate";
        if (username is null) return "username_required";
        if (!CustomerUsername.TryNormalize(username, out var normalizedUsername)) return "username_invalid";
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
        try
        {
            var user = new CustomerUser { UserName = normalizedUsername, Email = identity.Email, EmailConfirmed = true,
                LockoutEnabled = true, CreatedAtUtc = clock.GetUtcNow().UtcDateTime };
            var created = await users.CreateAsync(user);
            if (!created.Succeeded) return created.Errors.Any(e => e.Code.Contains("Email", StringComparison.Ordinal)) ? "email_duplicate" : "username_duplicate";
            var linked = await users.AddLoginAsync(user, new UserLoginInfo("Google", identity.Subject, "Google"));
            if (!linked.Succeeded) return "invalid";
            await notifications.EnqueueAsync(user, ct);
            await transaction.CommitAsync(ct);
            return await signIn.SignInUserAsync(context, user) ? "signed_in" : "invalid";
        }
        catch (DbUpdateException exception) when (exception.InnerException is SqlException { Number: 2601 or 2627 })
        {
            return "duplicate";
        }
    }
}
