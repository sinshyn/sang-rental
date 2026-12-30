using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Application.Media;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class AdminEndpoints
{
    public static void MapAdminEndpoints(this WebApplication app)
    {
        app.MapGet("/auth/csrf", (HttpContext context, IAntiforgery antiforgery) =>
        {
            if (!context.Request.IsHttps) return Problem(400, "auth.https_required");
            context.Response.Headers.CacheControl = "no-cache, no-store";
            context.Response.Headers.Pragma = "no-cache";
            return Results.Ok(new { requestToken = antiforgery.GetAndStoreTokens(context).RequestToken });
        }).AllowAnonymous();
        app.MapPost("/auth/login", async (LoginRequest request, AdminSignInService signIn, CancellationToken ct) =>
            await signIn.SignInAsync(request.Username, request.Password, ct)
                ? Results.NoContent() : Problem(401, "auth.invalid_credentials"))
            .AllowAnonymous().RequireRateLimiting("login").AddEndpointFilter<SecureMutationFilter>();
        app.MapPost("/auth/logout", async (AdminSignInService signIn, CancellationToken ct) =>
        {
            await signIn.SignOutAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization().AddEndpointFilter<SecureMutationFilter>();
        app.MapGet("/auth/session", (HttpContext context) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            return Results.Ok(new
            {
                userId = context.User.FindFirstValue(ClaimTypes.NameIdentifier),
                roles = context.User.FindAll(ClaimTypes.Role).Select(c => c.Value),
                permissions = context.User.FindAll(AdminIdentityServices.PermissionClaim).Select(c => c.Value)
            });
        }).RequireAuthorization();

        var catalog = app.MapGroup("/api/admin/catalog").WithTags("Admin Catalog").RequireAuthorization(AdminIdentityServices.CatalogPageAccess);
        catalog.MapGet("/categories", async (SangRentalDbContext db, int? page, CancellationToken ct) =>
            await db.Set<VehicleCategory>().AsNoTracking().OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id).Skip(Skip(page)).Take(50)
                .Select(x => new CategorySummary(x.Id, x.Code, x.VehicleFamilyCode, x.Status, Convert.ToBase64String(x.RowVersion))).ToListAsync(ct));
        catalog.MapGet("/brands", async (SangRentalDbContext db, int? page, CancellationToken ct) =>
            await db.Set<VehicleBrand>().AsNoTracking().OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id).Skip(Skip(page)).Take(50)
                .Select(x => new BrandSummary(x.Id, x.Code, x.DisplayName, Convert.ToBase64String(x.RowVersion))).ToListAsync(ct));
        catalog.MapGet("/models", async (SangRentalDbContext db, int? page, CancellationToken ct) =>
            await db.Set<VehicleModel>().AsNoTracking().OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id).Skip(Skip(page)).Take(50)
                .Select(x => new ModelSummary(x.Id, x.Code, x.CommercialName, x.Status, Convert.ToBase64String(x.RowVersion))).ToListAsync(ct));
        catalog.MapPost("/categories", async (CreateCategoryRequest request, CatalogFleetSetupService service, CancellationToken ct) =>
            Results.Created("/api/admin/catalog/categories", new { id = await service.CreateCategoryAsync(request, ct) }))
            .AddEndpointFilter<SecureMutationFilter>();
        catalog.MapPost("/brands", async (CreateBrandRequest request, CatalogFleetSetupService service, IMediaStorage storage, CancellationToken ct) =>
        {
            await BrandLogoValidation.ValidateAsync(request.LogoUrl, storage, ct);
            return Results.Created("/api/admin/catalog/brands", new { id = await service.CreateBrandAsync(request, ct) });
        })
            .AddEndpointFilter<SecureMutationFilter>();
        catalog.MapPost("/models", async (CreateModelRequest request, CatalogFleetSetupService service, CancellationToken ct) =>
            Results.Created("/api/admin/catalog/models", new { id = await service.CreateModelAsync(request, ct) }))
            .AddEndpointFilter<SecureMutationFilter>();
        catalog.MapPut("/categories/{id:guid}/status", async (Guid id, ChangeCatalogStatusRequest request, HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.ChangeCategoryStatusAsync(id, request.Status, Version(context), ct);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        catalog.MapPut("/models/{id:guid}/status", async (Guid id, ChangeCatalogStatusRequest request, HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.ChangeModelStatusAsync(id, request.Status, Version(context), ct);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        catalog.MapPost("/categories/{id:guid}/publication", async (Guid id, PublishCategoryRequest request,
            HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.PublishCategoryAsync(id, request, Version(context), ct);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        catalog.MapPost("/models/{id:guid}/publication", async (Guid id, PublishModelRequest request,
            HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.PublishModelAsync(id, request, Version(context), ct);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();

        var fleet = app.MapGroup("/api/admin/fleet").WithTags("Admin Fleet").RequireAuthorization(AdminIdentityServices.FleetPageAccess);
        fleet.AddEndpointFilter(async (context, next) =>
        {
            context.HttpContext.Response.Headers.CacheControl = "no-store";
            return await next(context);
        });
        fleet.MapGet("/vehicles/{id:guid}", async (Guid id, SangRentalDbContext db, TimeProvider clock, CancellationToken ct) =>
        {
            var now = clock.GetUtcNow().UtcDateTime;
            var vehicle = await db.Set<PhysicalVehicle>().AsNoTracking().Where(x => x.Id == id)
                .Select(x => new VehicleDetails(x.Id, x.VehicleModelId, x.AssetCode, x.VinOrChassisNumber,
                    x.RecordLifecycle, x.OperationalStatus, x.ReadyForRentAtUtc, x.RetiredAtUtc,
                    x.RetirementReason, Convert.ToBase64String(x.RowVersion), x.ColorName, x.ManufacturingYear,
                    x.EngineNumber, x.InsuranceExpiresOn, x.InspectionExpiresOn, x.Notes,
                    (from hold in db.Set<BookingHold>()
                     join booking in db.Set<Booking>() on hold.Id equals booking.HoldId
                     where hold.PhysicalVehicleId == x.Id && hold.Status == "Confirmed" && hold.PickupUtc <= now
                         && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned")
                     select hold.Id).Any())).SingleOrDefaultAsync(ct);
            return vehicle is null ? Results.NotFound() : Results.Ok(vehicle);
        });
        fleet.MapGet("/vehicles/{id:guid}/rental-history", async (Guid id, int? page, SangRentalDbContext db, CancellationToken ct) =>
        {
            var number = page ?? 1;
            if (number is < 1 or > 100000) return Results.BadRequest();
            if (!await db.Set<PhysicalVehicle>().AsNoTracking().AnyAsync(v => v.Id == id, ct)) return Results.NotFound();
            var rows = await (from hold in db.Set<BookingHold>().AsNoTracking()
                join booking in db.Set<Booking>().AsNoTracking() on hold.Id equals booking.HoldId
                where hold.PhysicalVehicleId == id && hold.Status == "Confirmed"
                orderby hold.PickupUtc descending, booking.Id descending
                select new { booking.Id, booking.PaymentReference, hold.PickupUtc, hold.ReturnUtc,
                    handedOver = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleHandedOver"),
                    returned = db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned") })
                .Skip((number - 1) * 20).Take(21).ToListAsync(ct);
            return Results.Ok(new { items = rows.Take(20).Select(x => new { x.Id, x.PaymentReference,
                pickupUtc = DateTime.SpecifyKind(x.PickupUtc, DateTimeKind.Utc), returnUtc = DateTime.SpecifyKind(x.ReturnUtc, DateTimeKind.Utc), x.handedOver, x.returned }), hasNext = rows.Count > 20 });
        });
        fleet.MapPut("/vehicles/{id:guid}/profile", async (Guid id, UpdateVehicleProfileRequest request,
            HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.UpdateVehicleProfileAsync(id, request, Version(context), ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageFleetPage).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapPut("/vehicles/{id:guid}/profile-with-registration", async (Guid id, UpdateVehicleProfileRequest request,
            HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            if (request.Registration is null) return Results.BadRequest();
            await service.UpdateVehicleProfileAsync(id, request, Version(context), ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageFleetPage).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapDelete("/vehicles/{id:guid}", async (Guid id, HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.DeleteVehicleAsync(id, Version(context), ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageFleetPage).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapGet("/vehicles/{id:guid}/registrations", async (Guid id, SangRentalDbContext db, int? page, CancellationToken ct) =>
            await db.Set<VehicleRegistration>().AsNoTracking().Where(x => x.PhysicalVehicleId == id)
                .OrderByDescending(x => x.ValidFromUtc).ThenByDescending(x => x.Id).Skip(Skip(page)).Take(50)
                .Select(x => new VehicleRegistrationSummary(x.Id, x.RegistrationJurisdictionCode, x.PlateDisplay,
                    x.ValidFromUtc, x.ValidToUtc, x.ClosureReason)).ToListAsync(ct));
        fleet.MapPost("/vehicles/{id:guid}/registrations", async (Guid id, ChangeVehicleRegistrationRequest request,
            HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.ChangeVehicleRegistrationAsync(id, request, Version(context), ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageFleetPage).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapPost("/vehicles/{id:guid}/activate", async (Guid id, ChangeVehicleLifecycleRequest request,
            HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.ActivateVehicleAsync(id, request, Version(context), ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageFleetPage).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapPost("/vehicles/{id:guid}/retire", async (Guid id, ChangeVehicleLifecycleRequest request,
            HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.RetireVehicleAsync(id, request, Version(context), ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageFleetPage).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapPost("/vehicles/{id:guid}/restore", async (Guid id, ChangeVehicleLifecycleRequest request,
            HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.RestoreVehicleAsync(id, request, Version(context), ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageFleetPage).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapPost("/vehicles/{id:guid}/return-inspection", async (Guid id, ReturnInspectionRequest request,
            HttpContext context, CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.CompleteReturnInspectionAsync(id, request.Raincoat, request.PhoneHolder, request.Brakes,
                request.WaterproofBag, Version(context), ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageFleetPage).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapGet("/vehicles/count", async (SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var count = await db.Set<PhysicalVehicle>().AsNoTracking().CountAsync(ct);
            return Results.Ok(new { count });
        });
        fleet.MapGet("/vehicles/return-inspection-count", async (SangRentalDbContext db, HttpContext context, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var count = await db.Set<PhysicalVehicle>().AsNoTracking()
                .CountAsync(vehicle => vehicle.RecordLifecycle == "Active" && vehicle.OperationalStatus == "ReturnInspection", ct);
            return Results.Ok(new { count });
        });
        fleet.MapGet("/vehicles", async (SangRentalDbContext db, int? page, int? pageSize, bool? includeNext, string? modelIds, string? statuses, string? search, TimeProvider clock, CancellationToken ct) =>
        {
            var query = db.Set<PhysicalVehicle>().AsNoTracking();
            search = search?.Trim();
            if (search?.Length > 150) return Results.BadRequest();
            if (!string.IsNullOrEmpty(search))
            {
                var term = search.ToLowerInvariant();
                var plate = new string(search.Where(char.IsAsciiLetterOrDigit).Select(char.ToUpperInvariant).ToArray());
                query = query.Where(vehicle => vehicle.AssetCode.ToLower().Contains(term)
                    || db.Set<VehicleModel>().Any(model => model.Id == vehicle.VehicleModelId && model.CommercialName.ToLower().Contains(term))
                    || (plate != "" && db.Set<VehicleRegistration>().Any(registration => registration.PhysicalVehicleId == vehicle.Id && registration.ValidToUtc == null && registration.NormalizedPlate.Contains(plate))));
            }
            if (!string.IsNullOrWhiteSpace(modelIds))
            {
                var parts = modelIds.Split(',');
                if (parts.Length > 500 || parts.Any(part => !Guid.TryParse(part, out _))) return Results.BadRequest();
                var ids = parts.Select(Guid.Parse).Distinct().ToArray();
                query = query.Where(vehicle => ids.Contains(vehicle.VehicleModelId));
            }
            var now = clock.GetUtcNow().UtcDateTime;
            var returnSoonCutoff = now.AddHours(24);
            if (!string.IsNullOrWhiteSpace(statuses))
            {
                var selected = statuses.Split(',');
                string[] allowed = ["Draft", "Retired", "Ready", "Rented", "ReturnDueSoon", "Maintenance", "PendingInspection", "ReturnInspection", "Suspended", "LostLocked", "AccidentLocked"];
                if (selected.Length > allowed.Length || selected.Any(status => !allowed.Contains(status))) return Results.BadRequest();
                query = query.Where(x => selected.Contains(x.RecordLifecycle == "Draft" ? "Draft" : x.RecordLifecycle == "Retired" ? "Retired" :
                    (x.OperationalStatus == "Ready" || x.OperationalStatus == "Rented") && (from hold in db.Set<BookingHold>()
                        join booking in db.Set<Booking>() on hold.Id equals booking.HoldId
                        where hold.PhysicalVehicleId == x.Id && hold.Status == "Confirmed" && hold.PickupUtc <= now
                            && hold.ReturnUtc >= now && hold.ReturnUtc < returnSoonCutoff
                            && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned")
                        select hold.Id).Any() ? "ReturnDueSoon" :
                    x.OperationalStatus == "Ready" && (from hold in db.Set<BookingHold>()
                        join booking in db.Set<Booking>() on hold.Id equals booking.HoldId
                        where hold.PhysicalVehicleId == x.Id && hold.Status == "Confirmed" && hold.PickupUtc <= now
                            && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned")
                        select hold.Id).Any() ? "Rented" : x.OperationalStatus));
            }
            var vehicles = await query.OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id).Skip((Skip(page) / 50) * FleetPageSize(pageSize)).Take(FleetPageSize(pageSize) + (includeNext == true ? 1 : 0))
                .Select(x => new VehicleSummary(x.Id, x.VehicleModelId, x.AssetCode, x.RecordLifecycle,
                    x.OperationalStatus, Convert.ToBase64String(x.RowVersion), db.Set<PhysicalVehicleMedia>()
                        .Where(media => media.PhysicalVehicleId == x.Id && media.Kind == "VehiclePhoto" && media.IsPrimary && media.RetiredAtUtc == null)
                        .Select(media => (Guid?)media.Id).FirstOrDefault(), db.Set<VehicleRegistration>()
                        .Where(registration => registration.PhysicalVehicleId == x.Id && registration.ValidToUtc == null)
                        .Select(registration => registration.PlateDisplay).FirstOrDefault(), x.ColorName,
                    (from hold in db.Set<BookingHold>()
                     join booking in db.Set<Booking>() on hold.Id equals booking.HoldId
                     where hold.PhysicalVehicleId == x.Id && hold.Status == "Confirmed" && hold.PickupUtc <= now
                         && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned")
                     select hold.Id).Any(),
                    (from hold in db.Set<BookingHold>()
                     join booking in db.Set<Booking>() on hold.Id equals booking.HoldId
                     where hold.PhysicalVehicleId == x.Id && hold.Status == "Confirmed" && hold.PickupUtc <= now
                         && hold.ReturnUtc >= now && hold.ReturnUtc < returnSoonCutoff
                         && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == booking.Id && a.ActionCode == "VehicleReturned")
                     select hold.Id).Any())).ToListAsync(ct);
            return Results.Ok(vehicles);
        });
        fleet.MapPost("/vehicles", async (CreateVehicleRequest request, CatalogFleetSetupService setup,
            CatalogFleetCommandService service, CancellationToken ct) =>
        {
            CatalogFleetSetupService.Validate(request);
            var vin = string.IsNullOrWhiteSpace(request.Vin) ? null : request.Vin.Trim();
            var id = request.ConfirmInitialInspection
                ? await service.CreateReadyVehicleAsync(new PhysicalVehicle { VehicleModelId = request.ModelId,
                    AssetCode = request.AssetCode.Trim(), VinOrChassisNumber = vin,
                    NormalizedVinOrChassisNumber = vin?.ToUpperInvariant() }, ct)
                : await setup.CreateDraftVehicleAsync(request, ct);
            return Results.Created("/api/admin/fleet/vehicles", new { id });
        }).RequireAuthorization(AdminIdentityServices.ManageFleetPage).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapGet("/vehicles/{id:guid}/maintenance", async (Guid id, SangRentalDbContext db, int? page, CancellationToken ct) =>
            await db.Set<MaintenanceEpisode>().AsNoTracking().Where(x => x.PhysicalVehicleId == id)
                .OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id).Skip(Skip(page)).Take(50)
                .Select(x => new MaintenanceSummary(x.Id, x.PhysicalVehicleId, x.ScheduledStartUtc, x.ScheduledEndUtc,
                    x.StatusCode, x.ActualEndUtc, Convert.ToBase64String(x.RowVersion), x.Reason)).ToListAsync(ct));
        fleet.MapPost("/vehicles/{id:guid}/maintenance", async (Guid id, ScheduleMaintenanceRequest request,
            CatalogFleetCommandService service, CancellationToken ct) =>
        {
            CatalogFleetSetupService.Validate(request);
            return Results.Created($"/api/admin/fleet/vehicles/{id}/maintenance", new
            { id = await service.ScheduleMaintenanceAsync(id, request.ScheduledStartUtc, request.ScheduledEndUtc, request.Reason, ct) });
        }).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapGet("/maintenance/{id:guid}/tasks", async (Guid id, SangRentalDbContext db, CancellationToken ct) =>
            await db.Set<MaintenanceChecklistItem>().AsNoTracking().Where(x => x.MaintenanceEpisodeId == id)
                .OrderBy(x => x.CreatedAtUtc).ThenBy(x => x.Id).Take(200).Select(x => new MaintenanceTaskSummary(x.Id, x.TitleSnapshotVi,
                    x.StatusCode, Convert.ToBase64String(x.RowVersion))).ToListAsync(ct));
        fleet.MapPost("/maintenance/{id:guid}/tasks", async (Guid id, AddMaintenanceTaskRequest request,
            CatalogFleetCommandService service, CancellationToken ct) =>
        {
            CatalogFleetSetupService.Validate(request);
            return Results.Created($"/api/admin/fleet/maintenance/{id}/tasks", new
            { id = await service.AddMaintenanceTaskAsync(id, request.TemplateId, request.CustomTitleVi, ct) });
        }).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapPut("/tasks/{id:guid}", async (Guid id, SetMaintenanceTaskRequest request, HttpContext context,
            CatalogFleetCommandService service, CancellationToken ct) =>
        {
            CatalogFleetSetupService.Validate(request);
            await service.SetMaintenanceTaskStatusAsync(id, request.Status, request.Note, request.SkipReason, ct, Version(context));
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        fleet.MapPost("/maintenance/{id:guid}/complete", async (Guid id, HttpContext context,
            CatalogFleetCommandService service, CancellationToken ct) =>
        {
            await service.CompleteMaintenanceAsync(id, ct, Version(context));
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.FleetPageAccess).AddEndpointFilter<SecureMutationFilter>();
    }

    private static int FleetPageSize(int? size) => size is null ? 50 : size is >= 1 and <= 100 ? size.Value : throw new ValidationException("pagination.invalid_page_size");

    private static int Skip(int? page)
    {
        if (page is < 1 or > 100000) throw new ValidationException("pagination.invalid_page");
        return ((page ?? 1) - 1) * 50;
    }

    private static byte[] Version(HttpContext context)
    {
        var value = context.Request.Headers.IfMatch.ToString();
        if (string.IsNullOrWhiteSpace(value)) throw new PreconditionRequiredException();
        if (value.Length < 3 || value[0] != '"' || value[^1] != '"') throw new ValidationException("concurrency.invalid_etag");
        try
        {
            var result = Convert.FromBase64String(value[1..^1]);
            return result.Length == 8 ? result : throw new ValidationException("concurrency.invalid_etag");
        }
        catch (FormatException) { throw new ValidationException("concurrency.invalid_etag"); }
    }

    internal static IResult Problem(int status, string code) => Results.Problem(statusCode: status,
        title: code, extensions: new Dictionary<string, object?> { ["code"] = code });
}

public sealed record LoginRequest(string Username, string Password);
public sealed class PreconditionRequiredException : Exception;

public sealed record ReturnInspectionRequest(bool Raincoat, bool PhoneHolder, bool Brakes, bool WaterproofBag);

public sealed class SecureMutationFilter : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext invocation, EndpointFilterDelegate next)
    {
        var context = invocation.HttpContext;
        if (!context.Request.IsHttps) return AdminEndpoints.Problem(400, "auth.https_required");
        try { await context.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(context); }
        catch (AntiforgeryValidationException) { return AdminEndpoints.Problem(400, "auth.csrf_invalid"); }
        context.Response.Headers.CacheControl = "no-store";
        return await next(invocation);
    }
}
