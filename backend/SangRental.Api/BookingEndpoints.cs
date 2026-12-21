using System.Globalization;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;

namespace SangRental.Api;

public static class BookingEndpoints
{
    public sealed record CreateBooking(Guid RequestId, string ModelCode, string CustomerName, string Phone, string Email,
        string PickupLocation, string ReturnLocation, DateTimeOffset Pickup, DateTimeOffset Return,
        string PaymentChoice, string[]? VoucherCodes);

    public static void MapBookingEndpoints(this WebApplication app)
    {
        app.MapGet("/api/admin/bookings", async (int? page, int? pageSize, SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var p = page ?? 1; var size = pageSize ?? 15;
            if (p is < 1 or > 100000 || size is not (15 or 25 or 50 or 100)) return Results.BadRequest();
            var now = DateTime.UtcNow;
            var rows = await (from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                join vehicle in db.Set<PhysicalVehicle>().AsNoTracking() on hold.PhysicalVehicleId equals vehicle.Id
                orderby booking.CreatedAtUtc descending, booking.Id descending
                select new { booking.Id, booking.CustomerName, booking.Phone, booking.Email, booking.PickupLocation, booking.ReturnLocation,
                    booking.TotalAmount, booking.DueNow, booking.DueAtPickup, booking.PaymentReference, booking.CreatedAtUtc,
                    hold.PickupUtc, hold.ReturnUtc, hold.ExpiresAtUtc, status = hold.Status == "Held" && hold.ExpiresAtUtc <= now ? "Expired" : hold.Status,
                    modelName = model.CommercialName, vehicleCode = vehicle.AssetCode }).Skip((p - 1) * size).Take(size + 1).ToListAsync(ct);
            return Results.Ok(new { items = rows.Take(size), hasNext = rows.Count > size });
        }).RequireAuthorization("AdminAccess");
        app.MapPost("/api/bookings", async (CreateBooking request, HttpContext context, IConfiguration config,
            BookingCreationService service, SangRentalDbContext db, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var account = config["SePay:AccountNumber"];
            var bank = config["SePay:BankCode"];
            if (!config.GetValue<bool>("Booking:Enabled") || !config.GetValue<bool>("SePay:WebhookEnabled")
                || string.IsNullOrWhiteSpace(config["SePay:WebhookApiKey"]) || string.IsNullOrWhiteSpace(account)
                || string.IsNullOrWhiteSpace(bank)) return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            if (!Enum.TryParse<BookingPaymentChoice>(request.PaymentChoice, false, out var choice)
                || !Enum.IsDefined(choice)) return Results.BadRequest();
            var booking = await service.CreateAsync(new BookingCreationRequest(request.RequestId, request.ModelCode,
                request.CustomerName, request.Phone, request.Email, request.PickupLocation, request.ReturnLocation,
                request.Pickup, request.Return, choice, request.VoucherCodes ?? []), ct);
            if (booking is null) return Results.Conflict(new { code = "booking.unavailable" });
            var hold = await db.Set<BookingHold>().AsNoTracking().SingleAsync(x => x.Id == booking.HoldId, ct);
            if (decimal.Truncate(booking.DueNow) != booking.DueNow) return Results.Problem(statusCode: 503, title: "Payment amount unavailable");
            var active = hold.Status == "Held" && hold.ExpiresAtUtc > DateTime.UtcNow;
            var qr = active ? "https://vietqr.app/img?acc=" + Uri.EscapeDataString(account) + "&bank=" + Uri.EscapeDataString(bank)
                + "&amount=" + booking.DueNow.ToString("0", CultureInfo.InvariantCulture)
                + "&des=" + Uri.EscapeDataString(booking.PaymentReference) : null;
            return Results.Ok(new { bookingId = booking.Id, status = hold.Status == "Held" && !active ? "Expired" : hold.Status, hold.ExpiresAtUtc,
                booking.RentalAmount, booking.DiscountAmount, booking.DeliveryFee, booking.TotalAmount,
                booking.DueNow, booking.DueAtPickup, booking.PaymentReference, qrUrl = qr });
        }).AllowAnonymous().RequireRateLimiting("inquiries").WithMetadata(new RequestSizeLimitAttribute(8192));
    }
}
