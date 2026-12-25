using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace SangRental.Infrastructure.Persistence;

/// <summary>Opt-in until document upload, audit and terminal events are ready and reviewed.</summary>
public sealed class BookingDocumentRetentionWorker(IServiceScopeFactory scopes, IConfiguration configuration,
    ILogger<BookingDocumentRetentionWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        if (!configuration.GetValue<bool>("BookingDocuments:RetentionEnabled")) return;
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                if (!await scope.ServiceProvider.GetRequiredService<BookingDocumentRetentionService>().DeleteOneDueAsync(stoppingToken))
                    await Task.Delay(TimeSpan.FromMinutes(5), stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            catch (Exception)
            {
                // File names, storage keys and customer details must never be logged.
                logger.LogWarning("Booking document retention failed; retrying later.");
                try { await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken); }
                catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            }
        }
    }
}
