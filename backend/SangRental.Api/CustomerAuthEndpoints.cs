using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class CustomerAuthEndpoints
{
    private sealed record Registration(string Username, string Email, string Password, string Phone);
    private sealed record Login(string Username, string Password);
    private sealed record Confirmation(Guid UserId, string Token);
    private sealed record GoogleLogin(string Credential, string? Username);
    private sealed record ForgotPassword(string Identifier);
    private sealed record ResetPassword(Guid UserId, string Token, string Password);
    private sealed record CustomerProfileData(string? FullName, string? Address, string? Phone, string? IdentityNumber, string? TaxNumber, string? IdentityIssueDate);
    private sealed record UpdateCustomerProfile(CustomerProfileData? Profile, string? Version);
    private sealed record ChangeCustomerPassword(string? CurrentPassword, string? NewPassword);

    public static void MapCustomerAuthEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/customer/auth");
        group.AddEndpointFilter(async (context, next) =>
        {
            context.HttpContext.Response.Headers.CacheControl = "no-store";
            if (!context.HttpContext.RequestServices.GetRequiredService<IConfiguration>().GetValue<bool>("CustomerIdentity:Enabled"))
                return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            return await next(context);
        });
        group.MapGet("/csrf", (HttpContext context, IAntiforgery antiforgery) =>
        {
            if (!context.Request.IsHttps) return Results.BadRequest();
            return Results.Ok(new { requestToken = antiforgery.GetAndStoreTokens(context).RequestToken });
        }).RequireAuthorization(CustomerIdentityServices.Scheme);
        group.MapPost("/register", async (Registration request, CustomerRegistrationService registration, CancellationToken ct) =>
        {
            var result = await registration.RegisterAsync(request.Username, request.Email, request.Password, request.Phone, ct);
            if (result.Errors.Any(e => e.Code == "DuplicatePhone")) return Results.Conflict(new { code = "phone_duplicate" });
            if (result.Errors.Any(e => e.Code == "GoogleEmailDuplicate"))
                return Results.Conflict(new { code = "email_duplicate" });
            // Do not reveal whether a username or email is already registered.
            if (!result.Succeeded && result.Errors.Any(e => !e.Code.StartsWith("Duplicate", StringComparison.Ordinal)))
                return Results.BadRequest(new { code = "registration.invalid" });
            return Results.Accepted();
        }).AllowAnonymous().RequireRateLimiting("login").AddEndpointFilter<SecureMutationFilter>()
            .WithMetadata(new RequestSizeLimitAttribute(8192));
        group.MapPost("/confirm", async (Confirmation request, CustomerRegistrationService registration) =>
            await registration.ConfirmEmailAsync(request.UserId, request.Token) ? Results.NoContent() : Results.BadRequest())
            .AllowAnonymous().RequireRateLimiting("login").AddEndpointFilter<SecureMutationFilter>()
            .WithMetadata(new RequestSizeLimitAttribute(16384));
        group.MapPost("/forgot-password", async (ForgotPassword request, CustomerPasswordResetService reset, CancellationToken ct) =>
        {
            if (!reset.IsAvailable) return Results.StatusCode(StatusCodes.Status503ServiceUnavailable);
            await reset.RequestAsync(request.Identifier, ct);
            return Results.Accepted();
        }).AllowAnonymous().RequireRateLimiting("login").AddEndpointFilter<SecureMutationFilter>()
            .WithMetadata(new RequestSizeLimitAttribute(4096));
        group.MapPost("/reset-password", async (ResetPassword request, CustomerPasswordResetService reset) =>
            await reset.ResetAsync(request.UserId, request.Token, request.Password) ? Results.NoContent() : Results.BadRequest())
            .AllowAnonymous().RequireRateLimiting("login").AddEndpointFilter<SecureMutationFilter>()
            .WithMetadata(new RequestSizeLimitAttribute(16384));
        group.MapPost("/login", async (Login request, HttpContext context, CustomerSignInService signIn) =>
            await signIn.SignInAsync(context, request.Username, request.Password) ? Results.NoContent() : Results.Unauthorized())
            .AllowAnonymous().RequireRateLimiting("login").AddEndpointFilter<SecureMutationFilter>()
            .WithMetadata(new RequestSizeLimitAttribute(8192));
        group.MapPost("/logout", async (HttpContext context, CustomerSignInService signIn) =>
        {
            await signIn.SignOutAsync(context);
            return Results.NoContent();
        }).RequireAuthorization(CustomerIdentityServices.Scheme).AddEndpointFilter<SecureMutationFilter>();
        group.MapPost("/google", async (GoogleLogin request, HttpContext context, CustomerGoogleSignInService signIn, CancellationToken ct) =>
        {
            var result = await signIn.SignInAsync(context, request.Credential, request.Username, ct);
            return result is "signed_in" or "username_required" ? Results.Ok(new { code = result }) : Results.BadRequest(new { code = result });
        }).AllowAnonymous().RequireRateLimiting("login").AddEndpointFilter<SecureMutationFilter>()
            .WithMetadata(new RequestSizeLimitAttribute(16384));
        group.MapGet("/session", (HttpContext context) => Results.Ok(new
        {
            userId = context.User.FindFirstValue(ClaimTypes.NameIdentifier),
            username = context.User.FindFirstValue(ClaimTypes.Name)
        })).RequireAuthorization(CustomerIdentityServices.Scheme);
        group.MapGet("/profile", async (HttpContext context, UserManager<CustomerUser> users, CustomerIdentityDbContext db, IDataProtectionProvider protection, CancellationToken ct) =>
        {
            var user = await users.GetUserAsync(context.User);
            if (user is null) return Results.Unauthorized();
            var profile = user.ProtectedProfile is null ? null : JsonSerializer.Deserialize<CustomerProfileData>(protection.CreateProtector("SangRental.CustomerProfile.v1").Unprotect(user.ProtectedProfile));
            if (!string.IsNullOrEmpty(user.PhoneNumber)) profile = profile is null ? new(null, null, user.PhoneNumber, null, null, null) : profile with { Phone = user.PhoneNumber };
            var auditId = Guid.CreateVersion7(); var now = DateTime.UtcNow; var correlationId = Guid.NewGuid();
            var actor = "customer:" + user.Id; const string entity = "CustomerAccount", action = "ProfileViewed";
            await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[CatalogFleetAuditEvents] ([Id], [OccurredAtUtc], [ActorReference], [EntityType], [EntityId], [ActionCode], [Reason], [CorrelationId]) VALUES ({auditId}, {now}, {actor}, {entity}, {user.Id}, {action}, {null}, {correlationId})", ct);
            return Results.Ok(new { username = user.UserName, email = user.Email, profile, version = user.ConcurrencyStamp, hasPassword = await users.HasPasswordAsync(user) });
        }).RequireAuthorization(CustomerIdentityServices.Scheme);
        group.MapPost("/change-password", async (ChangeCustomerPassword request, HttpContext context, CustomerIdentityDbContext db, UserManager<CustomerUser> users, CancellationToken ct) =>
        {
            if (string.IsNullOrEmpty(request.CurrentPassword) || request.CurrentPassword.Length > 256 || string.IsNullOrEmpty(request.NewPassword) || request.NewPassword.Length > 256) return Results.BadRequest();
            var user = await users.GetUserAsync(context.User);
            if (user is null) return Results.Unauthorized();
            if (!await users.HasPasswordAsync(user)) return Results.BadRequest();
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            if (!(await users.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword)).Succeeded) return Results.BadRequest();
            var auditId = Guid.CreateVersion7(); var now = DateTime.UtcNow; var correlationId = Guid.NewGuid();
            var actor = "customer:" + user.Id; const string entity = "CustomerAccount", action = "PasswordChanged";
            await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[CatalogFleetAuditEvents] ([Id], [OccurredAtUtc], [ActorReference], [EntityType], [EntityId], [ActionCode], [Reason], [CorrelationId]) VALUES ({auditId}, {now}, {actor}, {entity}, {user.Id}, {action}, {null}, {correlationId})", ct);
            await transaction.CommitAsync(ct);
            await context.SignOutAsync(CustomerIdentityServices.Scheme);
            return Results.NoContent();
        }).RequireAuthorization(CustomerIdentityServices.Scheme).RequireRateLimiting("login").AddEndpointFilter<SecureMutationFilter>().WithMetadata(new RequestSizeLimitAttribute(4096));
        group.MapPost("/profile", async (UpdateCustomerProfile request, HttpContext context, CustomerIdentityDbContext db, UserManager<CustomerUser> users, IDataProtectionProvider protection, CancellationToken ct) =>
        {
            var user = await users.GetUserAsync(context.User);
            if (user is null) return Results.Unauthorized();
            if (request.Profile is null || string.IsNullOrEmpty(request.Version) || request.Version != user.ConcurrencyStamp) return Results.Conflict();
            static string? Clean(string? value, int max) => value is null ? null : value.Trim() is var trimmed && trimmed.Length <= max && !trimmed.Any(char.IsControl) ? trimmed : throw new ArgumentException();
            CustomerProfileData profile;
            try
            {
                profile = new(Clean(request.Profile.FullName, 200), Clean(request.Profile.Address, 500), Clean(request.Profile.Phone, 50), Clean(request.Profile.IdentityNumber, 50), Clean(request.Profile.TaxNumber, 50), Clean(request.Profile.IdentityIssueDate, 10));
                if (!string.IsNullOrEmpty(profile.IdentityIssueDate) && !DateOnly.TryParseExact(profile.IdentityIssueDate, "yyyy-MM-dd", out _)) return Results.BadRequest();
            }
            catch (ArgumentException) { return Results.BadRequest(); }
            if (!string.IsNullOrEmpty(profile.IdentityNumber) && (profile.IdentityNumber.Length != 12 || profile.IdentityNumber.Any(c => c < '0' || c > '9'))) return Results.BadRequest(new { code = "identity_invalid" });
            string? normalizedPhone = null;
            if (!string.IsNullOrWhiteSpace(profile.Phone) && !CustomerPhone.TryNormalize(profile.Phone, out normalizedPhone)) return Results.BadRequest(new { code = "phone_invalid" });
            if (normalizedPhone is not null && await CustomerPhoneLookup.ExistsAsync(db, protection, normalizedPhone, user.Id, ct)) return Results.Conflict(new { code = "phone_duplicate" });
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            user.ProtectedProfile = protection.CreateProtector("SangRental.CustomerProfile.v1").Protect(JsonSerializer.SerializeToUtf8Bytes(profile));
            user.PhoneNumber = profile.Phone;
            user.NormalizedPhone = normalizedPhone;
            try { if (!(await users.UpdateAsync(user)).Succeeded) return Results.Conflict(); }
            catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 }) { return Results.Conflict(new { code = "phone_duplicate" }); }
            var auditId = Guid.CreateVersion7(); var now = DateTime.UtcNow; var correlationId = Guid.NewGuid();
            var actor = "customer:" + user.Id; const string entity = "CustomerAccount", action = "ProfileUpdated";
            await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[CatalogFleetAuditEvents] ([Id], [OccurredAtUtc], [ActorReference], [EntityType], [EntityId], [ActionCode], [Reason], [CorrelationId]) VALUES ({auditId}, {now}, {actor}, {entity}, {user.Id}, {action}, {null}, {correlationId})", ct);
            await transaction.CommitAsync(ct);
            return Results.NoContent();
        }).RequireAuthorization(CustomerIdentityServices.Scheme).AddEndpointFilter<SecureMutationFilter>().WithMetadata(new RequestSizeLimitAttribute(16384));
    }
}
