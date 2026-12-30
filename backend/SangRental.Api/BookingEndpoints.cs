using System.Globalization;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Antiforgery;
using System.Security.Claims;
using SangRental.Infrastructure.Security;
using SangRental.Application.CatalogFleet;
using System.Data;
using Microsoft.AspNetCore.DataProtection;
using System.Security.Cryptography;

namespace SangRental.Api;

public static class BookingEndpoints
{
    public sealed record CreateBooking(Guid RequestId, string ModelCode, string CustomerName, string Phone, string Email,
        string PickupLocation, string ReturnLocation, DateTimeOffset Pickup, DateTimeOffset Return,
        string PaymentChoice, string[]? VoucherCodes, DateOnly? DateOfBirth = null, bool StatusOnly = false, string? CustomerNote = null, string? IdentityNumber = null, BookingVatDetails? Vat = null);
    public sealed record CancelBooking(bool VehicleNotHandedOver);
    public sealed record ReconcileManualPayment(decimal VerifiedAmount);
    public sealed record MarkBookingListViewed(DateTimeOffset AsOfUtc);

    public static void MapBookingEndpoints(this WebApplication app)
    {
        app.MapPost("/api/bookings/resume", async (HttpContext context, IConfiguration config, IDataProtectionProvider protection, SangRentalDbContext db, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var token = context.Request.Headers["X-Booking-Resume"].ToString();
            if (token.Length is < 1 or > 2048) return Results.Unauthorized();
            Guid id; string[] claims;
            try { claims = protection.CreateProtector("SangRental.BookingResume.v1").ToTimeLimitedDataProtector().Unprotect(token).Split('|'); if (claims.Length != 2 || !Guid.TryParse(claims[0], out id)) return Results.Unauthorized(); }
            catch (CryptographicException) { return Results.Unauthorized(); }
            if (claims[1] != "guest")
            {
                var auth = await context.AuthenticateAsync(CustomerIdentityServices.Scheme);
                if (!auth.Succeeded || auth.Principal?.FindFirstValue(ClaimTypes.NameIdentifier) != claims[1]) return Results.Unauthorized();
            }
            var booking = await db.Set<Booking>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == id, ct);
            if (booking is null) return Results.NotFound();
            var hold = await db.Set<BookingHold>().AsNoTracking().SingleAsync(x => x.Id == booking.HoldId, ct);
            var modelCode = await db.Set<VehicleModel>().AsNoTracking().Where(x => x.Id == hold.VehicleModelId).Select(x => x.Code).SingleAsync(ct);
            var account = config["SePay:AccountNumber"]; var bank = config["SePay:BankCode"];
            var active = hold.Status == "Held" && hold.ExpiresAtUtc > DateTime.UtcNow;
            var qr = active && !string.IsNullOrWhiteSpace(account) && !string.IsNullOrWhiteSpace(bank) ? "https://vietqr.app/img?acc=" + Uri.EscapeDataString(account) + "&bank=" + Uri.EscapeDataString(bank) + "&amount=" + booking.DueNow.ToString("0", CultureInfo.InvariantCulture) + "&des=" + Uri.EscapeDataString(booking.PaymentReference) : null;
            var online = hold.Status == "Confirmed" ? await db.Set<SePayTransaction>().AsNoTracking().Where(x => x.BookingId == id && x.Disposition == "Confirmed").Select(x => new { x.Amount, x.ReceivedAtUtc }).FirstOrDefaultAsync(ct) : null;
            var manual = hold.Status == "Confirmed" && online is null ? await db.Set<CatalogFleetAuditEvent>().AsNoTracking().Where(x => x.EntityType == "Booking" && x.EntityId == id && x.ActionCode == "ManualPaymentDueNowConfirmed").OrderBy(x => x.OccurredAtUtc).Select(x => (DateTime?)x.OccurredAtUtc).FirstOrDefaultAsync(ct) : null;
            return Results.Ok(new { modelCode, bookingId = id, status = hold.Status == "Held" && !active ? "Cancelled" : hold.Status, hold.ExpiresAtUtc, booking.RentalAmount, booking.DiscountAmount, booking.DeliveryFee, booking.TotalAmount, booking.DueNow, booking.DueAtPickup, booking.PaymentReference, createdAtUtc = DateTime.SpecifyKind(booking.CreatedAtUtc, DateTimeKind.Utc), qrUrl = qr, paymentBank = active ? bank : null, paymentAccountNumber = active ? account : null, paymentAccountName = active ? config["SePay:AccountName"] : null, confirmedPaymentAmount = online?.Amount ?? (manual.HasValue ? booking.DueNow : (decimal?)null), confirmedPaymentAtUtc = online is not null ? DateTime.SpecifyKind(online.ReceivedAtUtc, DateTimeKind.Utc) : manual.HasValue ? DateTime.SpecifyKind(manual.Value, DateTimeKind.Utc) : (DateTime?)null, customerName = booking.CustomerName, booking.Phone, booking.Email, booking.PickupLocation, booking.ReturnLocation, pickup = DateTime.SpecifyKind(hold.PickupUtc, DateTimeKind.Utc), dropoff = DateTime.SpecifyKind(hold.ReturnUtc, DateTimeKind.Utc) });
        }).AllowAnonymous().RequireRateLimiting("inquiries");
        app.MapGet("/api/customer/bookings", async (int? page, SangRentalDbContext db, HttpContext context, IConfiguration config, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!config.GetValue<bool>("CustomerIdentity:Enabled")) return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            if (!Guid.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var customerId)) return Results.Unauthorized();
            var number = page ?? 1;
            if (number is < 1 or > 100000) return Results.BadRequest();
            var now = DateTime.UtcNow;
            var rows = await (from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                where booking.CustomerId == customerId
                orderby booking.CreatedAtUtc descending, booking.Id descending
                select new { booking.Id, booking.PaymentReference, modelName = model.CommercialName, hold.PickupUtc, hold.ReturnUtc,
                    status = hold.Status == "Held" && hold.ExpiresAtUtc <= now ? "Cancelled" : hold.Status,
                    handedOver = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleHandedOver"),
                    returned = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned"),
                    booking.TotalAmount, booking.CreatedAtUtc }).Skip((number - 1) * 15).Take(16).ToListAsync(ct);
            var items = rows.Take(15).Select(row => new { row.Id, row.PaymentReference, row.modelName,
                pickupUtc = DateTime.SpecifyKind(row.PickupUtc, DateTimeKind.Utc),
                returnUtc = DateTime.SpecifyKind(row.ReturnUtc, DateTimeKind.Utc), row.status, row.handedOver, row.returned,
                row.TotalAmount, createdAtUtc = DateTime.SpecifyKind(row.CreatedAtUtc, DateTimeKind.Utc) });
            return Results.Ok(new { items, hasNext = rows.Count > 15 });
        }).RequireAuthorization(CustomerIdentityServices.Scheme);
        app.MapGet("/api/customer/bookings/{bookingId:guid}", async (Guid bookingId, SangRentalDbContext db, HttpContext context, IConfiguration config, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            if (!config.GetValue<bool>("CustomerIdentity:Enabled")) return Results.StatusCode(503);
            if (!Guid.TryParse(context.User.FindFirstValue(ClaimTypes.NameIdentifier), out var customerId)) return Results.Unauthorized();
            var now = DateTime.UtcNow;
            var item = await (from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                join vehicle in db.Set<PhysicalVehicle>().AsNoTracking() on hold.PhysicalVehicleId equals vehicle.Id
                where booking.Id == bookingId && booking.CustomerId == customerId
                select new { booking.Id, booking.PaymentReference, booking.CustomerName, booking.Phone, booking.Email, booking.CreatedAtUtc,
                    booking.PickupLocation, booking.ReturnLocation, hold.PickupUtc, hold.ReturnUtc,
                    status = hold.Status == "Held" && hold.ExpiresAtUtc <= now ? "Cancelled" : hold.Status,
                    modelName = model.CommercialName, vehicle.ColorName,
                    licensePlate = db.Set<VehicleRegistration>().Where(r => r.PhysicalVehicleId == vehicle.Id && r.ValidFromUtc <= now && (r.ValidToUtc == null || r.ValidToUtc > now)).OrderByDescending(r => r.ValidFromUtc).Select(r => r.PlateDisplay).FirstOrDefault(),
                    image = db.Set<VehicleModelImage>().Where(i => i.VehicleModelId == model.Id && i.IsPrimary && i.IsVisible && i.RetiredAtUtc == null).Select(i => new { i.Id, i.StorageKey }).FirstOrDefault(),
                    booking.DailyRate, booking.ChargeableDays, booking.RentalAmount, booking.DiscountAmount, booking.DeliveryFee, booking.TotalAmount, booking.DueNow, booking.DueAtPickup, booking.PaymentChoice,
                    online = db.Set<SePayTransaction>().Where(t => t.BookingId == booking.Id && t.Disposition == "Confirmed").Sum(t => (decimal?)t.Amount) ?? 0m,
                    onlinePaidAt = db.Set<SePayTransaction>().Where(t => t.BookingId == booking.Id && t.Disposition == "Confirmed").Min(t => (DateTime?)t.ReceivedAtUtc),
                    manualPaidAt = db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "ManualPaymentConfirmed").Min(a => (DateTime?)a.OccurredAtUtc),
                    handedOverAt = db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleHandedOver").Min(a => (DateTime?)a.OccurredAtUtc),
                    returnedAt = db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned").Min(a => (DateTime?)a.OccurredAtUtc),
                    manual = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "ManualPaymentConfirmed"),
                    manualRecorded = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "ManualPaymentDueNowConfirmed"),
                    balancePaid = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "HandoverBalanceConfirmed"),
                    handedOver = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleHandedOver"),
                    returned = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned") }).SingleOrDefaultAsync(ct);
            if (item is null) return Results.NotFound();
            var paidAt = item.onlinePaidAt.HasValue && item.manualPaidAt.HasValue
                ? (item.onlinePaidAt.Value <= item.manualPaidAt.Value ? item.onlinePaidAt : item.manualPaidAt)
                : item.onlinePaidAt ?? item.manualPaidAt;
            return Results.Ok(new { item.Id, item.PaymentReference, item.CustomerName, item.Phone, item.Email,
                createdAtUtc = DateTime.SpecifyKind(item.CreatedAtUtc, DateTimeKind.Utc), pickupUtc = DateTime.SpecifyKind(item.PickupUtc, DateTimeKind.Utc), returnUtc = DateTime.SpecifyKind(item.ReturnUtc, DateTimeKind.Utc),
                paidAtUtc = paidAt.HasValue ? DateTime.SpecifyKind(paidAt.Value, DateTimeKind.Utc) : (DateTime?)null,
                handedOverAtUtc = item.handedOverAt.HasValue ? DateTime.SpecifyKind(item.handedOverAt.Value, DateTimeKind.Utc) : (DateTime?)null,
                returnedAtUtc = item.returnedAt.HasValue ? DateTime.SpecifyKind(item.returnedAt.Value, DateTimeKind.Utc) : (DateTime?)null,
                item.PickupLocation, item.ReturnLocation, item.status, item.handedOver, item.returned, item.modelName, item.ColorName, item.licensePlate,
                imageId = item.image?.Id, imageFileName = item.image is null ? null : Path.GetFileName(item.image.StorageKey),
                item.DailyRate, item.ChargeableDays, item.RentalAmount, item.DiscountAmount, item.DeliveryFee, item.TotalAmount, item.DueNow, item.DueAtPickup, item.PaymentChoice,
                verifiedAmount = RecordedBookingPayment.Amount(item.TotalAmount, item.DueNow, item.online, item.manual, item.manualRecorded, item.balancePaid) });
        }).RequireAuthorization(CustomerIdentityServices.Scheme);
        app.MapGet("/api/admin/dashboard/today", async (SangRentalDbContext db, CustomerIdentityDbContext customers, HttpContext context, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var now = clock.GetUtcNow().UtcDateTime;
            var start = now.AddHours(7).Date.AddHours(-7);
            var end = start.AddDays(1);
            var newBookings = await db.Set<Booking>().AsNoTracking().CountAsync(x => x.CreatedAtUtc >= start && x.CreatedAtUtc < end && x.CreatedAtUtc <= now, ct);
            var newCustomers = await customers.Users.AsNoTracking().CountAsync(x => x.CreatedAtUtc >= start && x.CreatedAtUtc < end && x.CreatedAtUtc <= now, ct);
            return Results.Ok(new { newBookings, newCustomers });
        }).RequireAuthorization("AdminAccess");
        app.MapGet("/api/admin/dashboard/revenue", async (SangRentalDbContext db, HttpContext context, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var now = clock.GetUtcNow().UtcDateTime;
            var localToday = now.AddHours(7).Date;
            var yearStart = new DateTime(localToday.Year, 1, 1);
            var start = (yearStart < localToday.AddDays(-29) ? yearStart : localToday.AddDays(-29)).AddHours(-7);
            var online = await (from payment in db.Set<SePayTransaction>().AsNoTracking()
                join booking in db.Set<Booking>().AsNoTracking() on payment.BookingId equals (Guid?)booking.Id
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                join category in db.Set<VehicleCategory>().AsNoTracking() on model.VehicleCategoryId equals category.Id
                where payment.Disposition == "Confirmed" && payment.ReceivedAtUtc >= start && payment.ReceivedAtUtc <= now
                select new { at = payment.ReceivedAtUtc, payment.Amount, categoryId = category.Id, name = db.Set<VehicleCategoryTranslation>().Where(t => t.VehicleCategoryId == category.Id && t.Locale == "vi").Select(t => t.Name).FirstOrDefault(), category.Code }).ToListAsync(ct);
            var manual = await (from entry in db.Set<CatalogFleetAuditEvent>().AsNoTracking()
                join booking in db.Set<Booking>().AsNoTracking() on entry.EntityId equals booking.Id
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                join category in db.Set<VehicleCategory>().AsNoTracking() on model.VehicleCategoryId equals category.Id
                where entry.EntityType == "Booking" && (entry.ActionCode == "ManualPaymentDueNowConfirmed" || entry.ActionCode == "HandoverBalanceConfirmed") && entry.OccurredAtUtc >= start && entry.OccurredAtUtc <= now
                select new { at = entry.OccurredAtUtc, entry.Reason, categoryId = category.Id, name = db.Set<VehicleCategoryTranslation>().Where(t => t.VehicleCategoryId == category.Id && t.Locale == "vi").Select(t => t.Name).FirstOrDefault(), category.Code }).ToListAsync(ct);
            var amounts = online.Select(x => (x.at, x.Amount, x.categoryId, name: x.name ?? x.Code)).ToList();
            foreach (var item in manual)
            {
                if (!decimal.TryParse(item.Reason, NumberStyles.Number, CultureInfo.InvariantCulture, out var amount) || amount < 0) return Results.Problem("Không thể tổng hợp do dữ liệu xác nhận thanh toán không hợp lệ.");
                amounts.Add((item.at, amount, item.categoryId, item.name ?? item.Code));
            }
            var local = amounts.Select(x => (day: x.at.AddHours(7).Date, x.Amount, x.categoryId, x.name)).ToList();
            var monthly = Enumerable.Range(1, 12).Select(month => new { month, amount = local.Where(x => x.day.Year == localToday.Year && x.day.Month == month).Sum(x => x.Amount) });
            var daily = Enumerable.Range(0, 7).Select(i => localToday.AddDays(i - 6)).Select(day => new { date = day.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), amount = local.Where(x => x.day == day).Sum(x => x.Amount) });
            var categories = local.Where(x => x.day >= localToday.AddDays(-29)).GroupBy(x => new { x.categoryId, x.name }).Select(g => new { g.Key.categoryId, g.Key.name, amount = g.Sum(x => x.Amount) }).OrderByDescending(x => x.amount);
            return Results.Ok(new { year = localToday.Year, monthly, daily, categories });
        }).RequireAuthorization("AdminAccess");
        app.MapGet("/api/admin/dashboard/model-categories", async (SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var models = await (from category in db.Set<VehicleCategory>().AsNoTracking()
                from model in db.Set<VehicleModel>().AsNoTracking().Where(x => x.VehicleCategoryId == category.Id).DefaultIfEmpty()
                select new { modelId = (Guid?)model.Id, categoryId = category.Id,
                    categoryName = db.Set<VehicleCategoryTranslation>().Where(t => t.VehicleCategoryId == category.Id && t.Locale == "vi").Select(t => t.Name).FirstOrDefault(), category.Code }).ToListAsync(ct);
            return Results.Ok(models.Select(x => new { x.modelId, x.categoryId, categoryName = x.categoryName ?? x.Code }));
        }).RequireAuthorization("AdminAccess");
        app.MapGet("/api/admin/dashboard/top-rented-models", async (SangRentalDbContext db, HttpContext context, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var now = clock.GetUtcNow().UtcDateTime;
            var localNow = now.AddHours(7);
            var monthStart = new DateTime(localNow.Year, localNow.Month, 1).AddHours(-7);
            var query = from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                where hold.Status == "Confirmed" && hold.PickupUtc >= monthStart && hold.PickupUtc <= now
                select new { model.Id, model.CommercialName };
            var total = await query.CountAsync(ct);
            var items = await query.GroupBy(x => new { x.Id, x.CommercialName })
                .Select(group => new { modelId = group.Key.Id, name = group.Key.CommercialName, rentals = group.Count() })
                .OrderByDescending(x => x.rentals).ThenBy(x => x.name).ThenBy(x => x.modelId).Take(5).ToListAsync(ct);
            var modelIds = items.Select(x => x.modelId).ToArray();
            var images = await db.Set<VehicleModelImage>().AsNoTracking()
                .Where(x => modelIds.Contains(x.VehicleModelId) && x.IsPrimary && x.RetiredAtUtc == null)
                .Select(x => new { x.VehicleModelId, x.Id }).ToListAsync(ct);
            return Results.Ok(new { month = localNow.Month, year = localNow.Year, total, items = items.Select(x => new
                { x.modelId, x.name, x.rentals, imageId = images.Where(i => i.VehicleModelId == x.modelId).Select(i => (Guid?)i.Id).FirstOrDefault() }) });
        }).RequireAuthorization("AdminAccess");
        app.MapGet("/api/admin/dashboard/schedule", async (SangRentalDbContext db, HttpContext context, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var now = clock.GetUtcNow().UtcDateTime;
            var start = now.AddHours(7).Date.AddHours(-7);
            var end = start.AddDays(1);
            var confirmed = from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                where hold.Status == "Confirmed"
                select new { booking.Id, booking.PaymentReference, booking.CustomerName, booking.Phone,
                    booking.PickupLocation, booking.ReturnLocation, hold.PickupUtc, hold.ReturnUtc, modelName = model.CommercialName,
                    licensePlate = db.Set<VehicleRegistration>().Where(r => r.PhysicalVehicleId == hold.PhysicalVehicleId && r.ValidFromUtc <= now && (r.ValidToUtc == null || r.ValidToUtc > now)).OrderByDescending(r => r.ValidFromUtc).Select(r => r.PlateDisplay).FirstOrDefault(),
                    returned = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned") };
            var deliveries = confirmed.Where(x => x.PickupUtc >= start && x.PickupUtc < end);
            var returns = confirmed.Where(x => x.ReturnUtc >= start && x.ReturnUtc < end);
            var active = confirmed.Where(x => !x.returned && x.PickupUtc <= now);
            var due = active.Where(x => x.ReturnUtc >= now && x.ReturnUtc <= now.AddHours(24));
            var late = active.Where(x => x.ReturnUtc < now);
            var deliveryCount = await deliveries.CountAsync(ct);
            var returnCount = await returns.CountAsync(ct);
            var dueCount = await due.CountAsync(ct);
            var lateCount = await late.CountAsync(ct);
            var deliveryItems = await deliveries.OrderBy(x => x.PickupUtc).ThenBy(x => x.Id).Take(100).ToListAsync(ct);
            var returnItems = await returns.OrderBy(x => x.ReturnUtc).ThenBy(x => x.Id).Take(100).ToListAsync(ct);
            var dueItems = await due.OrderBy(x => x.ReturnUtc).ThenBy(x => x.Id).Take(10).ToListAsync(ct);
            var lateItems = await late.OrderBy(x => x.ReturnUtc).ThenBy(x => x.Id).Take(10).ToListAsync(ct);
            return Results.Ok(new { nowUtc = now, deliveryCount, returnCount, dueCount, lateCount, deliveryItems, returnItems, dueItems, lateItems });
        }).RequireAuthorization("AdminAccess");
        app.MapGet("/api/admin/rentals", async (int? page, int? pageSize, string? search, string? filter, string? orderCode, string? plate, SangRentalDbContext db, HttpContext context, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var p = page ?? 1; var size = pageSize ?? 15; search = search?.Trim(); orderCode = orderCode?.Trim(); plate = plate?.Trim();
            if (p is < 1 or > 100000 || size is not (15 or 25 or 50 or 100) || search?.Length > 150 || orderCode?.Length > 150 || plate?.Length > 32 || filter is not (null or "overdue" or "dueSoon")) return Results.BadRequest();
            var now = clock.GetUtcNow().UtcDateTime;
            var dueSoon = now.AddHours(24);
            var query = from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                where hold.Status == "Confirmed" && hold.PickupUtc <= now
                    && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned")
                select new { booking.Id, booking.PaymentReference, booking.CustomerName, booking.Phone, modelName = model.CommercialName, modelId = model.Id,
                    modelImageId = db.Set<VehicleModelImage>().Where(i => i.VehicleModelId == model.Id && i.IsPrimary && i.RetiredAtUtc == null).Select(i => (Guid?)i.Id).FirstOrDefault(),
                    hold.PickupUtc, hold.ReturnUtc, hold.PhysicalVehicleId,
                    licensePlate = db.Set<VehicleRegistration>().Where(r => r.PhysicalVehicleId == hold.PhysicalVehicleId && r.ValidFromUtc <= now && (r.ValidToUtc == null || r.ValidToUtc > now)).OrderByDescending(r => r.ValidFromUtc).Select(r => r.PlateDisplay).FirstOrDefault() };
            var total = await query.CountAsync(ct);
            var overdue = await query.CountAsync(x => x.ReturnUtc < now, ct);
            var approaching = await query.CountAsync(x => x.ReturnUtc >= now && x.ReturnUtc < dueSoon, ct);
            if (!string.IsNullOrEmpty(search)) query = query.Where(x => x.CustomerName.Contains(search) || x.Phone.Contains(search) || x.PaymentReference.Contains(search) || x.licensePlate != null && x.licensePlate.Contains(search));
            if (!string.IsNullOrEmpty(orderCode)) query = query.Where(x => x.PaymentReference.Contains(orderCode));
            if (!string.IsNullOrEmpty(plate)) query = query.Where(x => x.licensePlate != null && x.licensePlate.Contains(plate));
            if (filter == "overdue") query = query.Where(x => x.ReturnUtc < now);
            else if (filter == "dueSoon") query = query.Where(x => x.ReturnUtc >= now && x.ReturnUtc < dueSoon);
            var rows = await query.OrderBy(x => x.ReturnUtc).ThenBy(x => x.Id).Skip((p - 1) * size).Take(size + 1).ToListAsync(ct);
            return Results.Ok(new { items = rows.Take(size), hasNext = rows.Count > size, total, overdue, dueSoon = approaching, nowUtc = now, columnFiltersSupported = true });
        }).RequireAuthorization(AdminIdentityServices.ViewRentals);
        app.MapGet("/api/admin/bookings/unread-count", async (SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            var cutoff = await db.Set<CatalogFleetAuditEvent>().AsNoTracking()
                .Where(a => a.EntityType == "BookingList" && a.EntityId == Guid.Empty && a.ActionCode == "AdminBookingListViewed")
                .MaxAsync(a => (DateTime?)a.OccurredAtUtc, ct);
            var count = await db.Set<Booking>().AsNoTracking().CountAsync(booking =>
                (cutoff == null || booking.CreatedAtUtc > cutoff) &&
                !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "AdminBookingViewed"), ct);
            return Results.Ok(new { count });
        }).RequireAuthorization(AdminIdentityServices.ManageOrders);
        app.MapPost("/api/admin/bookings/list-viewed", async (MarkBookingListViewed request, SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock, CancellationToken ct) =>
        {
            var now = clock.GetUtcNow();
            if (request.AsOfUtc == default || request.AsOfUtc > now) return Results.BadRequest();
            await BookingViewedService.MarkListAsync(db, actors.GetRequiredActor().Reference, request.AsOfUtc.UtcDateTime, ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageOrders).AddEndpointFilter<SecureMutationFilter>();
        app.MapPost("/api/admin/bookings/{bookingId:guid}/viewed", async (Guid bookingId, SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            return await BookingViewedService.MarkAsync(db, bookingId, actor.Reference, clock.GetUtcNow().UtcDateTime, ct) ? Results.NoContent() : Results.NotFound();
        }).RequireAuthorization(AdminIdentityServices.ManageOrders).AddEndpointFilter<SecureMutationFilter>();
        app.MapGet("/api/admin/bookings/returns-due", async (SangRentalDbContext db, HttpContext context, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var now = clock.GetUtcNow().UtcDateTime;
            var count = await (from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                where hold.Status == "Confirmed" && hold.ReturnUtc <= now
                    && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned")
                select booking.Id).CountAsync(ct);
            return Results.Ok(new { count });
        }).RequireAuthorization(AdminIdentityServices.ManageOrders);
        app.MapGet("/api/admin/bookings", async (int? page, int? pageSize, string? search, string? status, string? sort, string? paymentType, string? orderCode, string? plate, Guid? categoryId, SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var p = page ?? 1; var size = pageSize ?? 15;
            if (p is < 1 or > 100000 || size is not (15 or 25 or 50 or 100)) return Results.BadRequest();
            search = search?.Trim();
            orderCode = orderCode?.Trim(); plate = plate?.Trim();
            if (search?.Length > 150 || orderCode?.Length > 150 || plate?.Length > 32 || status is not (null or "Held" or "Confirmed" or "Handover" or "Overdue" or "Cancelled" or "Returned") || sort is not (null or "newest" or "oldest") || paymentType is not (null or "Qr" or "Admin")) return Results.BadRequest();
            var now = DateTime.UtcNow;
            var query = (from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                join vehicle in db.Set<PhysicalVehicle>().AsNoTracking() on hold.PhysicalVehicleId equals vehicle.Id
                select new { booking.Id, booking.CustomerName, booking.Phone, booking.Email, booking.DateOfBirth, booking.PickupLocation, booking.ReturnLocation,
                    booking.TotalAmount, booking.DueNow, booking.DueAtPickup, booking.PaymentReference, booking.CreatedAtUtc,
                    verifiedOnlineAmount = db.Set<SePayTransaction>().Where(t => t.BookingId == booking.Id && t.Disposition == "Confirmed").Sum(t => (decimal?)t.Amount) ?? 0m,
                    manuallyPaid = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "ManualPaymentConfirmed"),
                    manualDueNowRecorded = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "ManualPaymentDueNowConfirmed"),
                    balancePaid = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "HandoverBalanceConfirmed"),
                    hold.PickupUtc, hold.ReturnUtc, hold.ExpiresAtUtc, status = hold.Status == "Held" && hold.ExpiresAtUtc <= now ? "Cancelled" : hold.Status,
                    modelName = model.CommercialName, modelId = model.Id,
                    modelImageId = db.Set<VehicleModelImage>().Where(i => i.VehicleModelId == model.Id && i.IsPrimary && i.RetiredAtUtc == null).Select(i => (Guid?)i.Id).FirstOrDefault(),
                    vehicleCode = vehicle.AssetCode, categoryId = model.VehicleCategoryId,
                    licensePlate = db.Set<VehicleRegistration>().Where(r => r.PhysicalVehicleId == vehicle.Id && r.ValidFromUtc <= now && (r.ValidToUtc == null || r.ValidToUtc > now)).OrderByDescending(r => r.ValidFromUtc).Select(r => r.PlateDisplay).FirstOrDefault(),
                    handedOver = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleHandedOver"),
                    returned = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned") });
            if (!string.IsNullOrEmpty(search)) query = query.Where(x => x.PaymentReference.Contains(search) || x.CustomerName.Contains(search) || x.Phone.Contains(search) || x.modelName.Contains(search));
            if (!string.IsNullOrEmpty(orderCode)) query = query.Where(x => x.PaymentReference.Contains(orderCode));
            if (!string.IsNullOrEmpty(plate)) query = query.Where(x => x.licensePlate != null && x.licensePlate.Contains(plate));
            if (categoryId.HasValue) query = query.Where(x => x.categoryId == categoryId.Value);
            if (paymentType == "Qr") query = query.Where(x => x.verifiedOnlineAmount > 0);
            else if (paymentType == "Admin") query = query.Where(x => x.manuallyPaid);
            var total = await query.CountAsync(ct);
            var counts = new[] {
                new { status = "Held", returned = false, count = await query.CountAsync(x => !x.returned && x.status == "Held", ct) },
                new { status = "Confirmed", returned = false, count = await query.CountAsync(x => !x.returned && !x.handedOver && x.status == "Confirmed" && !(x.PickupUtc <= now && x.ReturnUtc < now), ct) },
                new { status = "Handover", returned = false, count = await query.CountAsync(x => !x.returned && x.handedOver && x.status == "Confirmed" && !(x.PickupUtc <= now && x.ReturnUtc < now), ct) },
                new { status = "Overdue", returned = false, count = await query.CountAsync(x => !x.returned && x.status == "Confirmed" && x.PickupUtc <= now && x.ReturnUtc < now, ct) },
                new { status = "Cancelled", returned = false, count = await query.CountAsync(x => !x.returned && x.status == "Cancelled", ct) },
                new { status = "Returned", returned = true, count = await query.CountAsync(x => x.returned, ct) }
            };
            if (status == "Returned") query = query.Where(x => x.returned);
            else if (status == "Handover") query = query.Where(x => !x.returned && x.handedOver && x.status == "Confirmed" && !(x.PickupUtc <= now && x.ReturnUtc < now));
            else if (status == "Confirmed") query = query.Where(x => !x.returned && !x.handedOver && x.status == "Confirmed" && !(x.PickupUtc <= now && x.ReturnUtc < now));
            else if (status == "Overdue") query = query.Where(x => !x.returned && x.status == "Confirmed" && x.PickupUtc <= now && x.ReturnUtc < now);
            else if (status == "Cancelled") query = query.Where(x => !x.returned && x.status == "Cancelled");
            else if (status is not null) query = query.Where(x => !x.returned && x.status == status);
            query = sort == "oldest" ? query.OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id) : query.OrderByDescending(x => x.CreatedAtUtc).ThenByDescending(x => x.Id);
            var rows = await query.Skip((p - 1) * size).Take(size + 1).ToListAsync(ct);
            var categoryRows = await (from category in db.Set<VehicleCategory>().AsNoTracking()
                where db.Set<VehicleModel>().Any(m => m.VehicleCategoryId == category.Id && db.Set<BookingHold>().Any(h => h.VehicleModelId == m.Id && db.Set<Booking>().Any(b => b.HoldId == h.Id)))
                select new { category.Id, category.Code, name = db.Set<VehicleCategoryTranslation>().Where(t => t.VehicleCategoryId == category.Id && t.Locale == "vi").Select(t => t.Name).FirstOrDefault() }).ToListAsync(ct);
            var categories = categoryRows.Select(x => new { x.Id, name = x.name ?? x.Code }).OrderBy(x => x.name, StringComparer.Create(new CultureInfo("vi-VN"), true));
            return Results.Ok(new { items = rows.Take(size), hasNext = rows.Count > size, total, counts, paymentFilterSupported = true, columnFiltersSupported = true, categories, viewCutoffUtc = DateTime.SpecifyKind(now, DateTimeKind.Utc) });
        }).RequireAuthorization(AdminIdentityServices.ManageOrders);
        app.MapGet("/api/admin/bookings/{bookingId:guid}", async (Guid bookingId, SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            var now = DateTime.UtcNow;
            var item = await (from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                join vehicle in db.Set<PhysicalVehicle>().AsNoTracking() on hold.PhysicalVehicleId equals vehicle.Id
                where booking.Id == bookingId
                let onlinePaidAt = db.Set<SePayTransaction>().Where(t => t.BookingId == booking.Id && t.Disposition == "Confirmed").Min(t => (DateTime?)t.ReceivedAtUtc)
                let manualPaidAt = db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "ManualPaymentConfirmed").Min(a => (DateTime?)a.OccurredAtUtc)
                select new { booking.Id, booking.CustomerName, booking.Phone, booking.Email, booking.DateOfBirth, booking.CustomerNote, booking.VatCompanyName, booking.VatTaxCode, booking.VatEmail, booking.VatAddress, booking.PickupLocation, booking.ReturnLocation,
                    booking.TotalAmount, booking.DailyRate, booking.ChargeableDays, booking.RentalAmount, booking.DiscountAmount, booking.DeliveryFee,
                    booking.DueNow, booking.DueAtPickup, booking.PaymentChoice, booking.PaymentReference, booking.CreatedAtUtc,
                    verifiedOnlineAmount = db.Set<SePayTransaction>().Where(t => t.BookingId == booking.Id && t.Disposition == "Confirmed").Sum(t => (decimal?)t.Amount) ?? 0m,
                    manuallyPaid = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "ManualPaymentConfirmed"),
                    manualDueNowRecorded = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "ManualPaymentDueNowConfirmed"),
                    balancePaid = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "HandoverBalanceConfirmed"),
                    hold.PickupUtc, hold.ReturnUtc, hold.ExpiresAtUtc, status = hold.Status == "Held" && hold.ExpiresAtUtc <= now ? "Cancelled" : hold.Status,
                    modelName = model.CommercialName, modelId = model.Id, vehicle.ColorName,
                    modelImageId = db.Set<VehicleModelImage>().Where(i => i.VehicleModelId == model.Id && i.IsPrimary && i.RetiredAtUtc == null).Select(i => (Guid?)i.Id).FirstOrDefault(), vehicleCode = vehicle.AssetCode,
                    licensePlate = db.Set<VehicleRegistration>().Where(r => r.PhysicalVehicleId == vehicle.Id && r.ValidFromUtc <= now && (r.ValidToUtc == null || r.ValidToUtc > now)).OrderByDescending(r => r.ValidFromUtc).Select(r => r.PlateDisplay).FirstOrDefault(),
                    paidAtUtc = onlinePaidAt == null ? manualPaidAt : manualPaidAt == null || onlinePaidAt <= manualPaidAt ? onlinePaidAt : manualPaidAt,
                    handedOverAtUtc = db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleHandedOver").Min(a => (DateTime?)a.OccurredAtUtc),
                    returnedAtUtc = db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned").Min(a => (DateTime?)a.OccurredAtUtc),
                    handedOver = db.Set<HandoverRecord>().Any(h => h.BookingId == booking.Id),
                    returned = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned") }).SingleOrDefaultAsync(ct);
            return item is null ? Results.NotFound() : Results.Ok(item);
        }).RequireAuthorization(AdminIdentityServices.ManageOrders);
        app.MapPost("/api/admin/bookings/{bookingId:guid}/confirm-payment", async (Guid bookingId, HttpContext context,
            IAntiforgery antiforgery, SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock, IConfiguration config, SangRental.Infrastructure.Notifications.BookingConfirmationNotifications notifications, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!config.GetValue<bool>("ManualPayments:Enabled")) return Results.StatusCode(503);
            if (!context.Request.IsHttps) return Results.BadRequest();
            try { await antiforgery.ValidateRequestAsync(context); }
            catch (AntiforgeryValidationException) { return Results.BadRequest(); }
            var actor = actors.GetRequiredActor();
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Pricing:Voucher", ct);
            var booking = await db.Set<Booking>().AsNoTracking().SingleOrDefaultAsync(b => b.Id == bookingId, ct);
            if (booking is null) return Results.NotFound();
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:SePay:Reference:{booking.PaymentReference}", ct);
            if (await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "ManualPaymentConfirmed", ct))
                return Results.NoContent();
            var hold = await db.Set<BookingHold>().SingleAsync(h => h.Id == booking.HoldId, ct);
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Maintenance:Vehicle:{hold.PhysicalVehicleId}", ct);
            await db.Entry(hold).ReloadAsync(ct);
            var now = clock.GetUtcNow().UtcDateTime;
            if (hold.Status != "Held" || now >= hold.ExpiresAtUtc) return Results.Conflict(new { code = "booking.hold_inactive" });
            var vehicleReady = await db.Set<PhysicalVehicle>().AnyAsync(v => v.Id == hold.PhysicalVehicleId && v.VehicleModelId == hold.VehicleModelId && v.RecordLifecycle == "Active" && v.OperationalStatus == "Ready", ct);
            var maintenance = await db.Set<MaintenanceEpisode>().AnyAsync(m => m.PhysicalVehicleId == hold.PhysicalVehicleId && m.StatusCode != "Cancelled" && m.ScheduledStartUtc < hold.ReservedEndUtc && (m.ActualEndUtc != null ? m.ActualEndUtc > hold.ReservedStartUtc : m.ScheduledEndUtc == null || m.ScheduledEndUtc <= now || m.ScheduledEndUtc > hold.ReservedStartUtc), ct);
            if (!vehicleReady || maintenance) return Results.Conflict(new { code = "booking.vehicle_unavailable" });
            SePayPaymentService.RecordVoucherUsage(db, booking, now);
            hold.Status = "Confirmed";
            await notifications.EnqueueAsync(booking, booking.DueNow, ct);
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "ManualPaymentConfirmed", ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid(), Reason = booking.DueNow.ToString(CultureInfo.InvariantCulture) });
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "ManualPaymentDueNowConfirmed", ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid(), Reason = booking.DueNow.ToString(CultureInfo.InvariantCulture) });
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageOrders);
        app.MapPost("/api/admin/bookings/{bookingId:guid}/confirm-handover-balance", async (Guid bookingId, HttpContext context,
            SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock, IConfiguration config, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!config.GetValue<bool>("Handover:Enabled")) return Results.StatusCode(503);
            var actor = actors.GetRequiredActor();
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var booking = await db.Set<Booking>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == bookingId, ct);
            if (booking is null) return Results.NotFound();
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:SePay:Reference:{booking.PaymentReference}", ct);
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Booking:Return:{bookingId}", ct);
            if (await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "HandoverBalanceConfirmed", ct)) return Results.NoContent();
            var hold = await db.Set<BookingHold>().AsNoTracking().SingleAsync(x => x.Id == booking.HoldId, ct);
            if (hold.Status != "Confirmed" || await db.Set<HandoverRecord>().AnyAsync(x => x.BookingId == bookingId, ct)
                || await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "VehicleReturned", ct)) return Results.Conflict(new { code = "handover.invalid_state" });
            var online = await db.Set<SePayTransaction>().Where(x => x.BookingId == bookingId && x.Disposition == "Confirmed").SumAsync(x => (decimal?)x.Amount, ct) ?? 0m;
            var manual = await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "ManualPaymentConfirmed", ct);
            var dueNowRecorded = manual && await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "ManualPaymentDueNowConfirmed", ct);
            var paid = RecordedBookingPayment.Amount(booking.TotalAmount, booking.DueNow, online, manual, dueNowRecorded, false);
            if (paid is null) return Results.Conflict(new { code = "payment.reconciliation_required" });
            var due = Math.Max(0m, booking.TotalAmount - paid.Value);
            if (due <= 0) return Results.Conflict(new { code = "handover.no_balance" });
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "HandoverBalanceConfirmed", ActorReference = actor.Reference, OccurredAtUtc = clock.GetUtcNow().UtcDateTime, CorrelationId = Guid.NewGuid(), Reason = due.ToString(CultureInfo.InvariantCulture) });
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageOrders).AddEndpointFilter<SecureMutationFilter>();
        app.MapPost("/api/admin/bookings/{bookingId:guid}/reconcile-manual-payment", async (Guid bookingId, ReconcileManualPayment request,
            HttpContext context, SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var actor = actors.GetRequiredActor();
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var booking = await db.Set<Booking>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == bookingId, ct);
            if (booking is null) return Results.NotFound();
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:SePay:Reference:{booking.PaymentReference}", ct);
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Booking:Return:{bookingId}", ct);
            if (request.VerifiedAmount != booking.DueNow && request.VerifiedAmount != booking.TotalAmount) return Results.BadRequest();
            var manual = await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "ManualPaymentConfirmed", ct);
            var reconciled = await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "Booking" && x.EntityId == bookingId && x.ActionCode == "ManualPaymentDueNowConfirmed", ct);
            if (!manual || reconciled) return Results.Conflict(new { code = "payment.reconciliation_invalid" });
            var now = clock.GetUtcNow().UtcDateTime;
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "ManualPaymentDueNowConfirmed", ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid(), Reason = booking.DueNow.ToString(CultureInfo.InvariantCulture) });
            if (request.VerifiedAmount > booking.DueNow)
                db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "HandoverBalanceConfirmed", ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid(), Reason = (request.VerifiedAmount - booking.DueNow).ToString(CultureInfo.InvariantCulture) });
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageOrders).AddEndpointFilter<SecureMutationFilter>();
        app.MapPost("/api/admin/bookings/{bookingId:guid}/cancel", async (Guid bookingId, CancelBooking request, HttpContext context,
            IAntiforgery antiforgery, SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!context.Request.IsHttps || !request.VehicleNotHandedOver) return Results.BadRequest();
            try { await antiforgery.ValidateRequestAsync(context); }
            catch (AntiforgeryValidationException) { return Results.BadRequest(); }
            var actor = actors.GetRequiredActor();
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            await SqlApplicationLock.AcquireAsync(db, "SangRental:BookingDocument:Retention", ct);
            await SqlApplicationLock.AcquireAsync(db, "SangRental:Pricing:Voucher", ct);
            var booking = await db.Set<Booking>().AsNoTracking().SingleOrDefaultAsync(b => b.Id == bookingId, ct);
            if (booking is null) return Results.NotFound();
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:SePay:Reference:{booking.PaymentReference}", ct);
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Booking:Return:{bookingId}", ct);
            var hold = await db.Set<BookingHold>().SingleAsync(h => h.Id == booking.HoldId, ct);
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Maintenance:Vehicle:{hold.PhysicalVehicleId}", ct);
            await db.Entry(hold).ReloadAsync(ct);
            if (hold.Status == "Cancelled") return Results.NoContent();
            if (await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "VehicleHandedOver", ct))
                return Results.Conflict(new { code = "booking.already_handed_over" });
            if (hold.Status is not ("Held" or "Confirmed") || await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "VehicleReturned", ct))
                return Results.Conflict(new { code = "booking.cancel_invalid" });
            var now = clock.GetUtcNow().UtcDateTime;
            hold.Status = "Cancelled";
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "BookingCancelled", ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid(), Reason = "Admin confirmed vehicle not handed over" });
            var documents = await db.Set<BookingDocument>().Where(d => d.BookingId == bookingId && d.DeletedAtUtc == null && d.DeleteAfterUtc == null).ToListAsync(ct);
            foreach (var document in documents) document.DeleteAfterUtc = now.AddDays(BookingDocumentRetention.RetentionDays);
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageOrders);
        app.MapPost("/api/admin/bookings/{bookingId:guid}/return", async (Guid bookingId, HttpContext context,
            IAntiforgery antiforgery, SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock, IConfiguration config, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!config.GetValue<bool>("BookingReturns:Enabled")) return Results.StatusCode(503);
            if (!context.Request.IsHttps) return Results.BadRequest();
            try { await antiforgery.ValidateRequestAsync(context); }
            catch (AntiforgeryValidationException) { return Results.BadRequest(); }
            var actor = actors.GetRequiredActor();
            await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            await SqlApplicationLock.AcquireAsync(db, "SangRental:BookingDocument:Retention", ct);
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Booking:Return:{bookingId}", ct);
            var hold = await (from booking in db.Set<Booking>() join h in db.Set<BookingHold>() on booking.HoldId equals h.Id
                where booking.Id == bookingId select h).SingleOrDefaultAsync(ct);
            if (hold is null) return Results.NotFound();
            if (await db.Set<CatalogFleetAuditEvent>().AnyAsync(a => a.EntityType == "Booking" && a.EntityId == bookingId && a.ActionCode == "VehicleReturned", ct))
                return Results.NoContent();
            var now = clock.GetUtcNow().UtcDateTime;
            if (hold.Status != "Confirmed" || (hold.PickupUtc > now && !await db.Set<HandoverRecord>().AnyAsync(h => h.BookingId == bookingId, ct)))
                return Results.Conflict(new { code = "booking.return_invalid" });
            await SqlApplicationLock.AcquireAsync(db, $"SangRental:Maintenance:Vehicle:{hold.PhysicalVehicleId}", ct);
            var vehicle = await db.Set<PhysicalVehicle>().SingleAsync(v => v.Id == hold.PhysicalVehicleId, ct);
            if (vehicle.OperationalStatus != "Ready" && vehicle.OperationalStatus != "ReturnInspection") return Results.Conflict(new { code = "vehicle.status_conflict" });
            var correlation = Guid.NewGuid();
            if (vehicle.OperationalStatus != "ReturnInspection")
            {
                db.Add(new VehicleOperationalStatusHistory { PhysicalVehicleId = vehicle.Id, PreviousStatus = vehicle.OperationalStatus, NewStatus = "ReturnInspection",
                    OccurredAtUtc = now, CreatedAtUtc = now, CreatedByReference = actor.Reference, Reason = "Vehicle returned", SourceCode = "Admin", CorrelationId = correlation });
                vehicle.OperationalStatus = "ReturnInspection";
            }
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "VehicleReturned", ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = correlation });
            var documents = await db.Set<BookingDocument>().Where(d => d.BookingId == bookingId && d.DeletedAtUtc == null && d.DeleteAfterUtc == null).ToListAsync(ct);
            foreach (var document in documents) document.DeleteAfterUtc = now.AddDays(BookingDocumentRetention.RetentionDays);
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageOrders);
        app.MapPost("/api/bookings", async (CreateBooking request, HttpContext context, IConfiguration config,
            BookingCreationService service, BookingDocumentUploadToken documentToken, SangRentalDbContext db, IDataProtectionProvider protection, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var account = config["SePay:AccountNumber"];
            var bank = config["SePay:BankCode"];
            var webhookSecret = (config["SePay:WebhookAuthMode"] ?? "ApiKey") switch
            { "ApiKey" => config["SePay:WebhookApiKey"], "HmacSha256" => config["SePay:WebhookSecret"], _ => null };
            if (!config.GetValue<bool>("Booking:Enabled") || !config.GetValue<bool>("SePay:WebhookEnabled")
                || string.IsNullOrWhiteSpace(webhookSecret) || string.IsNullOrWhiteSpace(account)
                || string.IsNullOrWhiteSpace(bank)) return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            Guid? customerId = null;
            if (config.GetValue<bool>("CustomerIdentity:Enabled") && context.Request.Cookies.ContainsKey("__Host-SangRental.Customer"))
            {
                var auth = await context.AuthenticateAsync(CustomerIdentityServices.Scheme);
                if (!auth.Succeeded || !Guid.TryParse(auth.Principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id))
                    return Results.Unauthorized();
                if (!context.Request.IsHttps) return Results.BadRequest();
                context.User = auth.Principal!;
                try { await context.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(context); }
                catch (AntiforgeryValidationException) { return Results.BadRequest(); }
                customerId = id;
            }
            if (!string.IsNullOrWhiteSpace(request.IdentityNumber) && !context.Request.IsHttps) return Results.BadRequest();
            if (request.Vat is not null && !context.Request.IsHttps) return Results.BadRequest();
            if (!Enum.TryParse<BookingPaymentChoice>(request.PaymentChoice, false, out var choice)
                || !Enum.IsDefined(choice)) return Results.BadRequest();
            var booking = await service.CreateAsync(new BookingCreationRequest(request.RequestId, request.ModelCode,
                request.CustomerName, request.Phone, request.Email, request.PickupLocation, request.ReturnLocation,
                request.Pickup, request.Return, choice, request.VoucherCodes ?? [], customerId, request.DateOfBirth, request.CustomerNote, request.IdentityNumber, request.Vat), ct, request.StatusOnly);
            if (booking is null) return Results.Conflict(new { code = "booking.unavailable" });
            var hold = await db.Set<BookingHold>().AsNoTracking().SingleAsync(x => x.Id == booking.HoldId, ct);
            if (decimal.Truncate(booking.DueNow) != booking.DueNow) return Results.Problem(statusCode: 503, title: "Payment amount unavailable");
            var active = hold.Status == "Held" && hold.ExpiresAtUtc > DateTime.UtcNow;
            var canUploadDocuments = config.GetValue<bool>("BookingDocuments:Enabled")
                && config.GetValue<bool>("BookingDocuments:RetentionEnabled")
                && (hold.Status is "Held" or "Confirmed") && hold.ExpiresAtUtc > DateTime.UtcNow;
            var uploadToken = canUploadDocuments ? documentToken.Issue(booking.Id,
                new DateTimeOffset(DateTime.SpecifyKind(hold.ExpiresAtUtc, DateTimeKind.Utc))) : null;
            var qr = active ? "https://vietqr.app/img?acc=" + Uri.EscapeDataString(account) + "&bank=" + Uri.EscapeDataString(bank)
                + "&amount=" + booking.DueNow.ToString("0", CultureInfo.InvariantCulture)
                + "&des=" + Uri.EscapeDataString(booking.PaymentReference) : null;
            var onlinePayment = hold.Status == "Confirmed" ? await db.Set<SePayTransaction>().AsNoTracking()
                .Where(x => x.BookingId == booking.Id && x.Disposition == "Confirmed")
                .Select(x => new { x.Amount, x.ReceivedAtUtc }).FirstOrDefaultAsync(ct) : null;
            var manualPayment = hold.Status == "Confirmed" && onlinePayment is null ? await db.Set<CatalogFleetAuditEvent>().AsNoTracking()
                .Where(x => x.EntityType == "Booking" && x.EntityId == booking.Id && x.ActionCode == "ManualPaymentDueNowConfirmed")
                .OrderBy(x => x.OccurredAtUtc).Select(x => (DateTime?)x.OccurredAtUtc).FirstOrDefaultAsync(ct) : null;
            return Results.Ok(new { statusRefreshSupported = true, vatSaved = booking.VatCompanyName != null, bookingId = booking.Id, status = hold.Status == "Held" && !active ? "Cancelled" : hold.Status, hold.ExpiresAtUtc,
                booking.RentalAmount, booking.DiscountAmount, booking.DeliveryFee, booking.TotalAmount, createdAtUtc = DateTime.SpecifyKind(booking.CreatedAtUtc, DateTimeKind.Utc),
                booking.DueNow, booking.DueAtPickup, booking.PaymentReference, qrUrl = qr,
                confirmedPaymentAmount = onlinePayment?.Amount ?? (manualPayment.HasValue ? booking.DueNow : (decimal?)null),
                confirmedPaymentAtUtc = onlinePayment is not null ? DateTime.SpecifyKind(onlinePayment.ReceivedAtUtc, DateTimeKind.Utc) : manualPayment.HasValue ? DateTime.SpecifyKind(manualPayment.Value, DateTimeKind.Utc) : (DateTime?)null,
                paymentBank = active ? bank : null, paymentAccountNumber = active ? account : null,
                paymentAccountName = active ? config["SePay:AccountName"] : null, documentUploadToken = uploadToken,
                resumeToken = protection.CreateProtector("SangRental.BookingResume.v1").ToTimeLimitedDataProtector().Protect($"{booking.Id}|{booking.CustomerId?.ToString() ?? "guest"}", TimeSpan.FromDays(30)) });
        }).AllowAnonymous().RequireRateLimiting("inquiries").WithMetadata(new RequestSizeLimitAttribute(8192));
    }
}
