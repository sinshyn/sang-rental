using System.Net;
using System.Text;
using Microsoft.Extensions.Configuration;
using SangRental.Infrastructure.Notifications;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyBrevoEmailSenderAsync()
    {
        var directory = Path.Combine(Path.GetTempPath(), "sangrental-brevo-sender-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(directory);
        try
        {
            var store = new DevelopmentBrevoSecretStore(new BrevoTestEnvironment(), Path.Combine(directory, "secrets.json"));
            await store.SetAsync("synthetic-api-key", null, CancellationToken.None);
            var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
                { ["Brevo:SenderEmail"] = "sender@example.test", ["Brevo:SenderName"] = "Test Sender" }).Build();
            var handler = new BrevoMockHandler();
            using var client = new HttpClient(handler);
            var sender = new BrevoEmailSender(client, config, new BrevoTestEnvironment(), store);
            var message = new BrevoEmail(Guid.NewGuid(), "customer@example.test", "Test message", "Synthetic body");
            var accepted = await sender.SendAsync(message, CancellationToken.None);
            Check(accepted.Status == BrevoSendStatus.Accepted && accepted.ProviderMessageId == "synthetic-message-id", "Provider acceptance is recorded");
            Check(handler.ValidRequest, "Request uses correct endpoint, secret header and idempotency key");
            handler.Status = HttpStatusCode.TooManyRequests;
            Check((await sender.SendAsync(message, CancellationToken.None)).Status == BrevoSendStatus.Retryable, "Rate limit is retryable");
            handler.Status = HttpStatusCode.Unauthorized;
            Check((await sender.SendAsync(message, CancellationToken.None)).Status == BrevoSendStatus.Rejected, "Bad credentials are rejected");
            handler.Status = HttpStatusCode.InternalServerError;
            Check((await sender.SendAsync(message, CancellationToken.None)).Status == BrevoSendStatus.Unknown, "Server failure has unknown outcome");
            handler.Status = HttpStatusCode.BadRequest;
            Check((await sender.SendAsync(message, CancellationToken.None)).Status == BrevoSendStatus.Unknown, "Duplicate idempotency response is not treated as unsent");
            handler.Status = HttpStatusCode.Created; handler.Body = "{}";
            Check((await sender.SendAsync(message, CancellationToken.None)).Status == BrevoSendStatus.Unknown, "Success without message ID is unknown");
            await ExpectAsync<System.ComponentModel.DataAnnotations.ValidationException>(() => sender.SendAsync(message with { Recipient = "bad-address" }, CancellationToken.None));
            Console.WriteLine("PASS Brevo adapter mock HTTP checks.");
        }
        finally
        {
            foreach (var file in Directory.GetFiles(directory)) File.Delete(file);
            Directory.Delete(directory);
        }
    }

    private sealed class BrevoMockHandler : HttpMessageHandler
    {
        public HttpStatusCode Status { get; set; } = HttpStatusCode.Created;
        public string Body { get; set; } = "{\"messageId\":\"synthetic-message-id\"}";
        public bool ValidRequest { get; private set; }
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            var body = await request.Content!.ReadAsStringAsync(cancellationToken);
            ValidRequest = request.Method == HttpMethod.Post && request.RequestUri?.ToString() == "https://api.brevo.com/v3/smtp/email"
                && request.Headers.TryGetValues("api-key", out var values) && values.Single() == "synthetic-api-key"
                && body.Contains("idempotencyKey") && body.Contains("customer@example.test");
            return new HttpResponseMessage(Status) { Content = new StringContent(Body, Encoding.UTF8, "application/json") };
        }
    }
}
