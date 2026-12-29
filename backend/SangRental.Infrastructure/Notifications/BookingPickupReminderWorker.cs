using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Globalization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Infrastructure.Notifications;

/// <summary>Queues pickup reminders during the 30 minutes before pickup.</summary>
public sealed class BookingPickupReminderWorker(IServiceScopeFactory scopes, IConfiguration configuration,
    ILogger<BookingPickupReminderWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!configuration.GetValue<bool>("Notifications:PickupRemindersEnabled") || !configuration.GetValue<bool>("Notifications:OutboxEnabled")) return;
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                await scope.ServiceProvider.GetRequiredService<BookingPickupReminderService>().QueueDueAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception) { logger.LogWarning("Pickup reminder scan failed; retrying later."); }
            try { await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
        }
    }
}

public sealed class BookingPickupReminderService(SangRentalDbContext db, NotificationOutboxService outbox,
    IConfiguration configuration, IHostEnvironment environment, DevelopmentBrevoSecretStore developmentSecrets, TimeProvider clock)
{
    private const string CustomerAction = "PickupReminderCustomerQueued";
    private const string AdminAction = "PickupReminderAdminQueued";

    public async Task QueueDueAsync(CancellationToken ct)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        var ids = await (from booking in db.Set<Booking>().AsNoTracking()
            join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
            where hold.Status == "Confirmed" && hold.PickupUtc > now && hold.PickupUtc <= now.AddMinutes(30)
                && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned")
                && (!db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == CustomerAction)
                    || !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == AdminAction))
            orderby hold.PickupUtc, booking.Id select booking.Id).Take(500).ToListAsync(ct);
        foreach (var id in ids) await QueueOneAsync(id, ct);
    }

    public async Task QueueOneAsync(Guid bookingId, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:PickupReminder:{bookingId}", ct);
        var now = clock.GetUtcNow().UtcDateTime;
        var item = await (from b in db.Set<Booking>().AsNoTracking()
            join hold in db.Set<BookingHold>().AsNoTracking() on b.HoldId equals hold.Id
            where b.Id == bookingId && hold.Status == "Confirmed" && hold.PickupUtc > now && hold.PickupUtc <= now.AddMinutes(30)
                && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == b.Id && a.ActionCode == "VehicleReturned")
            select new { booking = b, hold.PickupUtc }).SingleOrDefaultAsync(ct);
        if (item is null) { await transaction.CommitAsync(ct); return; }
        var already = await db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityType == "Booking" && a.EntityId == bookingId && (a.ActionCode == CustomerAction || a.ActionCode == AdminAction)).Select(a => a.ActionCode).ToListAsync(ct);
        var booking = item.booking;
        var pickup = DateTime.SpecifyKind(item.PickupUtc, DateTimeKind.Utc).AddHours(7).ToString("HH:mm dd/MM/yyyy", CultureInfo.InvariantCulture);
        var details = $"Đơn đặt xe: {booking.PaymentReference}\nThời gian nhận xe: {pickup} (giờ Việt Nam)\nĐịa điểm nhận xe: {booking.PickupLocation}";
        if (!already.Contains(CustomerAction) && ValidEmail(booking.Email))
            Queue(booking.Id, CustomerAction, booking.Email!.Trim(), $"SangRental - Nhắc nhận xe đơn {booking.PaymentReference}", $"Xin chào {booking.CustomerName},\n\nSắp đến giờ nhận xe của bạn.\n{details}\n\nVui lòng liên hệ SangRental nếu cần hỗ trợ.", now, item.PickupUtc);

        if (!already.Contains(AdminAction))
        {
            var adminEmail = configuration["Notifications:AdminEmail"]?.Trim() ?? configuration["Brevo:SenderEmail"]?.Trim();
            if (environment.IsDevelopment() && string.IsNullOrWhiteSpace(configuration["Notifications:AdminEmail"]))
            {
                var sender = await developmentSecrets.ReadSenderAsync(ct);
                if (!string.IsNullOrWhiteSpace(sender.Email)) adminEmail = sender.Email.Trim();
            }
            if (ValidEmail(adminEmail))
            {
                var manual = await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "ManualPaymentConfirmed", ct);
                var paid = await db.Set<SePayTransaction>().Where(t => t.BookingId == bookingId && t.Disposition == "Confirmed").SumAsync(t => (decimal?)t.Amount, ct) ?? 0m;
                var dueNowRecorded = manual && await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "ManualPaymentDueNowConfirmed", ct);
                var balancePaid = await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "HandoverBalanceConfirmed", ct);
                var verified = RecordedBookingPayment.Amount(booking.TotalAmount, booking.DueNow, paid, manual, dueNowRecorded, balancePaid);
                var remaining = verified.HasValue ? Math.Max(0m, booking.TotalAmount - verified.Value) : (decimal?)null;
                var docs = await db.Set<BookingDocument>().Where(d => d.BookingId == bookingId && d.IsStored && d.DeletedAtUtc == null).Select(d => d.Kind).Distinct().ToListAsync(ct);
                var missing = new List<string>();
                if (!docs.Contains("IdentityDocument")) missing.Add("CCCD");
                if (!docs.Contains("DrivingLicense")) missing.Add("giấy phép lái xe");
                var payment = !remaining.HasValue ? "Cần đối soát số tiền đã nhận trước khi giao xe." : remaining.Value > 0 ? $"Cần kiểm tra và thu thêm: {remaining.Value.ToString("N0", CultureInfo.GetCultureInfo("vi-VN"))} VND." : "Không còn tiền thuê cần thu theo thanh toán đã ghi nhận.";
                var documents = missing.Count > 0 ? $"Chưa có giấy tờ lưu trong hệ thống: {string.Join(", ", missing)}." : "Đã có CCCD và giấy phép lái xe lưu trong hệ thống; cần kiểm tra hợp lệ khi giao xe.";
                Queue(booking.Id, AdminAction, adminEmail!, $"SangRental - Sắp giao xe đơn {booking.PaymentReference}", $"Sắp đến giờ giao xe.\n{details}\nKhách hàng: {booking.CustomerName}\n{payment}\n{documents}", now, item.PickupUtc);
            }
        }
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
    }

    private void Queue(Guid bookingId, string action, string recipient, string subject, string body, DateTime now, DateTime deadline)
    {
        var messageId = Guid.NewGuid();
        outbox.Enqueue(new BrevoEmail(messageId, recipient, subject, body, bookingId, deadline));
        db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = action,
            ActorReference = "system:pickup-reminder", OccurredAtUtc = now, CorrelationId = messageId });
    }

    private static bool ValidEmail(string? value) => !string.IsNullOrWhiteSpace(value) && value.Trim().Length <= 254 && new EmailAddressAttribute().IsValid(value.Trim());
}
