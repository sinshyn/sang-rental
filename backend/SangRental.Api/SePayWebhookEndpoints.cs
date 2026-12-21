using System.Security.Cryptography;
using System.Text;
using SangRental.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;

namespace SangRental.Api;

public static class SePayWebhookEndpoints
{
    public sealed record Payload(long Id, string? AccountNumber, string? Code, string? TransferType, decimal TransferAmount);
    public sealed record ReconciliationUpdate(Guid RequestId, int ExpectedSequence, string? Status, string? Note);

    public static void MapSePayWebhookEndpoints(this WebApplication app)
    {
        app.MapGet("/api/admin/payment-reconciliations", async (int? page, int? pageSize, SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var p = page ?? 1; var size = pageSize ?? 15;
            if (p is < 1 or > 100000 || size is not (15 or 25 or 50 or 100)) return Results.BadRequest();
            var rows = await (from payment in db.Set<SePayTransaction>().AsNoTracking()
                join booking in db.Set<Booking>().AsNoTracking() on payment.BookingId equals (Guid?)booking.Id into matches
                from booking in matches.DefaultIfEmpty()
                where payment.Disposition == "Reconcile"
                orderby payment.ReceivedAtUtc descending, payment.Id descending
                select new { payment.Id, payment.BookingId, payment.Amount, payment.ReconciliationReason, payment.ReceivedAtUtc,
                    paymentReference = booking == null ? null : booking.PaymentReference,
                    customerName = booking == null ? null : booking.CustomerName, phone = booking == null ? null : booking.Phone,
                    latest = db.Set<PaymentReconciliationEvent>().Where(x => x.TransactionId == payment.Id)
                        .OrderByDescending(x => x.Sequence).Select(x => new { x.Status, x.Sequence }).FirstOrDefault() })
                .Skip((p - 1) * size).Take(size + 1).ToListAsync(ct);
            return Results.Ok(new { items = rows.Take(size).Select(x => new { id = x.Id.ToString(System.Globalization.CultureInfo.InvariantCulture),
                x.BookingId, x.Amount, x.ReconciliationReason, x.ReceivedAtUtc, x.paymentReference, x.customerName, x.phone,
                status = x.latest?.Status ?? "Open", sequence = x.latest?.Sequence ?? 0 }), hasNext = rows.Count > size });
        }).RequireAuthorization("AdminAccess");
        app.MapGet("/api/admin/payment-reconciliations/{id:long}/history", async (long id, SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!await db.Set<SePayTransaction>().AnyAsync(x => x.Id == id && x.Disposition == "Reconcile", ct)) return Results.NotFound();
            var events = await db.Set<PaymentReconciliationEvent>().AsNoTracking().Where(x => x.TransactionId == id)
                .OrderByDescending(x => x.Sequence).Take(100).Select(x => new { x.Sequence, x.Status, x.Note, x.ActorReference, x.OccurredAtUtc }).ToListAsync(ct);
            return Results.Ok(events);
        }).RequireAuthorization("AdminAccess");
        app.MapPost("/api/admin/payment-reconciliations/{id:long}/history", async (long id, ReconciliationUpdate request,
            PaymentReconciliationService service, CancellationToken ct) =>
        {
            await service.RecordAsync(id, request.RequestId, request.ExpectedSequence, request.Status, request.Note, ct);
            return Results.NoContent();
        }).RequireAuthorization("AdminAccess").AddEndpointFilter<SecureMutationFilter>();
        app.MapPost("/api/payments/webhooks/sepay", async (Payload payload, HttpContext context,
            IConfiguration configuration, SePayPaymentService payments, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var enabled = configuration.GetValue<bool>("SePay:WebhookEnabled");
            var apiKey = configuration["SePay:WebhookApiKey"];
            var account = configuration["SePay:AccountNumber"];
            if (!enabled || string.IsNullOrWhiteSpace(apiKey) || string.IsNullOrWhiteSpace(account))
                return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            var authorization = context.Request.Headers.Authorization.ToString();
            var expected = Encoding.UTF8.GetBytes("Apikey " + apiKey);
            var actual = Encoding.UTF8.GetBytes(authorization);
            if (!CryptographicOperations.FixedTimeEquals(expected, actual)) return Results.Unauthorized();
            if (payload.Id <= 0 || payload.TransferAmount <= 0 || payload.TransferAmount > 9999999999999999.99m
                || decimal.Round(payload.TransferAmount, 2) != payload.TransferAmount) return Results.BadRequest();
            await payments.ProcessAsync(new SePayIncomingTransaction(payload.Id, payload.AccountNumber,
                payload.Code, payload.TransferType, payload.TransferAmount), account, ct);
            return Results.Json(new { success = true }, statusCode: StatusCodes.Status201Created);
        }).AllowAnonymous().WithMetadata(new RequestSizeLimitAttribute(16384));
    }
}
