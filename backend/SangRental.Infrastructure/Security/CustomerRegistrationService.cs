using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using SangRental.Infrastructure.Notifications;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Infrastructure.Security;

/// <summary>Creates the identity and encrypted notification in a single database transaction.</summary>
public sealed class CustomerRegistrationService(CustomerIdentityDbContext db, UserManager<CustomerUser> users,
    IDataProtectionProvider protection, TimeProvider clock)
{
    private readonly IDataProtector protector = protection.CreateProtector("SangRental.NotificationOutbox.v1");

    public async Task<IdentityResult> RegisterAsync(string username, string email, string password,
        Uri confirmationPage, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(username) || username.Length > 256 || string.IsNullOrWhiteSpace(email)
            || email.Length > 254 || !new EmailAddressAttribute().IsValid(email) || string.IsNullOrEmpty(password)
            || password.Length > 256 || !confirmationPage.IsAbsoluteUri || confirmationPage.Scheme != Uri.UriSchemeHttps
            || !string.IsNullOrEmpty(confirmationPage.Query) || !string.IsNullOrEmpty(confirmationPage.Fragment)
            || !string.IsNullOrEmpty(confirmationPage.UserInfo)) throw new ValidationException();

        var user = new CustomerUser { UserName = username.Trim(), Email = email.Trim(), LockoutEnabled = true };
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
        var created = await users.CreateAsync(user, password);
        if (!created.Succeeded) return created;

        var token = await users.GenerateEmailConfirmationTokenAsync(user);
        var encoded = WebEncoders.Base64UrlEncode(System.Text.Encoding.UTF8.GetBytes(token));
        var link = QueryHelpers.AddQueryString(confirmationPage.AbsoluteUri, new Dictionary<string, string?>
        {
            ["userId"] = user.Id.ToString("D"), ["token"] = encoded
        });
        var message = new BrevoEmail(Guid.NewGuid(), user.Email!, "Xác nhận địa chỉ email SangRental",
            $"Vui lòng xác nhận địa chỉ email của bạn bằng liên kết sau:\n{link}");
        var payload = protector.Protect(JsonSerializer.SerializeToUtf8Bytes(message));
        var now = clock.GetUtcNow().UtcDateTime;
        var status = "Pending";
        // Use the same context and transaction as Identity; never persist the confirmation link in plaintext.
        await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[NotificationOutbox] ([Id], [EncryptedPayload], [Status], [Attempts], [CreatedAtUtc], [NextAttemptAtUtc]) VALUES ({message.MessageId}, {payload}, {status}, {0}, {now}, {now})", ct);
        await transaction.CommitAsync(ct);
        return IdentityResult.Success;
    }

    public async Task<bool> ConfirmEmailAsync(Guid userId, string encodedToken)
    {
        if (userId == Guid.Empty || string.IsNullOrEmpty(encodedToken) || encodedToken.Length > 8192) return false;
        byte[] tokenBytes;
        try { tokenBytes = WebEncoders.Base64UrlDecode(encodedToken); }
        catch (FormatException) { return false; }
        var user = await users.FindByIdAsync(userId.ToString("D"));
        if (user is null) return false;
        var token = System.Text.Encoding.UTF8.GetString(tokenBytes);
        var result = await users.ConfirmEmailAsync(user, token);
        return result.Succeeded;
    }
}
