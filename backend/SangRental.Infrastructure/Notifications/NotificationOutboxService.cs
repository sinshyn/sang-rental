using System.Data;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using SangRental.Domain.Notifications;
using SangRental.Domain.CatalogFleet;
using SangRental.Application.CatalogFleet;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Infrastructure.Notifications;

/// <summary>Uses a serializable SQL lease; an expired or ambiguous send is never retried automatically.</summary>
public sealed class NotificationOutboxService(SangRentalDbContext db, IDataProtectionProvider protection,
    BrevoEmailSender sender, TimeProvider clock)
{
    private readonly IDataProtector protector = protection.CreateProtector("SangRental.NotificationOutbox.v1");
    private const int MaxAttempts = 5;

    // Caller must save this entity in the same transaction as the business event.
    public void Enqueue(BrevoEmail email)
    {
        ArgumentNullException.ThrowIfNull(email);
        if (email.MessageId == Guid.Empty) throw new ArgumentException("Message ID is required.");
        var now = clock.GetUtcNow().UtcDateTime;
        db.Add(new NotificationOutbox { Id = email.MessageId, EncryptedPayload = protector.Protect(JsonSerializer.SerializeToUtf8Bytes(email)),
            CreatedAtUtc = now, NextAttemptAtUtc = now });
    }

    public string GetRecipientForReconciliation(byte[] encryptedPayload)
    {
        var email = JsonSerializer.Deserialize<BrevoEmail>(protector.Unprotect(encryptedPayload));
        return email?.Recipient ?? throw new InvalidOperationException("Invalid encrypted notification.");
    }

    public async Task ReconcileAsync(Guid id, Guid requestId, byte[] expectedVersion, bool providerAccepted,
        string reason, string actor, CancellationToken ct)
    {
        if (id == Guid.Empty || requestId == Guid.Empty || expectedVersion.Length != 8 || string.IsNullOrWhiteSpace(reason)
            || reason.Length > 500 || reason.Any(char.IsControl) || string.IsNullOrWhiteSpace(actor))
            throw new System.ComponentModel.DataAnnotations.ValidationException();
        var action = providerAccepted ? "OutboxAccepted" : "OutboxNotSent";
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        await SqlApplicationLock.AcquireAsync(db, "SangRental:Notifications:Outbox", ct);
        var existing = await db.Set<CatalogFleetAuditEvent>().SingleOrDefaultAsync(x => x.CorrelationId == requestId, ct);
        if (existing is not null)
        {
            if (existing.EntityType != "NotificationOutbox" || existing.EntityId != id || existing.ActionCode != action
                || existing.Reason != reason || existing.ActorReference != actor) throw new CatalogFleetRuleException("outbox.request_conflict");
            await transaction.CommitAsync(ct); return;
        }
        var entry = await db.Set<NotificationOutbox>().SingleOrDefaultAsync(x => x.Id == id, ct)
            ?? throw new CatalogFleetRuleException("outbox.not_found");
        if (!entry.RowVersion.SequenceEqual(expectedVersion)) throw new CatalogFleetRuleException("outbox.version_conflict");
        if (entry.Status != "Unknown") throw new CatalogFleetRuleException("outbox.not_unknown");
        entry.Status = providerAccepted ? "Accepted" : "Rejected";
        db.Add(new CatalogFleetAuditEvent { EntityType = "NotificationOutbox", EntityId = id, ActionCode = action,
            ActorReference = actor, OccurredAtUtc = clock.GetUtcNow().UtcDateTime, CorrelationId = requestId, Reason = reason });
        await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
    }

    public async Task<bool> DispatchOneAsync(CancellationToken ct, Guid? onlyId = null)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        Guid id; Guid leaseId; byte[] payload;
        await using (var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct))
        {
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Notifications:Outbox", ct);
            var expired = await db.Set<NotificationOutbox>().Where(x => (onlyId == null || x.Id == onlyId) && x.Status == "Sending" && x.LeaseUntilUtc <= now).ToListAsync(ct);
            foreach (var item in expired) { item.Status = "Unknown"; item.LeaseId = null; item.LeaseUntilUtc = null; }
            var entry = await db.Set<NotificationOutbox>().Where(x => (onlyId == null || x.Id == onlyId) && x.Status == "Pending" && x.NextAttemptAtUtc <= now)
                .OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id).FirstOrDefaultAsync(ct);
            if (entry is null) { await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct); return false; }
            entry.Status = "Sending"; entry.Attempts++; entry.LeaseId = Guid.NewGuid(); entry.LeaseUntilUtc = now.AddMinutes(2);
            id = entry.Id; leaseId = entry.LeaseId.Value; payload = entry.EncryptedPayload;
            await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
        }

        BrevoSendResult result;
        try
        {
            var email = JsonSerializer.Deserialize<BrevoEmail>(protector.Unprotect(payload));
            if (email is null || email.MessageId != id) result = new(BrevoSendStatus.Unknown);
            else if (email.PickupReminderBookingId is Guid bookingId && (email.PickupReminderDeadlineUtc is null
                || clock.GetUtcNow().UtcDateTime >= email.PickupReminderDeadlineUtc
                || !await (from booking in db.Set<Booking>().AsNoTracking() join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                    where booking.Id == bookingId && hold.Status == "Confirmed" && hold.PickupUtc == email.PickupReminderDeadlineUtc
                        && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned")
                    select booking.Id).AnyAsync(ct))) result = new(BrevoSendStatus.Rejected);
            else result = await sender.SendAsync(email, ct);
        }
        catch (Exception) { result = new(BrevoSendStatus.Unknown); }
        // A caller cancellation after dispatch cannot prove whether the provider accepted the message.
        await using (var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, CancellationToken.None))
        {
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Notifications:Outbox", CancellationToken.None);
            var entry = await db.Set<NotificationOutbox>().SingleAsync(x => x.Id == id, CancellationToken.None);
            if (entry.Status == "Sending" && entry.LeaseId == leaseId)
            {
                entry.LeaseId = null; entry.LeaseUntilUtc = null;
                if (result.Status == BrevoSendStatus.Accepted) { entry.Status = "Accepted"; entry.ProviderMessageId = result.ProviderMessageId; }
                else if (result.Status == BrevoSendStatus.Rejected) entry.Status = "Rejected";
                else if (result.Status is BrevoSendStatus.Retryable or BrevoSendStatus.NotConfigured && entry.Attempts < MaxAttempts)
                {
                    entry.Status = "Pending";
                    entry.NextAttemptAtUtc = clock.GetUtcNow().UtcDateTime.AddMinutes(Math.Pow(2, entry.Attempts));
                }
                else entry.Status = "Unknown";
                await db.SaveChangesAsync(CancellationToken.None);
            }
            await transaction.CommitAsync(CancellationToken.None);
        }
        return true;
    }
}
