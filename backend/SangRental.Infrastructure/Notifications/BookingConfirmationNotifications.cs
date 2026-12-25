using System.ComponentModel.DataAnnotations;
using System.Globalization;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Security;

namespace SangRental.Infrastructure.Notifications;

/// <summary>Queues messages in the transaction that confirms the booking.</summary>
public sealed class BookingConfirmationNotifications(NotificationOutboxService outbox, IConfiguration configuration,
    IHostEnvironment environment, DevelopmentBrevoSecretStore developmentSecrets, ILogger<BookingConfirmationNotifications>? logger = null)
{
    public async Task EnqueueAsync(Booking booking, decimal verifiedAmount, CancellationToken ct)
    {
        if (!configuration.GetValue<bool>("Notifications:BookingEmailsEnabled")) return;

        var adminEmail = configuration["Brevo:SenderEmail"]?.Trim();
        if (environment.IsDevelopment())
        {
            try
            {
                var configuredSender = await developmentSecrets.ReadSenderAsync(ct);
                if (!string.IsNullOrWhiteSpace(configuredSender.Email)) adminEmail = configuredSender.Email.Trim();
            }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or System.Text.Json.JsonException or InvalidOperationException)
            {
                logger?.LogWarning("Unable to read notification sender settings for the admin booking email.");
            }
        }
        var validEmail = new EmailAddressAttribute();
        if (!string.IsNullOrWhiteSpace(adminEmail) && adminEmail.Length <= 254 && validEmail.IsValid(adminEmail))
            outbox.Enqueue(new BrevoEmail(Guid.NewGuid(), adminEmail, $"SangRental - Đơn đặt xe mới {booking.PaymentReference}",
                $"Đơn đặt xe {booking.PaymentReference} đã được xác nhận.\nSố tiền đã xác nhận: {FormatAmount(verifiedAmount)}.\nVui lòng đăng nhập trang quản trị để xem chi tiết."));
        else logger?.LogWarning("Admin booking notification recipient is not configured.");

        var customerEmail = booking.Email?.Trim();
        if (!string.IsNullOrWhiteSpace(customerEmail) && customerEmail.Length <= 254 && validEmail.IsValid(customerEmail))
            outbox.Enqueue(new BrevoEmail(Guid.NewGuid(), customerEmail, $"SangRental - Xác nhận thanh toán đơn {booking.PaymentReference}",
                $"SangRental đã ghi nhận thanh toán {FormatAmount(verifiedAmount)} cho đơn {booking.PaymentReference}.\nTổng tiền thuê theo đơn: {FormatAmount(booking.TotalAmount)}.\nCảm ơn bạn đã đặt xe tại SangRental."));
    }

    private static string FormatAmount(decimal amount) => amount.ToString("N2", CultureInfo.GetCultureInfo("vi-VN")) + " VND";
}
