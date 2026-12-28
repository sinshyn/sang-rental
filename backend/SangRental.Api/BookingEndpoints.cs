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

namespace SangRental.Api;

public static class BookingEndpoints
{
    public sealed record CreateBooking(Guid RequestId, string ModelCode, string CustomerName, string Phone, string Email,
        string PickupLocation, string ReturnLocation, DateTimeOffset Pickup, DateTimeOffset Return,
        string PaymentChoice, string[]? VoucherCodes, DateOnly? DateOfBirth = null, bool StatusOnly = false, string? CustomerNote = null);
    public sealed record CancelBooking(bool VehicleNotHandedOver);

    public static void MapBookingEndpoints(this WebApplication app)
    {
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
                    status = hold.Status == "Held" && hold.ExpiresAtUtc <= now ? "Expired" : hold.Status,
                    booking.TotalAmount, booking.CreatedAtUtc }).Skip((number - 1) * 15).Take(16).ToListAsync(ct);
            var items = rows.Take(15).Select(row => new { row.Id, row.PaymentReference, row.modelName,
                pickupUtc = DateTime.SpecifyKind(row.PickupUtc, DateTimeKind.Utc),
                returnUtc = DateTime.SpecifyKind(row.ReturnUtc, DateTimeKind.Utc), row.status,
                row.TotalAmount, createdAtUtc = DateTime.SpecifyKind(row.CreatedAtUtc, DateTimeKind.Utc) });
            return Results.Ok(new { items, hasNext = rows.Count > 15 });
        }).RequireAuthorization(CustomerIdentityServices.Scheme);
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
        app.MapGet("/api/admin/rentals", async (int? page, int? pageSize, string? search, string? filter, SangRentalDbContext db, HttpContext context, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var p = page ?? 1; var size = pageSize ?? 15; search = search?.Trim();
            if (p is < 1 or > 100000 || size is not (15 or 25 or 50 or 100) || search?.Length > 150 || filter is not (null or "overdue" or "dueSoon")) return Results.BadRequest();
            var now = clock.GetUtcNow().UtcDateTime;
            var dueSoon = now.AddDays(2);
            var query = from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                where hold.Status == "Confirmed" && hold.PickupUtc <= now
                    && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned")
                select new { booking.Id, booking.PaymentReference, booking.CustomerName, booking.Phone, modelName = model.CommercialName,
                    hold.PickupUtc, hold.ReturnUtc, hold.PhysicalVehicleId,
                    licensePlate = db.Set<VehicleRegistration>().Where(r => r.PhysicalVehicleId == hold.PhysicalVehicleId && r.ValidFromUtc <= now && (r.ValidToUtc == null || r.ValidToUtc > now)).OrderByDescending(r => r.ValidFromUtc).Select(r => r.PlateDisplay).FirstOrDefault() };
            var total = await query.CountAsync(ct);
            var overdue = await query.CountAsync(x => x.ReturnUtc < now, ct);
            var approaching = await query.CountAsync(x => x.ReturnUtc >= now && x.ReturnUtc <= dueSoon, ct);
            if (!string.IsNullOrEmpty(search)) query = query.Where(x => x.CustomerName.Contains(search) || x.Phone.Contains(search) || x.PaymentReference.Contains(search) || x.licensePlate != null && x.licensePlate.Contains(search));
            if (filter == "overdue") query = query.Where(x => x.ReturnUtc < now);
            else if (filter == "dueSoon") query = query.Where(x => x.ReturnUtc >= now && x.ReturnUtc <= dueSoon);
            var rows = await query.OrderBy(x => x.ReturnUtc).ThenBy(x => x.Id).Skip((p - 1) * size).Take(size + 1).ToListAsync(ct);
            return Results.Ok(new { items = rows.Take(size), hasNext = rows.Count > size, total, overdue, dueSoon = approaching, nowUtc = now });
        }).RequireAuthorization(AdminIdentityServices.ViewRentals);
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
            if (search?.Length > 150 || orderCode?.Length > 150 || plate?.Length > 32 || status is not (null or "Held" or "Confirmed" or "Expired" or "Cancelled" or "Returned") || sort is not (null or "newest" or "oldest") || paymentType is not (null or "Qr" or "Admin")) return Results.BadRequest();
            var now = DateTime.UtcNow;
            var query = (from booking in db.Set<Booking>().AsNoTracking()
                join hold in db.Set<BookingHold>().AsNoTracking() on booking.HoldId equals hold.Id
                join model in db.Set<VehicleModel>().AsNoTracking() on hold.VehicleModelId equals model.Id
                join vehicle in db.Set<PhysicalVehicle>().AsNoTracking() on hold.PhysicalVehicleId equals vehicle.Id
                select new { booking.Id, booking.CustomerName, booking.Phone, booking.Email, booking.DateOfBirth, booking.PickupLocation, booking.ReturnLocation,
                    booking.TotalAmount, booking.DueNow, booking.DueAtPickup, booking.PaymentReference, booking.CreatedAtUtc,
                    verifiedOnlineAmount = db.Set<SePayTransaction>().Where(t => t.BookingId == booking.Id && t.Disposition == "Confirmed").Sum(t => (decimal?)t.Amount) ?? 0m,
                    manuallyPaid = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "ManualPaymentConfirmed"),
                    hold.PickupUtc, hold.ReturnUtc, hold.ExpiresAtUtc, status = hold.Status == "Held" && hold.ExpiresAtUtc <= now ? "Expired" : hold.Status,
                    modelName = model.CommercialName, modelId = model.Id,
                    modelImageId = db.Set<VehicleModelImage>().Where(i => i.VehicleModelId == model.Id && i.IsPrimary && i.RetiredAtUtc == null).Select(i => (Guid?)i.Id).FirstOrDefault(),
                    vehicleCode = vehicle.AssetCode, categoryId = model.VehicleCategoryId,
                    licensePlate = db.Set<VehicleRegistration>().Where(r => r.PhysicalVehicleId == vehicle.Id && r.ValidFromUtc <= now && (r.ValidToUtc == null || r.ValidToUtc > now)).OrderByDescending(r => r.ValidFromUtc).Select(r => r.PlateDisplay).FirstOrDefault(),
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
                new { status = "Confirmed", returned = false, count = await query.CountAsync(x => !x.returned && x.status == "Confirmed", ct) },
                new { status = "Expired", returned = false, count = await query.CountAsync(x => !x.returned && x.status == "Expired", ct) },
                new { status = "Cancelled", returned = false, count = await query.CountAsync(x => !x.returned && x.status == "Cancelled", ct) },
                new { status = "Returned", returned = true, count = await query.CountAsync(x => x.returned, ct) }
            };
            if (status == "Returned") query = query.Where(x => x.returned);
            else if (status == "Cancelled") query = query.Where(x => !x.returned && (x.status == "Cancelled" || x.status == "Expired"));
            else if (status is not null) query = query.Where(x => !x.returned && x.status == status);
            query = sort == "oldest" ? query.OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id) : query.OrderByDescending(x => x.CreatedAtUtc).ThenByDescending(x => x.Id);
            var rows = await query.Skip((p - 1) * size).Take(size + 1).ToListAsync(ct);
            var categoryRows = await (from category in db.Set<VehicleCategory>().AsNoTracking()
                where db.Set<VehicleModel>().Any(m => m.VehicleCategoryId == category.Id && db.Set<BookingHold>().Any(h => h.VehicleModelId == m.Id && db.Set<Booking>().Any(b => b.HoldId == h.Id)))
                select new { category.Id, category.Code, name = db.Set<VehicleCategoryTranslation>().Where(t => t.VehicleCategoryId == category.Id && t.Locale == "vi").Select(t => t.Name).FirstOrDefault() }).ToListAsync(ct);
            var categories = categoryRows.Select(x => new { x.Id, name = x.name ?? x.Code }).OrderBy(x => x.name, StringComparer.Create(new CultureInfo("vi-VN"), true));
            return Results.Ok(new { items = rows.Take(size), hasNext = rows.Count > size, total, counts, paymentFilterSupported = true, columnFiltersSupported = true, categories });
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
                select new { booking.Id, booking.CustomerName, booking.Phone, booking.Email, booking.DateOfBirth, booking.CustomerNote, booking.PickupLocation, booking.ReturnLocation,
                    booking.TotalAmount, booking.DailyRate, booking.ChargeableDays, booking.RentalAmount, booking.DiscountAmount, booking.DeliveryFee,
                    booking.DueNow, booking.DueAtPickup, booking.PaymentChoice, booking.PaymentReference, booking.CreatedAtUtc,
                    verifiedOnlineAmount = db.Set<SePayTransaction>().Where(t => t.BookingId == booking.Id && t.Disposition == "Confirmed").Sum(t => (decimal?)t.Amount) ?? 0m,
                    manuallyPaid = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "ManualPaymentConfirmed"),
                    hold.PickupUtc, hold.ReturnUtc, hold.ExpiresAtUtc, status = hold.Status == "Held" && hold.ExpiresAtUtc <= now ? "Expired" : hold.Status,
                    modelName = model.CommercialName, modelId = model.Id, vehicle.ColorName,
                    modelImageId = db.Set<VehicleModelImage>().Where(i => i.VehicleModelId == model.Id && i.IsPrimary && i.RetiredAtUtc == null).Select(i => (Guid?)i.Id).FirstOrDefault(), vehicleCode = vehicle.AssetCode,
                    licensePlate = db.Set<VehicleRegistration>().Where(r => r.PhysicalVehicleId == vehicle.Id && r.ValidFromUtc <= now && (r.ValidToUtc == null || r.ValidToUtc > now)).OrderByDescending(r => r.ValidFromUtc).Select(r => r.PlateDisplay).FirstOrDefault(),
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
            if (!actor.IsAdmin) return Results.Forbid();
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
            await notifications.EnqueueAsync(booking, booking.TotalAmount, ct);
            db.Add(new CatalogFleetAuditEvent { EntityType = "Booking", EntityId = bookingId, ActionCode = "ManualPaymentConfirmed", ActorReference = actor.Reference, OccurredAtUtc = now, CorrelationId = Guid.NewGuid(), Reason = booking.TotalAmount.ToString(CultureInfo.InvariantCulture) });
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization("AdminAccess");
        app.MapPost("/api/admin/bookings/{bookingId:guid}/cancel", async (Guid bookingId, CancelBooking request, HttpContext context,
            IAntiforgery antiforgery, SangRentalDbContext db, ICatalogFleetActorSource actors, TimeProvider clock, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            if (!context.Request.IsHttps || !request.VehicleNotHandedOver) return Results.BadRequest();
            try { await antiforgery.ValidateRequestAsync(context); }
            catch (AntiforgeryValidationException) { return Results.BadRequest(); }
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin) return Results.Forbid();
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
        }).RequireAuthorization("AdminAccess");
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
            if (hold.Status != "Confirmed" || hold.PickupUtc > now) return Results.Conflict(new { code = "booking.return_invalid" });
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
            BookingCreationService service, BookingDocumentUploadToken documentToken, SangRentalDbContext db, CancellationToken ct) =>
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
                try { await context.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(context); }
                catch (AntiforgeryValidationException) { return Results.BadRequest(); }
                customerId = id;
            }
            if (!Enum.TryParse<BookingPaymentChoice>(request.PaymentChoice, false, out var choice)
                || !Enum.IsDefined(choice)) return Results.BadRequest();
            var booking = await service.CreateAsync(new BookingCreationRequest(request.RequestId, request.ModelCode,
                request.CustomerName, request.Phone, request.Email, request.PickupLocation, request.ReturnLocation,
                request.Pickup, request.Return, choice, request.VoucherCodes ?? [], customerId, request.DateOfBirth, request.CustomerNote), ct, request.StatusOnly);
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
            return Results.Ok(new { statusRefreshSupported = true, bookingId = booking.Id, status = hold.Status == "Held" && !active ? "Expired" : hold.Status, hold.ExpiresAtUtc,
                booking.RentalAmount, booking.DiscountAmount, booking.DeliveryFee, booking.TotalAmount,
                booking.DueNow, booking.DueAtPickup, booking.PaymentReference, qrUrl = qr,
                paymentBank = active ? bank : null, paymentAccountNumber = active ? account : null,
                paymentAccountName = active ? config["SePay:AccountName"] : null, documentUploadToken = uploadToken });
        }).AllowAnonymous().RequireRateLimiting("inquiries").WithMetadata(new RequestSizeLimitAttribute(8192));
    }
}
