using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Infrastructure.Notifications;

/// <summary>Stores registration messages in the customer's existing transaction.</summary>
public sealed class CustomerGoogleRegistrationNotifications(CustomerIdentityDbContext db, IDataProtectionProvider protection,
    IConfiguration configuration, IHostEnvironment environment, DevelopmentBrevoSecretStore developmentSecrets,
    TimeProvider clock, ILogger<CustomerGoogleRegistrationNotifications> logger)
{
    private readonly IDataProtector protector = protection.CreateProtector("SangRental.NotificationOutbox.v1");

    public async Task EnqueueAsync(CustomerUser user, CancellationToken ct)
    {
        var adminEmail = configuration["Notifications:AdminEmail"]?.Trim();
        if (string.IsNullOrWhiteSpace(adminEmail))
        {
            adminEmail = configuration["Brevo:SenderEmail"]?.Trim();
            if (environment.IsDevelopment())
            {
                try
                {
                    var sender = await developmentSecrets.ReadSenderAsync(ct);
                    if (!string.IsNullOrWhiteSpace(sender.Email)) adminEmail = sender.Email.Trim();
                }
                catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or JsonException or InvalidOperationException)
                {
                    logger.LogWarning("Unable to read the registration notification recipient settings.");
                }
            }
        }
        var messages = CreateMessages(user.UserName!, user.Email!, adminEmail);
        if (messages.Count == 1) logger.LogWarning("Admin registration notification recipient is not configured.");
        foreach (var message in messages)
        {
            var payload = protector.Protect(JsonSerializer.SerializeToUtf8Bytes(message));
            var now = clock.GetUtcNow().UtcDateTime;
            var status = "Pending";
            await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[NotificationOutbox] ([Id], [EncryptedPayload], [Status], [Attempts], [CreatedAtUtc], [NextAttemptAtUtc]) VALUES ({message.MessageId}, {payload}, {status}, {0}, {now}, {now})", ct);
        }
    }

    public static IReadOnlyList<BrevoEmail> CreateMessages(string username, string email, string? adminEmail)
    {
        var messages = new List<BrevoEmail>
        {
            new(Guid.NewGuid(), email, "SangRental - Đăng ký tài khoản thành công",
                $"Bạn đã tạo tài khoản SangRental bằng Google thành công.\nTên đăng nhập: {username}\nBạn có thể tiếp tục đăng nhập bằng tài khoản Google đã liên kết.")
        };
        if (!string.IsNullOrWhiteSpace(adminEmail) && adminEmail.Length <= 254 && new EmailAddressAttribute().IsValid(adminEmail))
            messages.Add(new BrevoEmail(Guid.NewGuid(), adminEmail, "SangRental - Có tài khoản khách hàng mới",
                $"Một khách hàng vừa đăng ký tài khoản bằng Google.\nTên đăng nhập: {username}\nVui lòng đăng nhập trang quản trị để xem chi tiết."));
        return messages;
    }
}
