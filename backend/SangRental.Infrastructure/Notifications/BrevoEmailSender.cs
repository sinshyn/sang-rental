using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using SangRental.Infrastructure.Security;

namespace SangRental.Infrastructure.Notifications;

public enum BrevoSendStatus { Accepted, Rejected, Retryable, Unknown, NotConfigured }
public sealed record BrevoSendResult(BrevoSendStatus Status, string? ProviderMessageId = null);
public sealed record BrevoEmail(Guid MessageId, string Recipient, string Subject, string TextContent,
    Guid? PickupReminderBookingId = null, DateTime? PickupReminderDeadlineUtc = null);

/// <summary>Brevo acceptance is not proof of delivery; ambiguous outcomes must be reconciled.</summary>
public sealed class BrevoEmailSender(HttpClient http, IConfiguration configuration, IHostEnvironment environment,
    DevelopmentBrevoSecretStore developmentSecrets)
{
    public async Task<BrevoSendResult> SendAsync(BrevoEmail email, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(email);
        var validEmail = new EmailAddressAttribute();
        if (email.MessageId == Guid.Empty || email.Recipient.Length > 254 || !validEmail.IsValid(email.Recipient)
            || string.IsNullOrWhiteSpace(email.Subject) || email.Subject.Length > 200 || email.Subject.Any(char.IsControl)
            || string.IsNullOrWhiteSpace(email.TextContent) || email.TextContent.Length > 20000)
            throw new ValidationException();
        var sender = configuration["Brevo:SenderEmail"];
        var senderName = configuration["Brevo:SenderName"];
        if (environment.IsDevelopment())
        {
            var configuredSender = await developmentSecrets.ReadSenderAsync(ct);
            if (!string.IsNullOrWhiteSpace(configuredSender.Email)) sender = configuredSender.Email;
            if (!string.IsNullOrWhiteSpace(configuredSender.Name)) senderName = configuredSender.Name;
        }
        var key = environment.IsDevelopment() ? (await developmentSecrets.ReadAsync(ct)).Key : configuration["Brevo:ApiKey"];
        if (string.IsNullOrWhiteSpace(key) || key.Length > 512 || key.Any(c => char.IsWhiteSpace(c) || char.IsControl(c))
            || string.IsNullOrWhiteSpace(sender) || sender.Length > 254 || !validEmail.IsValid(sender)
            || string.IsNullOrWhiteSpace(senderName) || senderName.Length > 100 || senderName.Any(char.IsControl))
            return new(BrevoSendStatus.NotConfigured);

        using var request = new HttpRequestMessage(HttpMethod.Post, "https://api.brevo.com/v3/smtp/email");
        request.Headers.TryAddWithoutValidation("api-key", key);
        request.Content = JsonContent.Create(new
        {
            sender = new { email = sender, name = senderName },
            to = new[] { new { email = email.Recipient } },
            subject = email.Subject,
            textContent = email.TextContent,
            headers = new Dictionary<string, string> { ["idempotencyKey"] = email.MessageId.ToString("D") }
        });
        try
        {
            using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
            if (response.StatusCode == HttpStatusCode.TooManyRequests) return new(BrevoSendStatus.Retryable);
            if ((int)response.StatusCode >= 500) return new(BrevoSendStatus.Unknown);
            // Brevo may return a duplicate-idempotency error for an earlier accepted request.
            if (response.StatusCode is HttpStatusCode.BadRequest or HttpStatusCode.Conflict) return new(BrevoSendStatus.Unknown);
            if (!response.IsSuccessStatusCode) return new(BrevoSendStatus.Rejected);
            if (response.StatusCode != HttpStatusCode.Created) return new(BrevoSendStatus.Unknown);
            try
            {
                if (response.Content.Headers.ContentLength > 8192) return new(BrevoSendStatus.Unknown);
                await using var stream = await response.Content.ReadAsStreamAsync(ct);
                var buffer = new byte[8193]; var length = 0;
                while (length < buffer.Length)
                {
                    var read = await stream.ReadAsync(buffer.AsMemory(length), ct);
                    if (read == 0) break;
                    length += read;
                }
                if (length > 8192) return new(BrevoSendStatus.Unknown);
                using var body = JsonDocument.Parse(buffer.AsMemory(0, length));
                var messageId = body.RootElement.TryGetProperty("messageId", out var item) && item.ValueKind == JsonValueKind.String ? item.GetString() : null;
                return !string.IsNullOrWhiteSpace(messageId) && messageId.Length <= 500 && !messageId.Any(char.IsControl)
                    ? new(BrevoSendStatus.Accepted, messageId) : new(BrevoSendStatus.Unknown);
            }
            catch (JsonException) { return new(BrevoSendStatus.Unknown); }
        }
        catch (HttpRequestException) { return new(BrevoSendStatus.Unknown); }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested) { return new(BrevoSendStatus.Unknown); }
    }
}
