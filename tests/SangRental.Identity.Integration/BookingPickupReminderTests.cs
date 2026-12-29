using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Notifications;
using SangRental.Infrastructure.Notifications;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyPickupReminderAsync(DbContextOptions<SangRentalDbContext> options, Guid bookingId, Guid holdId, DateTimeOffset pickup)
    {
        var protection = new EphemeralDataProtectionProvider();
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["Notifications:AdminEmail"] = "admin@example.test" }).Build();
        var environment = new BrevoTestEnvironment();
        var secrets = new DevelopmentBrevoSecretStore(environment);
        var handler = new OutboxMockHandler();
        using var http = new HttpClient(handler);
        async Task Queue(DateTimeOffset now)
        {
            await using var db = new SangRentalDbContext(options);
            var clock = new BookingTestClock(now);
            var sender = new BrevoEmailSender(http, config, environment, secrets);
            var outbox = new NotificationOutboxService(db, protection, sender, clock);
            await new BookingPickupReminderService(db, outbox, config, environment, secrets, clock).QueueOneAsync(bookingId, CancellationToken.None);
        }
        async Task<int> Count()
        {
            await using var db = new SangRentalDbContext(options);
            return await db.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode.StartsWith("PickupReminder"));
        }
        await Queue(pickup.AddMinutes(-20));
        Check(await Count() == 0, "Held booking produces no reminder");
        await using (var db = new SangRentalDbContext(options))
        {
            var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId);
            hold.Status = "Confirmed";
            db.Add(new BookingDocument { BookingId = bookingId, Kind = "IdentityDocument", StorageKey = "test/identity.jpg", MediaType = "image/jpeg", ContentHash = new byte[32], CreatedAtUtc = DateTime.UtcNow, IsStored = true });
            await db.SaveChangesAsync();
        }
        await Queue(pickup.AddMinutes(-31));
        Check(await Count() == 0, "Reminder not queued before 30 minute window");
        await Task.WhenAll(Queue(pickup.AddMinutes(-30)), Queue(pickup.AddMinutes(-30)));
        Check(await Count() == 2, "Concurrent reminder workers queue each recipient once");
        await using (var db = new SangRentalDbContext(options))
        {
            var ids = await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityId == bookingId && x.ActionCode.StartsWith("PickupReminder")).Select(x => x.CorrelationId).ToListAsync();
            var items = await db.Set<NotificationOutbox>().Where(x => ids.Contains(x.Id)).ToListAsync();
            var protector = protection.CreateProtector("SangRental.NotificationOutbox.v1");
            var emails = items.Select(x => JsonSerializer.Deserialize<BrevoEmail>(protector.Unprotect(x.EncryptedPayload))!).ToArray();
            var admin = emails.Single(x => x.Recipient == "admin@example.test");
            var customer = emails.Single(x => x.Recipient == "booking@example.test");
            Check(admin.TextContent.Contains("giấy phép lái xe") && !admin.TextContent.Contains("CCCD") && admin.TextContent.Contains("Cần kiểm tra và thu thêm"), "Admin reminder identifies missing document and outstanding amount");
            Check(customer.TextContent.Contains("Test pickup") && customer.TextContent.Contains("giờ Việt Nam") && !customer.TextContent.Contains("giấy phép"), "Customer reminder includes pickup without admin-only details");
        }
        await Queue(pickup);
        Check(await Count() == 2, "No duplicate reminder at pickup");
        await using (var db = new SangRentalDbContext(options))
        {
            var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId);
            hold.Status = "Cancelled";
            await db.SaveChangesAsync();
        }
        await using (var db = new SangRentalDbContext(options))
        {
            var id = await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityId == bookingId && x.ActionCode == "PickupReminderCustomerQueued").Select(x => x.CorrelationId).SingleAsync();
            var clock = new BookingTestClock(pickup.AddMinutes(-20));
            var sender = new BrevoEmailSender(http, config, environment, secrets);
            await new NotificationOutboxService(db, protection, sender, clock).DispatchOneAsync(CancellationToken.None, id);
            Check(handler.Calls == 0 && (await db.Set<NotificationOutbox>().SingleAsync(x => x.Id == id)).Status == "Rejected", "Cancelled booking reminder is not sent");
        }
        await using (var db = new SangRentalDbContext(options))
        {
            var ids = await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityId == bookingId && x.ActionCode.StartsWith("PickupReminder")).Select(x => x.CorrelationId).ToListAsync();
            await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityId == bookingId && x.ActionCode.StartsWith("PickupReminder")).ExecuteDeleteAsync();
            await db.Set<NotificationOutbox>().Where(x => ids.Contains(x.Id)).ExecuteDeleteAsync();
            var hold = await db.Set<BookingHold>().SingleAsync(x => x.Id == holdId);
            hold.Status = "Confirmed";
            db.Add(new BookingDocument { BookingId = bookingId, Kind = "DrivingLicense", StorageKey = "test/license.jpg", MediaType = "image/jpeg", ContentHash = new byte[32], CreatedAtUtc = DateTime.UtcNow, IsStored = true });
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "ManualPaymentConfirmed", ActorReference = "reminder-test", OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync();
        }
        await Queue(pickup.AddMinutes(-20));
        await using (var db = new SangRentalDbContext(options))
        {
            var id = await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityId == bookingId && x.ActionCode == "PickupReminderAdminQueued").Select(x => x.CorrelationId).SingleAsync();
            var entry = await db.Set<NotificationOutbox>().SingleAsync(x => x.Id == id);
            var email = JsonSerializer.Deserialize<BrevoEmail>(protection.CreateProtector("SangRental.NotificationOutbox.v1").Unprotect(entry.EncryptedPayload))!;
            Check(email.TextContent.Contains("Cần đối soát số tiền") && email.TextContent.Contains("Đã có CCCD và giấy phép lái xe"), "Legacy manual payment is flagged for reconciliation");
        }
        await using (var db = new SangRentalDbContext(options))
        {
            var ids = await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityId == bookingId && x.ActionCode.StartsWith("PickupReminder")).Select(x => x.CorrelationId).ToListAsync();
            await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityId == bookingId && x.ActionCode.StartsWith("PickupReminder")).ExecuteDeleteAsync();
            await db.Set<NotificationOutbox>().Where(x => ids.Contains(x.Id)).ExecuteDeleteAsync();
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "ManualPaymentDueNowConfirmed", ActorReference = "reminder-test", OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() });
            await db.SaveChangesAsync();
        }
        await Queue(pickup.AddMinutes(-20));
        await using (var db = new SangRentalDbContext(options))
        {
            var booking = await db.Set<Booking>().SingleAsync(x => x.Id == bookingId);
            var id = await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityId == bookingId && x.ActionCode == "PickupReminderAdminQueued").Select(x => x.CorrelationId).SingleAsync();
            var entry = await db.Set<NotificationOutbox>().SingleAsync(x => x.Id == id);
            var email = JsonSerializer.Deserialize<BrevoEmail>(protection.CreateProtector("SangRental.NotificationOutbox.v1").Unprotect(entry.EncryptedPayload))!;
            var amount = booking.DueAtPickup.ToString("N0", System.Globalization.CultureInfo.GetCultureInfo("vi-VN"));
            Check(email.TextContent.Contains("Cần kiểm tra và thu thêm") && email.TextContent.Contains(amount), "Manual advance reminder states the remaining amount");
            await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityId == bookingId && x.ActionCode == "ManualPaymentDueNowConfirmed").ExecuteDeleteAsync();
        }
        Console.WriteLine("PASS pickup reminder scheduling, contents and concurrency.");
    }
}
