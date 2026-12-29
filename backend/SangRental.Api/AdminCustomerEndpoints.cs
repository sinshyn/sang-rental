using System.Data;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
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
            await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE [customer_identity].[ProfileDocuments] SET [State] = 'Delete' WHERE [CustomerId] = {id} AND [State] IN ('Active', 'Pending')", ct);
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
        app.MapGet("/api/admin/customers", async (HttpContext context, CustomerIdentityDbContext db, IDataProtectionProvider protection, ICatalogFleetActorSource actors, int? page, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var currentPage = page ?? 1;
            if (currentPage is < 1 or > 100000) return Results.BadRequest();
            const int pageSize = 25;
            var users = db.Users.AsNoTracking();
            var total = await users.CountAsync(ct);
            var items = await users.OrderBy(x => x.NormalizedUserName).ThenBy(x => x.Id)
                .Skip((currentPage - 1) * pageSize).Take(pageSize)
                .Select(x => new { x.Id, x.UserName, x.Email, x.EmailConfirmed, x.PhoneNumber, x.CreatedAtUtc, x.IsActive, version = x.ConcurrencyStamp, x.ProtectedProfile })
                .ToListAsync(ct);
            var protector = protection.CreateProtector("SangRental.CustomerProfile.v1");
            var actor = actors.GetRequiredActor();
            var result = new List<object>(items.Count);
            foreach (var item in items)
            {
                string? fullName = null;
                string? identityNumber = null;
                string? phone = item.PhoneNumber;
                var profileAvailable = true;
                if (item.ProtectedProfile is not null)
                {
                    try
                    {
                        using var profile = JsonDocument.Parse(protector.Unprotect(item.ProtectedProfile));
                        if (profile.RootElement.TryGetProperty("FullName", out var name) && name.ValueKind == JsonValueKind.String)
                            fullName = name.GetString();
                        if (actor.IsAdmin && profile.RootElement.TryGetProperty("IdentityNumber", out var identity) && identity.ValueKind == JsonValueKind.String)
                            identityNumber = identity.GetString();
                        if (string.IsNullOrWhiteSpace(phone) && profile.RootElement.TryGetProperty("Phone", out var profilePhone) && profilePhone.ValueKind == JsonValueKind.String)
                            phone = profilePhone.GetString();
                    }
                    catch (Exception ex) when (ex is CryptographicException or JsonException or InvalidOperationException)
                    {
                        profileAvailable = false;
                    }
                    var auditId = Guid.CreateVersion7(); var now = DateTime.UtcNow; var correlationId = Guid.NewGuid();
                    const string entityType = "CustomerAccount", action = "AdminProfileNameViewed";
                    await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[CatalogFleetAuditEvents] ([Id], [OccurredAtUtc], [ActorReference], [EntityType], [EntityId], [ActionCode], [Reason], [CorrelationId]) VALUES ({auditId}, {now}, {actor.Reference}, {entityType}, {item.Id}, {action}, {null}, {correlationId})", ct);
                }
                result.Add(new { item.Id, item.UserName, item.Email, item.EmailConfirmed, item.CreatedAtUtc, item.IsActive, item.version, fullName, identityNumber, identityRestricted = !actor.IsAdmin, phone, profileAvailable });
            }
            return Results.Ok(new { items = result, total, page = currentPage, pageSize });
        }).RequireAuthorization(AdminIdentityServices.ManageCustomers);
        app.MapGet("/api/admin/customers/{id:guid}", async (Guid id, HttpContext context, CustomerIdentityDbContext db, IDataProtectionProvider protection, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "private, no-store";
            var actor = actors.GetRequiredActor();
            var user = await db.Users.AsNoTracking().Where(x => x.Id == id)
                .Select(x => new { x.Id, x.UserName, x.Email, x.PhoneNumber, x.CreatedAtUtc, x.IsActive, x.ProtectedProfile }).SingleOrDefaultAsync(ct);
            if (user is null) return Results.NotFound();
            string? fullName = null, address = null, phone = user.PhoneNumber, identityNumber = null, identityIssueDate = null, taxNumber = null;
            var profileAvailable = true;
            if (user.ProtectedProfile is not null)
            {
                try
                {
                    using var profile = JsonDocument.Parse(protection.CreateProtector("SangRental.CustomerProfile.v1").Unprotect(user.ProtectedProfile));
                    string? Read(string key) => profile.RootElement.TryGetProperty(key, out var value) && value.ValueKind == JsonValueKind.String ? value.GetString() : null;
                    fullName = Read("FullName"); address = Read("Address");
                    if (string.IsNullOrWhiteSpace(phone)) phone = Read("Phone");
                    if (actor.IsAdmin) { identityNumber = Read("IdentityNumber"); identityIssueDate = Read("IdentityIssueDate"); taxNumber = Read("TaxNumber"); }
                }
                catch (Exception ex) when (ex is CryptographicException or JsonException or InvalidOperationException) { profileAvailable = false; }
            }
            var auditId = Guid.CreateVersion7(); var now = DateTime.UtcNow; var correlationId = Guid.NewGuid();
            const string entityType = "CustomerAccount", action = "AdminProfileViewed";
            await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[CatalogFleetAuditEvents] ([Id], [OccurredAtUtc], [ActorReference], [EntityType], [EntityId], [ActionCode], [Reason], [CorrelationId]) VALUES ({auditId}, {now}, {actor.Reference}, {entityType}, {id}, {action}, {null}, {correlationId})", ct);
            return Results.Ok(new { user.Id, user.UserName, user.Email, user.CreatedAtUtc, user.IsActive, fullName, address, phone, identityNumber, identityIssueDate, taxNumber, identityRestricted = !actor.IsAdmin, profileAvailable });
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
