using System.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class AdminEmployeeEndpoints
{
    public sealed record CreateEmployee(string? UserName, string? Email, string? Password, string? Role, string[]? Permissions);
    public sealed record UpdateEmployee(string? UserName, string? Email, string? Role, string[]? Permissions, bool IsActive, string? Version);
    public sealed record DeleteEmployee(string? Version);
    private static readonly string[] AllowedPermissions = [AdminIdentityServices.ManageFleet, AdminIdentityServices.ApproveFleet, AdminIdentityServices.PublishCatalog, .. AdminIdentityServices.PagePermissions];
    private static bool Valid(string? userName, string? email, string? role, string[]? permissions) =>
        !string.IsNullOrWhiteSpace(userName) && userName.Trim().Length <= 256 && (email?.Length ?? 0) <= 254
        && (string.IsNullOrWhiteSpace(email) || new System.ComponentModel.DataAnnotations.EmailAddressAttribute().IsValid(email.Trim()))
        && role is "Staff" or "Manager" && permissions is not null && permissions.Distinct().Count() == permissions.Length
        && permissions.All(AllowedPermissions.Contains) && (role == "Manager" || permissions.All(AdminIdentityServices.PagePermissions.Contains));

    public static void MapAdminEmployeeEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/admin/employees").RequireAuthorization("AdminAccess");
        group.MapGet("/", async (HttpContext context, SangRentalDbContext db, UserManager<AdminUser> users, int? page, CancellationToken ct) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            var index = page ?? 1;
            if (index is < 1 or > 100000) return Results.BadRequest();
            const int size = 25;
            var query = db.Users.AsNoTracking().Where(u => db.UserRoles.Any(ur => ur.UserId == u.Id && db.Roles.Any(r => r.Id == ur.RoleId && (r.Name == "Staff" || r.Name == "Manager")))
                && !db.UserRoles.Any(ur => ur.UserId == u.Id && db.Roles.Any(r => r.Id == ur.RoleId && r.Name == "Admin")));
            var total = await query.CountAsync(ct);
            var pageUsers = await query.OrderBy(u => u.NormalizedUserName).ThenBy(u => u.Id).Skip((index - 1) * size).Take(size).ToListAsync(ct);
            var items = new List<object>();
            foreach (var user in pageUsers)
            {
                var roles = await users.GetRolesAsync(user);
                var claims = await users.GetClaimsAsync(user);
                items.Add(new { user.Id, user.UserName, user.Email, user.IsActive, Role = roles.Contains("Manager") ? "Manager" : "Staff", Permissions = claims.Where(c => c.Type == AdminIdentityServices.PermissionClaim && AllowedPermissions.Contains(c.Value)).Select(c => c.Value).ToArray(), Version = user.ConcurrencyStamp });
            }
            return Results.Ok(new { items, total, page = index, pageSize = size });
        });
        group.MapPost("/", async (CreateEmployee request, SangRentalDbContext db, UserManager<AdminUser> users, RoleManager<IdentityRole<Guid>> roles, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin) return Results.Forbid();
            if (!Valid(request.UserName, request.Email, request.Role, request.Permissions) || string.IsNullOrEmpty(request.Password) || request.Password.Length is < 12 or > 256
                || !request.Password.Any(c => c is >= 'A' and <= 'Z') || !request.Password.Any(c => c is >= 'a' and <= 'z')
                || !request.Password.Any(c => c is >= '0' and <= '9') || !request.Password.Any(c => !char.IsAsciiLetterOrDigit(c))) return Results.BadRequest();
            if (!await roles.RoleExistsAsync(request.Role!)) return Results.Conflict();
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var user = new AdminUser { UserName = request.UserName!.Trim(), Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim(), IsActive = true };
            var result = await users.CreateAsync(user, request.Password);
            if (!result.Succeeded) return Results.BadRequest(new { codes = result.Errors.Select(e => e.Code).ToArray() });
            if (!(await users.AddToRoleAsync(user, request.Role!)).Succeeded) return Results.Conflict();
            foreach (var permission in request.Permissions!)
                if (!(await users.AddClaimAsync(user, new System.Security.Claims.Claim(AdminIdentityServices.PermissionClaim, permission))).Succeeded) return Results.Conflict();
            db.Add(Audit(user.Id, "EmployeeCreated", actor.Reference, $"Role={request.Role}; Active=true; Permissions={string.Join(',', request.Permissions!)}")); await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
            return Results.Created($"/api/admin/employees/{user.Id}", new { user.Id });
        }).AddEndpointFilter<SecureMutationFilter>();
        group.MapPut("/{id:guid}", async (Guid id, UpdateEmployee request, SangRentalDbContext db, UserManager<AdminUser> users, RoleManager<IdentityRole<Guid>> roles, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin) return Results.Forbid();
            if (!Valid(request.UserName, request.Email, request.Role, request.Permissions) || string.IsNullOrWhiteSpace(request.Version) || request.Version.Length > 128) return Results.BadRequest();
            if (!await roles.RoleExistsAsync(request.Role!)) return Results.Conflict();
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var user = await users.FindByIdAsync(id.ToString());
            if (user is null) return Results.NotFound();
            var existingRoles = await users.GetRolesAsync(user);
            if (existingRoles.Contains("Admin") || !existingRoles.Any(r => r is "Staff" or "Manager") || existingRoles.Any(r => r is not ("Staff" or "Manager"))) return Results.Forbid();
            if (user.ConcurrencyStamp != request.Version) return Results.Conflict();
            user.UserName = request.UserName!.Trim(); user.Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim(); user.IsActive = request.IsActive;
            if (!(await users.UpdateAsync(user)).Succeeded) return Results.Conflict();
            foreach (var oldRole in existingRoles.Where(r => r != request.Role)) if (!(await users.RemoveFromRoleAsync(user, oldRole)).Succeeded) return Results.Conflict();
            if (!existingRoles.Contains(request.Role!) && !(await users.AddToRoleAsync(user, request.Role!)).Succeeded) return Results.Conflict();
            var existingClaims = (await users.GetClaimsAsync(user)).Where(c => c.Type == AdminIdentityServices.PermissionClaim && AllowedPermissions.Contains(c.Value)).ToArray();
            if (existingClaims.Length > 0 && !(await users.RemoveClaimsAsync(user, existingClaims)).Succeeded) return Results.Conflict();
            foreach (var permission in request.Permissions!) if (!(await users.AddClaimAsync(user, new System.Security.Claims.Claim(AdminIdentityServices.PermissionClaim, permission))).Succeeded) return Results.Conflict();
            if (!(await users.UpdateSecurityStampAsync(user)).Succeeded) return Results.Conflict();
            db.Add(Audit(user.Id, "EmployeeUpdated", actor.Reference, $"Role={request.Role}; Active={request.IsActive}; Permissions={string.Join(',', request.Permissions!)}")); await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
        group.MapDelete("/{id:guid}", async (Guid id, [FromBody] DeleteEmployee request, SangRentalDbContext db, UserManager<AdminUser> users, ICatalogFleetActorSource actors, CancellationToken ct) =>
        {
            var actor = actors.GetRequiredActor();
            if (!actor.IsAdmin) return Results.Forbid();
            if (string.IsNullOrWhiteSpace(request.Version) || request.Version.Length > 128) return Results.BadRequest();
            await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
            var user = await users.FindByIdAsync(id.ToString());
            if (user is null) return Results.NotFound();
            var existingRoles = await users.GetRolesAsync(user);
            if (existingRoles.Contains("Admin") || !existingRoles.Any(r => r is "Staff" or "Manager") || existingRoles.Any(r => r is not ("Staff" or "Manager"))) return Results.Forbid();
            if (user.ConcurrencyStamp != request.Version) return Results.Conflict();
            if (!(await users.DeleteAsync(user)).Succeeded) return Results.Conflict();
            db.Add(Audit(id, "EmployeeDeleted", actor.Reference, "Employee account deleted"));
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).AddEndpointFilter<SecureMutationFilter>();
    }
    private static CatalogFleetAuditEvent Audit(Guid id, string action, string actor, string details) => new() { EntityType = "EmployeeAccount", EntityId = id, ActionCode = action, Reason = details, ActorReference = actor, OccurredAtUtc = DateTime.UtcNow, CorrelationId = Guid.NewGuid() };
}
