using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using SangRental.Infrastructure.Security;

namespace SangRental.Api;

public static class CustomerAuthEndpoints
{
    private sealed record Registration(string Username, string Email, string Password);
    private sealed record Login(string Username, string Password);
    private sealed record Confirmation(Guid UserId, string Token);
    private sealed record GoogleLogin(string Credential, string? Username);
    private sealed record ForgotPassword(string Identifier);
    private sealed record ResetPassword(Guid UserId, string Token, string Password);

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
        group.MapPost("/register", async (Registration request, CustomerRegistrationService registration, CancellationToken ct) =>
        {
            var result = await registration.RegisterAsync(request.Username, request.Email, request.Password, ct);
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
    }
}
