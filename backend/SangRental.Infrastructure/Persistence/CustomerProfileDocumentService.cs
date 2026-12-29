using System.Data;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.Media;

namespace SangRental.Infrastructure.Persistence;

public sealed class CustomerProfileDocumentService(CustomerIdentityDbContext db, IMediaStorage storage)
{
    public async Task<bool> StoreAsync(Guid customerId, string kind, string expected, PreparedMedia media, CancellationToken ct)
    {
        var document = new CustomerProfileDocument { Id = Guid.NewGuid(), CustomerId = customerId, Kind = kind,
            State = "Pending", StorageKey = storage.ReservePrivateCustomerDocumentKey(media.Purpose, media.Extension),
            MediaType = media.MediaType, CreatedAtUtc = DateTime.UtcNow };
        await using (var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct))
        {
            if (!await LockCustomerAsync(customerId, ct) || !await MatchesAsync(customerId, kind, expected, ct)) return false;
            db.Add(document);
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
        }
        await using (var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct))
        {
            if (!await LockCustomerAsync(customerId, ct) || !await MatchesAsync(customerId, kind, expected, ct)) return false;
            var locked = await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE [customer_identity].[ProfileDocuments] SET [State] = [State] WHERE [Id] = {document.Id} AND [State] = 'Pending'", ct);
            if (locked == 0) return false;
            await storage.SaveReservedPrivateCustomerDocumentAsync(document.StorageKey, media, ct);
            await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE [customer_identity].[ProfileDocuments] SET [State] = 'Delete' WHERE [CustomerId] = {customerId} AND [Kind] = {kind} AND [State] = 'Active'", ct);
            document.State = "Active";
            await db.SaveChangesAsync(ct);
            await AuditAsync(customerId, "PrivateDocumentUpdated", kind, "customer:" + customerId, ct);
            await tx.CommitAsync(ct);
        }
        return true;
    }

    public async Task<bool> RemoveAsync(Guid customerId, string kind, string expected, CancellationToken ct)
    {
        await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        if (!await LockCustomerAsync(customerId, ct) || !await MatchesAsync(customerId, kind, expected, ct)) return false;
        var changed = await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE [customer_identity].[ProfileDocuments] SET [State] = 'Delete' WHERE [CustomerId] = {customerId} AND [Kind] = {kind} AND [State] = 'Active'", ct);
        if (changed == 0) return false;
        await AuditAsync(customerId, "PrivateDocumentDeleted", kind, "customer:" + customerId, ct);
        await tx.CommitAsync(ct);
        return true;
    }

    public async Task AuditAsync(Guid customerId, string action, string kind, string actor, CancellationToken ct)
    {
        var auditId = Guid.CreateVersion7(); var now = DateTime.UtcNow; var correlation = Guid.NewGuid(); const string entity = "CustomerAccount";
        await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[CatalogFleetAuditEvents] ([Id], [OccurredAtUtc], [ActorReference], [EntityType], [EntityId], [ActionCode], [Reason], [CorrelationId]) VALUES ({auditId}, {now}, {actor}, {entity}, {customerId}, {action}, {kind}, {correlation})", ct);
    }

    private async Task<bool> LockCustomerAsync(Guid id, CancellationToken ct) =>
        await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE [customer_identity].[Users] SET [ConcurrencyStamp] = [ConcurrencyStamp] WHERE [Id] = {id} AND [IsActive] = 1", ct) == 1;

    private async Task<bool> MatchesAsync(Guid id, string kind, string expected, CancellationToken ct)
    {
        var active = await db.Set<CustomerProfileDocument>().AsNoTracking().Where(x => x.CustomerId == id && x.Kind == kind && x.State == "Active").Select(x => (Guid?)x.Id).SingleOrDefaultAsync(ct);
        return expected == (active?.ToString("N") ?? "none");
    }
}
