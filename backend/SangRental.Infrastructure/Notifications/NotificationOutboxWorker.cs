using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace SangRental.Infrastructure.Notifications;

/// <summary>Disabled unless explicitly configured; each iteration uses an independent scoped context.</summary>
public sealed class NotificationOutboxWorker(IServiceScopeFactory scopes, IConfiguration configuration,
    ILogger<NotificationOutboxWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!configuration.GetValue<bool>("Notifications:OutboxEnabled")) return;
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var service = scope.ServiceProvider.GetRequiredService<NotificationOutboxService>();
                if (!await service.DispatchOneAsync(stoppingToken)) await Task.Delay(TimeSpan.FromSeconds(15), stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception)
            {
                // Do not log email contents, addresses, provider response bodies or credentials.
                logger.LogWarning("Notification outbox dispatch failed; retrying poll later.");
                try { await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken); }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            }
        }
    }
}
