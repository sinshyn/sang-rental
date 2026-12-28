using System.ComponentModel.DataAnnotations;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SangRental.Infrastructure.Notifications;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Infrastructure.Security;

public sealed class CustomerPasswordResetService(CustomerIdentityDbContext db, UserManager<CustomerUser> users,
    IDataProtectionProvider protection, IConfiguration configuration, TimeProvider clock, ICustomerPasswordResetCommit commit)
{
    private readonly IDataProtector protector = protection.CreateProtector("SangRental.NotificationOutbox.v1");

    public bool IsAvailable => configuration.GetValue<bool>("Notifications:OutboxEnabled") && TryGetResetPage(out _);

    private bool TryGetResetPage(out Uri? page)
    {
        if (!Uri.TryCreate(configuration["CustomerIdentity:PasswordResetPage"], UriKind.Absolute, out page)
            || page.Scheme != Uri.UriSchemeHttps || !string.IsNullOrEmpty(page.UserInfo)
            || !string.IsNullOrEmpty(page.Query) || !string.IsNullOrEmpty(page.Fragment)
            || page.AbsolutePath != "/tai-khoan/dat-lai-mat-khau") { page = null; return false; }
        return true;
    }

    public async Task RequestAsync(string identifier, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(identifier) || identifier.Length > 256) throw new ValidationException();
        if (!IsAvailable || !TryGetResetPage(out var page)) throw new InvalidOperationException("Password reset is not configured.");
        var value = identifier.Trim();
        var user = value.Contains('@') ? await users.FindByEmailAsync(value) : await users.FindByNameAsync(value);
        // Do not add a password to Google-only accounts or expose account existence.
        if (user is null || !user.IsActive || user.TwoFactorEnabled || string.IsNullOrWhiteSpace(user.Email)
            || !await users.HasPasswordAsync(user)) return;
        var token = await users.GeneratePasswordResetTokenAsync(user);
        var encoded = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token));
        // The fragment stays in the browser and is never sent in HTTP requests or referrer headers.
        var link = $"{page!.AbsoluteUri}#user={user.Id:D}&token={encoded}";
        var message = new BrevoEmail(Guid.NewGuid(), user.Email, "Đặt lại mật khẩu SangRental",
            $"Chúng tôi nhận được yêu cầu đặt lại mật khẩu. Liên kết có hiệu lực trong 30 phút:\n{link}\n\nNếu bạn không yêu cầu, hãy bỏ qua email này.");
        var payload = protector.Protect(JsonSerializer.SerializeToUtf8Bytes(message));
        var now = clock.GetUtcNow().UtcDateTime;
        const string status = "Pending";
        await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[NotificationOutbox] ([Id], [EncryptedPayload], [Status], [Attempts], [CreatedAtUtc], [NextAttemptAtUtc]) VALUES ({message.MessageId}, {payload}, {status}, {0}, {now}, {now})", ct);
    }

    public async Task<bool> ResetAsync(Guid userId, string encodedToken, string password)
    {
        if (userId == Guid.Empty || string.IsNullOrWhiteSpace(encodedToken) || encodedToken.Length > 8192
            || string.IsNullOrEmpty(password) || password.Length > 256) return false;
        byte[] bytes;
        try { bytes = WebEncoders.Base64UrlDecode(encodedToken); }
        catch (FormatException) { return false; }
        var user = await users.FindByIdAsync(userId.ToString("D"));
        if (user is null || !user.IsActive || user.TwoFactorEnabled || !await users.HasPasswordAsync(user)) return false;
        // Identity updates the security stamp and concurrency stamp with the password hash.
        return await commit.ExecuteAsync(user.Id, async () => (await users.ResetPasswordAsync(user, Encoding.UTF8.GetString(bytes), password)).Succeeded);
    }
}

public interface ICustomerPasswordResetCommit
{
    Task<bool> ExecuteAsync(Guid userId, Func<Task<bool>> changePassword);
}

public sealed class CustomerPasswordResetCommit(CustomerIdentityDbContext db, TimeProvider clock) : ICustomerPasswordResetCommit
{
    public async Task<bool> ExecuteAsync(Guid userId, Func<Task<bool>> changePassword)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        if (!await changePassword()) return false;
        var id = Guid.NewGuid(); var now = clock.GetUtcNow().UtcDateTime; var correlation = Guid.NewGuid();
        const string actor = "customer:password-reset", type = "Customer", action = "PasswordReset";
        await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[CatalogFleetAuditEvents] ([Id], [OccurredAtUtc], [ActorReference], [EntityType], [EntityId], [ActionCode], [Reason], [CorrelationId]) VALUES ({id}, {now}, {actor}, {type}, {userId}, {action}, {null}, {correlation})");
        await transaction.CommitAsync();
        return true;
    }
}
