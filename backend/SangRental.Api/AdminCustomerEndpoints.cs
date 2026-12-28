using System.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class AdminCustomerEndpoints
{
    public sealed record ChangeActivity(bool IsActive, string? Version);
    public sealed record DeleteCustomer(string? Version);
    public static void MapAdminCustomerEndpoints(this WebApplication app)
    {
        app.MapDelete("/api/admin/customers/{id:guid}", async (Guid id, [FromBody] DeleteCustomer request, CustomerIdentityDbContext db, UserManager<CustomerUser> users, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (string.IsNullOrWhiteSpace(request.Version) || request.Version.Length > 128) return Results.BadRequest();
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var newVersion = Guid.NewGuid().ToString("N");
            var updated = await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE [customer_identity].[Users] SET [ConcurrencyStamp] = {newVersion} WHERE [Id] = {id} AND [ConcurrencyStamp] = {request.Version}", ct);
            if (updated == 0) return Results.Conflict();
            await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE [sangrental].[Bookings] SET [CustomerId] = NULL WHERE [CustomerId] = {id}", ct);
            var user = await users.FindByIdAsync(id.ToString());
            if (user is null || !(await users.DeleteAsync(user)).Succeeded) return Results.Conflict();
            var auditId = Guid.CreateVersion7();
            var correlationId = Guid.NewGuid();
            var now = DateTime.UtcNow;
            var entityType = "CustomerAccount";
            var action = "Deleted";
            await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[CatalogFleetAuditEvents] ([Id], [OccurredAtUtc], [ActorReference], [EntityType], [EntityId], [ActionCode], [Reason], [CorrelationId]) VALUES ({auditId}, {now}, {actor.Reference}, {entityType}, {id}, {action}, {null}, {correlationId})", ct);
            await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageCustomers).AddEndpointFilter<SecureMutationFilter>();
        app.MapGet("/api/admin/customers", async (HttpContext context, CustomerIdentityDbContext db, int? page, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var currentPage = page ?? 1;
            if (currentPage is < 1 or > 100000) return Results.BadRequest();
            const int pageSize = 25;
            var users = db.Users.AsNoTracking();
            var total = await users.CountAsync(ct);
            var items = await users.OrderBy(x => x.NormalizedUserName).ThenBy(x => x.Id)
                .Skip((currentPage - 1) * pageSize).Take(pageSize)
                .Select(x => new { x.Id, x.UserName, x.Email, x.EmailConfirmed, x.CreatedAtUtc, x.IsActive, version = x.ConcurrencyStamp })
                .ToListAsync(ct);
            return Results.Ok(new { items, total, page = currentPage, pageSize });
        }).RequireAuthorization(AdminIdentityServices.ManageCustomers);
        app.MapPut("/api/admin/customers/{id:guid}/activity", async (Guid id, ChangeActivity request, CustomerIdentityDbContext db, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (string.IsNullOrWhiteSpace(request.Version) || request.Version.Length > 128) return Results.BadRequest();
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            var newVersion = Guid.NewGuid().ToString("N");
            var newSecurityStamp = Guid.NewGuid().ToString("N");
            var updated = await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE [customer_identity].[Users] SET [IsActive] = {request.IsActive}, [ConcurrencyStamp] = {newVersion}, [SecurityStamp] = {newSecurityStamp} WHERE [Id] = {id} AND [ConcurrencyStamp] = {request.Version} AND [IsActive] <> {request.IsActive}", ct);
            if (updated == 0) return Results.Conflict();
            var auditId = Guid.CreateVersion7();
            var correlationId = Guid.NewGuid();
            var now = DateTime.UtcNow;
            var entityType = "CustomerAccount";
            var action = request.IsActive ? "Activated" : "Deactivated";
            await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[CatalogFleetAuditEvents] ([Id], [OccurredAtUtc], [ActorReference], [EntityType], [EntityId], [ActionCode], [Reason], [CorrelationId]) VALUES ({auditId}, {now}, {actor.Reference}, {entityType}, {id}, {action}, {null}, {correlationId})", ct);
            await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(AdminIdentityServices.ManageCustomers).AddEndpointFilter<SecureMutationFilter>();
    }
}
