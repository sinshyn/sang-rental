using System.ComponentModel.DataAnnotations;
using System.Data;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.Pricing;

namespace SangRental.Infrastructure.Persistence;

public sealed class PaymentReconciliationService(SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock)
{
    public async Task RecordAsync(long transactionId, Guid requestId, int expectedSequence, string? status, string? note, CancellationToken ct)
    {
        var actor = actors.GetRequiredActor();
        if (!actor.IsAdmin && !actor.CanManageReconciliations) throw new UnauthorizedAccessException();
        note = note?.Trim();
        if (transactionId <= 0 || requestId == Guid.Empty || expectedSequence is < 0 or int.MaxValue || status is not ("InProgress" or "Handled" or "Reopened")
            || string.IsNullOrWhiteSpace(note) || note.Length > 1000 || note.Any(c => char.IsControl(c) && c is not ('\n' or '\r' or '\t')))
            throw new ValidationException();
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:Reconciliation:Request:{requestId}", ct);
        await SqlApplicationLock.AcquireAsync(db, $"SangRental:Reconciliation:Transaction:{transactionId}", ct);
        var existing = await db.Set<PaymentReconciliationEvent>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == requestId, ct);
        if (existing is not null)
        {
            if (existing.TransactionId != transactionId || existing.Sequence != expectedSequence + 1 || existing.Status != status
                || existing.Note != note || existing.ActorReference != actor.Reference)
                throw new CatalogFleetRuleException("reconciliation.request_conflict");
            await transaction.CommitAsync(ct);
            return;
        }
        if (!await db.Set<SePayTransaction>().AnyAsync(x => x.Id == transactionId && x.Disposition == "Reconcile", ct))
            throw new CatalogFleetRuleException("reconciliation.not_found");
        var latest = await db.Set<PaymentReconciliationEvent>().Where(x => x.TransactionId == transactionId)
            .OrderByDescending(x => x.Sequence).FirstOrDefaultAsync(ct);
        if ((latest?.Sequence ?? 0) != expectedSequence) throw new CatalogFleetRuleException("reconciliation.version_conflict");
        if ((latest?.Status == "Handled") != (status == "Reopened"))
            throw new CatalogFleetRuleException("reconciliation.invalid_transition");
        db.Add(new PaymentReconciliationEvent { Id = requestId, TransactionId = transactionId, Sequence = expectedSequence + 1,
            Status = status, Note = note, ActorReference = actor.Reference, OccurredAtUtc = clock.GetUtcNow().UtcDateTime });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
    }
}
