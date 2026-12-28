using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Notifications;
using SangRental.Infrastructure.Notifications;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyCustomerPasswordResetSqlAsync()
    {
        var source = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(source.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var protection = new EphemeralDataProtectionProvider();
        var protector = protection.CreateProtector("SangRental.NotificationOutbox.v1");
        var userId = Guid.NewGuid(); var username = "resettest" + Guid.NewGuid().ToString("N"); var email = username + "@example.invalid";
        var knownMessages = new HashSet<Guid>();
        await using var factory = CreateFactory(connection.ConnectionString).WithWebHostBuilder(builder =>
        {
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["CustomerIdentity:Enabled"] = "true", ["Notifications:OutboxEnabled"] = "true",
                ["CustomerIdentity:PasswordResetPage"] = "https://localhost:7448/tai-khoan/dat-lai-mat-khau"
            }));
            builder.ConfigureServices(services =>
            {
                services.Replace(ServiceDescriptor.Singleton<IDataProtectionProvider>(protection));
                foreach (var item in services.Where(x => x.ServiceType == typeof(IHostedService)
                    && (x.ImplementationType == typeof(NotificationOutboxWorker) || x.ImplementationType == typeof(BookingPickupReminderWorker))).ToArray()) services.Remove(item);
            });
        });
        await using var scope = factory.Services.CreateAsyncScope();
        var customerDb = scope.ServiceProvider.GetRequiredService<CustomerIdentityDbContext>();
        var catalogDb = scope.ServiceProvider.GetRequiredService<SangRentalDbContext>();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<CustomerUser>>();
        await customerDb.Database.OpenConnectionAsync();
        if (customerDb.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database.");
        async Task<List<(Guid Id, BrevoEmail Message)>> TestMessagesAsync()
        {
            var rows = await catalogDb.Set<NotificationOutbox>().AsNoTracking().Select(x => new { x.Id, x.EncryptedPayload }).ToListAsync();
            var found = new List<(Guid, BrevoEmail)>();
            foreach (var row in rows)
            {
                try
                {
                    var message = JsonSerializer.Deserialize<BrevoEmail>(protector.Unprotect(row.EncryptedPayload));
                    if (message?.Recipient == email) { found.Add((row.Id, message)); knownMessages.Add(row.Id); }
                }
                catch (System.Security.Cryptography.CryptographicException) { }
            }
            return found;
        }
        try
        {
            if (await catalogDb.Set<NotificationOutbox>().AsNoTracking().AnyAsync(x => x.Status == "Pending" || x.Status == "Sending"))
                throw new InvalidOperationException("Outbox is not empty; test stopped without processing other messages.");
            var user = new CustomerUser { Id = userId, UserName = username, Email = email, IsActive = true, CreatedAtUtc = DateTime.UtcNow };
            if (!(await users.CreateAsync(user, "InitialPass1!")).Succeeded) throw new InvalidOperationException("Synthetic account creation failed.");
            using var client = Client(factory);
            using var login = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/login", new { username, password = "InitialPass1!" });
            if (login.StatusCode != HttpStatusCode.NoContent) throw new InvalidOperationException("Synthetic login failed.");
            using var requestByUsername = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/forgot-password", new { identifier = username });
            using var requestByEmail = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/forgot-password", new { identifier = email });
            if (requestByUsername.StatusCode != HttpStatusCode.Accepted || requestByEmail.StatusCode != HttpStatusCode.Accepted) throw new InvalidOperationException("Reset request failed.");
            var messages = await TestMessagesAsync();
            if (messages.Count != 2) throw new InvalidOperationException("Expected two encrypted reset messages.");
            var message = messages[0].Message;
            var link = message.TextContent.Split('\n').Single(x => x.StartsWith("https://", StringComparison.Ordinal));
            var uri = new Uri(link); var parameters = Microsoft.AspNetCore.WebUtilities.QueryHelpers.ParseQuery(uri.Fragment.TrimStart('#'));
            if (uri.AbsolutePath != "/tai-khoan/dat-lai-mat-khau" || parameters["user"].ToString() != userId.ToString("D") || !parameters.ContainsKey("token"))
                throw new InvalidOperationException("Reset link is invalid.");
            var environment = new BrevoTestEnvironment { EnvironmentName = "Production" };
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            { ["Brevo:ApiKey"] = "synthetic-key", ["Brevo:SenderEmail"] = "sender@example.invalid", ["Brevo:SenderName"] = "Test" }).Build();
            using var handler = new PasswordResetMailHandler(email);
            using var http = new HttpClient(handler);
            var sender = new BrevoEmailSender(http, config, environment, new DevelopmentBrevoSecretStore(environment));
            var dispatcher = new NotificationOutboxService(catalogDb, protection, sender, TimeProvider.System);
            if (!await dispatcher.DispatchOneAsync(CancellationToken.None, messages[0].Id) || !handler.Received)
                throw new InvalidOperationException("Targeted mock email dispatch failed.");
            var status = await catalogDb.Set<NotificationOutbox>().AsNoTracking().Where(x => x.Id == messages[0].Id).Select(x => x.Status).SingleAsync();
            if (status != "Accepted") throw new InvalidOperationException("Mock provider acceptance was not recorded.");
            var token = parameters["token"].ToString();
            using var reset = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/reset-password", new { userId, token, password = "ChangedPass2!" });
            if (reset.StatusCode != HttpStatusCode.NoContent) throw new InvalidOperationException("Password reset failed.");
            using var replay = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/reset-password", new { userId, token, password = "AnotherPass3!" });
            if (replay.StatusCode != HttpStatusCode.BadRequest) throw new InvalidOperationException("Used token was accepted.");
            using var oldSession = await client.GetAsync("/api/customer/auth/session");
            if (oldSession.StatusCode != HttpStatusCode.Unauthorized) throw new InvalidOperationException("Old session was not revoked.");
            using var oldLogin = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/login", new { username, password = "InitialPass1!" });
            using var newLogin = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/login", new { username, password = "ChangedPass2!" });
            if (oldLogin.StatusCode != HttpStatusCode.Unauthorized || newLogin.StatusCode != HttpStatusCode.NoContent)
                throw new InvalidOperationException("Password login did not change correctly.");
            if (!await catalogDb.Set<CatalogFleetAuditEvent>().AsNoTracking().AnyAsync(x => x.EntityType == "Customer" && x.EntityId == userId && x.ActionCode == "PasswordReset"))
                throw new InvalidOperationException("Reset audit missing.");
            Console.WriteLine("PASS sangtest username/email requests, encrypted outbox, simulated Brevo dispatch, reset, single use, session revocation, login and audit.");
        }
        finally
        {
            await TestMessagesAsync();
            foreach (var id in knownMessages) await customerDb.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM [sangrental].[NotificationOutbox] WHERE [Id] = {id}");
            await customerDb.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM [sangrental].[CatalogFleetAuditEvents] WHERE [EntityType] = 'Customer' AND [EntityId] = {userId} AND [ActionCode] = 'PasswordReset' AND [ActorReference] = 'customer:password-reset'");
            await customerDb.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM [customer_identity].[Users] WHERE [Id] = {userId} AND [NormalizedUserName] = {username.ToUpperInvariant()} AND [NormalizedEmail] = {email.ToUpperInvariant()}");
            if ((await TestMessagesAsync()).Count != 0 || await customerDb.Users.AsNoTracking().AnyAsync(x => x.Id == userId)
                || await catalogDb.Set<CatalogFleetAuditEvent>().AsNoTracking().AnyAsync(x => x.EntityType == "Customer" && x.EntityId == userId && x.ActionCode == "PasswordReset"))
                throw new InvalidOperationException("Synthetic fixture cleanup failed.");
            Console.WriteLine("PASS synthetic account, outbox and audit cleanup.");
        }
    }

    private sealed class PasswordResetMailHandler(string recipient) : HttpMessageHandler
    {
        public bool Received { get; private set; }
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            var body = await request.Content!.ReadAsStringAsync(ct);
            using var json = JsonDocument.Parse(body);
            Received = request.RequestUri?.Host == "api.brevo.com" && json.RootElement.GetProperty("to")[0].GetProperty("email").GetString() == recipient
                && json.RootElement.GetProperty("textContent").GetString()?.Contains("#user=", StringComparison.Ordinal) == true;
            return new HttpResponseMessage(Received ? HttpStatusCode.Created : HttpStatusCode.BadRequest)
            { Content = new StringContent("{\"messageId\":\"synthetic-reset-message\"}", Encoding.UTF8, "application/json") };
        }
    }
}
