using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Globalization;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;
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
        }).RequireAuthorization(AdminIdentityServices.ManageReconciliations);
        app.MapGet("/api/admin/payment-reconciliations/{id:long}/history", async (long id, SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!await db.Set<SePayTransaction>().AnyAsync(x => x.Id == id && x.Disposition == "Reconcile", ct)) return Results.NotFound();
            var events = await db.Set<PaymentReconciliationEvent>().AsNoTracking().Where(x => x.TransactionId == id)
                .OrderByDescending(x => x.Sequence).Take(100).Select(x => new { x.Sequence, x.Status, x.Note, x.ActorReference, x.OccurredAtUtc }).ToListAsync(ct);
            return Results.Ok(events);
        }).RequireAuthorization(AdminIdentityServices.ManageReconciliations);
        app.MapPost("/api/admin/payment-reconciliations/{id:long}/history", async (long id, ReconciliationUpdate request,
            PaymentReconciliationService service, CancellationToken ct) =>
        {
            await service.RecordAsync(id, request.RequestId, request.ExpectedSequence, request.Status, request.Note, ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageReconciliations).AddEndpointFilter<SecureMutationFilter>();
        app.MapPost("/api/payments/webhooks/sepay", async (HttpContext context,
            IConfiguration configuration, SePayPaymentService payments, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var enabled = configuration.GetValue<bool>("SePay:WebhookEnabled");
            var account = configuration["SePay:AccountNumber"];
            var mode = configuration["SePay:WebhookAuthMode"] ?? "ApiKey";
            var secret = mode switch { "ApiKey" => configuration["SePay:WebhookApiKey"], "HmacSha256" => configuration["SePay:WebhookSecret"], _ => null };
            if (!enabled || string.IsNullOrWhiteSpace(secret) || string.IsNullOrWhiteSpace(account))
                return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            if (context.Request.ContentLength > 16384) return Results.StatusCode(StatusCodes.Status413PayloadTooLarge);
            using var body = new MemoryStream();
            var buffer = new byte[4096];
            int read;
            while ((read = await context.Request.Body.ReadAsync(buffer, ct)) > 0)
            {
                if (body.Length + read > 16384) return Results.StatusCode(StatusCodes.Status413PayloadTooLarge);
                body.Write(buffer, 0, read);
            }
            var raw = body.ToArray();
            if (mode == "ApiKey")
            {
                var expected = Encoding.UTF8.GetBytes("Apikey " + secret);
                var actual = Encoding.UTF8.GetBytes(context.Request.Headers.Authorization.ToString());
                if (!CryptographicOperations.FixedTimeEquals(expected, actual)) return Results.Unauthorized();
            }
            else
            {
                IResult RejectHmac(string reason)
                {
                    context.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger("SePayWebhook")
                        .LogWarning("SePay HMAC authentication failed: {Reason}", reason);
                    return Results.Unauthorized();
                }
                var timestampHeader = context.Request.Headers["X-SePay-Timestamp"];
                var signatureHeader = context.Request.Headers["X-SePay-Signature"];
                if (timestampHeader.Count != 1 || signatureHeader.Count != 1) return RejectHmac("missing or repeated headers");
                var timestamp = timestampHeader.ToString();
                var signature = signatureHeader.ToString();
                if (!long.TryParse(timestamp, NumberStyles.None, CultureInfo.InvariantCulture, out var seconds)
                    || seconds < DateTimeOffset.UtcNow.ToUnixTimeSeconds() - 300
                    || seconds > DateTimeOffset.UtcNow.ToUnixTimeSeconds() + 300
                    || !signature.StartsWith("sha256=", StringComparison.Ordinal) || signature.Length != 71)
                    return RejectHmac("invalid timestamp or signature format");
                byte[] actual;
                try { actual = Convert.FromHexString(signature[7..]); }
                catch (FormatException) { return RejectHmac("invalid signature encoding"); }
                using var hmac = IncrementalHash.CreateHMAC(HashAlgorithmName.SHA256, Encoding.UTF8.GetBytes(secret));
                hmac.AppendData(Encoding.UTF8.GetBytes(timestamp + "."));
                hmac.AppendData(raw);
                if (!CryptographicOperations.FixedTimeEquals(hmac.GetHashAndReset(), actual)) return RejectHmac("signature mismatch");
            }
            Payload? payload;
            try { payload = JsonSerializer.Deserialize<Payload>(raw, new JsonSerializerOptions(JsonSerializerDefaults.Web)); }
            catch (JsonException) { return Results.BadRequest(); }
            if (payload is null) return Results.BadRequest();
            if (payload.Id <= 0 || payload.TransferAmount <= 0 || payload.TransferAmount > 9999999999999999.99m
                || decimal.Round(payload.TransferAmount, 2) != payload.TransferAmount) return Results.BadRequest();
            await payments.ProcessAsync(new SePayIncomingTransaction(payload.Id, payload.AccountNumber,
                payload.Code, payload.TransferType, payload.TransferAmount), account, ct);
            return Results.Json(new { success = true }, statusCode: StatusCodes.Status201Created);
        }).AllowAnonymous().WithMetadata(new RequestSizeLimitAttribute(16384));
    }
}
