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
    private static async Task VerifyBookingConfirmationNotifications()
    {
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer().Options;
        using var db = new SangRentalDbContext(options);
        var protection = new EphemeralDataProtectionProvider();
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Notifications:BookingEmailsEnabled"] = "true",
            ["Brevo:SenderEmail"] = "admin@example.test"
        }).Build();
        using var http = new HttpClient();
        var environment = new BrevoTestEnvironment();
        var sender = new BrevoEmailSender(http, configuration, environment, new DevelopmentBrevoSecretStore(environment));
        var service = new BookingConfirmationNotifications(new NotificationOutboxService(db, protection, sender, TimeProvider.System), configuration, environment,
            new DevelopmentBrevoSecretStore(environment, Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"), "secrets.json")));
        await service.EnqueueAsync(new Booking { PaymentReference = "XE123456789", Email = "customer@example.test", TotalAmount = 100000, DueNow = 30000 }, 30000, CancellationToken.None);
        var entries = db.ChangeTracker.Entries<NotificationOutbox>().ToArray();
        Check(entries.Length == 2 && entries.All(x => x.State == EntityState.Added), "Two notifications are queued with the booking transaction");
        var protector = protection.CreateProtector("SangRental.NotificationOutbox.v1");
        var messages = entries.Select(x => JsonSerializer.Deserialize<BrevoEmail>(protector.Unprotect(x.Entity.EncryptedPayload))!).ToArray();
        Check(messages.Select(x => x.Recipient).Order().SequenceEqual(new[] { "admin@example.test", "customer@example.test" }), "Notifications reach intended recipients");
        Check(messages.All(x => x.TextContent.Contains("30.000") && !x.TextContent.Contains("thanh toán toàn bộ", StringComparison.OrdinalIgnoreCase)), "Advance payment is not described as full payment");
        Check(messages.All(x => !System.Text.Encoding.UTF8.GetString(entries.First(e => e.Entity.Id == x.MessageId).Entity.EncryptedPayload).Contains(x.Recipient)), "Notification payloads are encrypted");
        Console.WriteLine("PASS booking confirmation notification checks.");
    }
}
