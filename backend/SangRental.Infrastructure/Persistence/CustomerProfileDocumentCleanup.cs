using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using SangRental.Application.Media;

namespace SangRental.Infrastructure.Persistence;

// Storage objects are deleted only while their durable database row is locked.
public sealed class CustomerProfileDocumentCleanup(CustomerIdentityDbContext db, IMediaStorage storage)
{
    public async Task<bool> DeleteOneAsync(CancellationToken ct)
    {
        var cutoff = DateTime.UtcNow.AddHours(-1);
        var candidate = await db.Set<CustomerProfileDocument>().AsNoTracking()
            .Where(x => x.State == "Delete" || (x.State == "Pending" && x.CreatedAtUtc < cutoff))
            .OrderBy(x => x.CreatedAtUtc).Select(x => (Guid?)x.Id).FirstOrDefaultAsync(ct);
        if (candidate is null) return false;
        await DeleteAsync(candidate.Value, ct);
        return true;
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var cutoff = DateTime.UtcNow.AddHours(-1);
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var locked = await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE [customer_identity].[ProfileDocuments] SET [State] = [State] WHERE [Id] = {id} AND ([State] = 'Delete' OR ([State] = 'Pending' AND [CreatedAtUtc] < {cutoff}))", ct);
        if (locked == 0) return;
        var document = await db.Set<CustomerProfileDocument>().SingleAsync(x => x.Id == id, ct);
        await storage.DeletePrivateCustomerDocumentAsync(document.StorageKey, ct);
        db.Remove(document);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
    }
}

public sealed class CustomerProfileDocumentCleanupWorker(IServiceScopeFactory scopes, ILogger<CustomerProfileDocumentCleanupWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                if (!await scope.ServiceProvider.GetRequiredService<CustomerProfileDocumentCleanup>().DeleteOneAsync(ct))
                    await Task.Delay(TimeSpan.FromMinutes(5), ct);
            }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { break; }
            catch (Exception)
            {
                logger.LogWarning("Customer document cleanup failed; retrying later.");
                try { await Task.Delay(TimeSpan.FromMinutes(1), ct); }
                catch (OperationCanceledException) when (ct.IsCancellationRequested) { break; }
            }
        }
    }
}
