using System.Net;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SangRental.Domain.Notifications;
using SangRental.Domain.CatalogFleet;
using SangRental.Application.CatalogFleet;
using SangRental.Infrastructure.Notifications;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyNotificationOutboxAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        var directory = Path.Combine(Path.GetTempPath(), "sangrental-outbox-test-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(directory);
        var ids = new[] { Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid() };
        var requestIds = new[] { Guid.NewGuid(), Guid.NewGuid() };
        var handler = new OutboxMockHandler();
        using var http = new HttpClient(handler);
        try
        {
            var secrets = new DevelopmentBrevoSecretStore(new BrevoTestEnvironment(), Path.Combine(directory, "secrets.json"));
            await secrets.SetAsync("synthetic-api-key", null, CancellationToken.None);
            var senderConfig = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
                { ["Brevo:SenderEmail"] = "sender@example.test", ["Brevo:SenderName"] = "Test" }).Build();
            var sender = new BrevoEmailSender(http, senderConfig, new BrevoTestEnvironment(), secrets);
            var protection = new EphemeralDataProtectionProvider();
            async Task Enqueue(Guid id)
            {
                await using var db = new SangRentalDbContext(options);
                if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Pending migrations");
                new NotificationOutboxService(db, protection, sender, TimeProvider.System).Enqueue(new BrevoEmail(id, "customer@example.test", "Synthetic", "Synthetic body"));
                await db.SaveChangesAsync();
            }
            async Task<bool> Dispatch(Guid id)
            {
                await using var db = new SangRentalDbContext(options);
                return await new NotificationOutboxService(db, protection, sender, TimeProvider.System).DispatchOneAsync(CancellationToken.None, id);
            }
            await Enqueue(ids[0]);
            var simultaneous = await Task.WhenAll(Dispatch(ids[0]), Dispatch(ids[0]));
            Check(simultaneous.Count(x => x) == 1 && handler.Calls == 1, "Concurrent workers send once");
            await using (var db = new SangRentalDbContext(options))
            {
                var item = await db.Set<NotificationOutbox>().SingleAsync(x => x.Id == ids[0]);
                Check(item.Status == "Accepted" && item.Attempts == 1 && item.ProviderMessageId == "synthetic-id", "Accepted outcome is persisted");
                Check(!System.Text.Encoding.UTF8.GetString(item.EncryptedPayload).Contains("customer@example.test"), "Payload is encrypted");
            }
            await using (var db = new SangRentalDbContext(options))
            {
                new NotificationOutboxService(db, protection, sender, TimeProvider.System).Enqueue(new BrevoEmail(ids[4], "customer@example.test", "Pickup", "Synthetic", Guid.NewGuid(), DateTime.UtcNow.AddMinutes(-1)));
                await db.SaveChangesAsync();
            }
            var callsBeforeExpired = handler.Calls;
            await Dispatch(ids[4]);
            await using (var db = new SangRentalDbContext(options))
                Check(handler.Calls == callsBeforeExpired && (await db.Set<NotificationOutbox>().SingleAsync(x => x.Id == ids[4])).Status == "Rejected", "Expired pickup reminder is not sent");
            handler.Status = HttpStatusCode.TooManyRequests;
            await Enqueue(ids[1]); await Dispatch(ids[1]);
            await using (var db = new SangRentalDbContext(options))
            {
                var item = await db.Set<NotificationOutbox>().SingleAsync(x => x.Id == ids[1]);
                Check(item.Status == "Pending" && item.Attempts == 1 && item.NextAttemptAtUtc > DateTime.UtcNow, "Rate limit gets delayed retry");
                item.Status = "Rejected"; await db.SaveChangesAsync();
            }
            handler.Status = HttpStatusCode.InternalServerError;
            await Enqueue(ids[2]); await Dispatch(ids[2]);
            await using (var db = new SangRentalDbContext(options))
                Check((await db.Set<NotificationOutbox>().SingleAsync(x => x.Id == ids[2])).Status == "Unknown", "Ambiguous result requires reconciliation");
            var calls = handler.Calls;
            Check(!await Dispatch(ids[2]) && handler.Calls == calls, "Unknown result is not retried");
            byte[] version;
            await using (var db = new SangRentalDbContext(options)) version = (await db.Set<NotificationOutbox>().SingleAsync(x => x.Id == ids[2])).RowVersion;
            async Task<bool> Reconcile(int index, string reason)
            {
                await using var db = new SangRentalDbContext(options);
                try
                {
                    await new NotificationOutboxService(db, protection, sender, TimeProvider.System)
                        .ReconcileAsync(ids[2], requestIds[index], version, index == 0, reason, "outbox-test", CancellationToken.None);
                    return true;
                }
                catch (CatalogFleetRuleException) { return false; }
            }
            var outcomes = await Task.WhenAll(Reconcile(0, "synthetic evidence"), Reconcile(1, "synthetic evidence"));
            Check(outcomes.Count(x => x) == 1, "Concurrent reconciliation commits once");
            var winner = outcomes[0] ? 0 : 1;
            Check(await Reconcile(winner, "synthetic evidence"), "Reconciliation replay is idempotent");
            Check(!await Reconcile(winner, "changed evidence"), "Reused request ID cannot change evidence");
            await Enqueue(ids[3]);
            await using (var db = new SangRentalDbContext(options))
            {
                var item = await db.Set<NotificationOutbox>().SingleAsync(x => x.Id == ids[3]);
                item.Status = "Sending"; item.LeaseId = Guid.NewGuid(); item.LeaseUntilUtc = DateTime.UtcNow.AddMinutes(-1);
                await db.SaveChangesAsync();
            }
            Check(!await Dispatch(ids[3]) && handler.Calls == calls, "Expired lease is not automatically resent");
            await using (var db = new SangRentalDbContext(options))
                Check((await db.Set<NotificationOutbox>().SingleAsync(x => x.Id == ids[3])).Status == "Unknown", "Expired lease requires reconciliation");
            Console.WriteLine("PASS notification outbox SQL checks.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            await db.Set<CatalogFleetAuditEvent>().Where(x => requestIds.Contains(x.CorrelationId) && x.EntityId == ids[2] && x.ActorReference == "outbox-test").ExecuteDeleteAsync();
            await db.Set<NotificationOutbox>().Where(x => ids.Contains(x.Id)).ExecuteDeleteAsync();
            Check(!await db.Set<NotificationOutbox>().AnyAsync(x => ids.Contains(x.Id)), "Outbox fixture cleanup verified");
            foreach (var file in Directory.GetFiles(directory)) File.Delete(file);
            Directory.Delete(directory);
        }
    }

    private sealed class OutboxMockHandler : HttpMessageHandler
    {
        public HttpStatusCode Status { get; set; } = HttpStatusCode.Created;
        public int Calls;
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Interlocked.Increment(ref Calls);
            return Task.FromResult(new HttpResponseMessage(Status) { Content = new StringContent("{\"messageId\":\"synthetic-id\"}") });
        }
    }
}
