using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using System.Text.Encodings.Web;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyPagePermissionsAsync()
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddAdminIdentity(new ConfigurationBuilder().Build());
        await using var provider = services.BuildServiceProvider();
        var authorization = provider.GetRequiredService<IAuthorizationService>();
        static ClaimsPrincipal Principal(string role, params string[] permissions) => new(new ClaimsIdentity(
            new[] { new Claim(ClaimTypes.Role, role) }.Concat(permissions.Select(p => new Claim(AdminIdentityServices.PermissionClaim, p))), "test"));
        async Task<bool> Allowed(ClaimsPrincipal principal, string policy) => (await authorization.AuthorizeAsync(principal, null, policy)).Succeeded;
        Check(await Allowed(Principal("Admin"), AdminIdentityServices.ViewInquiries), "Admin may access inquiries");
        Check(await Allowed(Principal("Staff", AdminIdentityServices.ViewInquiries), AdminIdentityServices.ViewInquiries), "Staff may access granted page");
        Check(await Allowed(Principal("Manager", AdminIdentityServices.ViewInquiries), AdminIdentityServices.ViewInquiries), "Manager may access granted page");
        Check(!await Allowed(Principal("Staff"), AdminIdentityServices.ViewInquiries), "Staff without grant is denied");
        Check(!await Allowed(Principal("Manager"), AdminIdentityServices.ViewInquiries), "Manager without grant is denied");
        Check(!await Allowed(Principal("Customer", AdminIdentityServices.ViewInquiries), AdminIdentityServices.ViewInquiries), "Other roles cannot use page claim");
        Check(!await Allowed(new ClaimsPrincipal(new ClaimsIdentity()), AdminIdentityServices.ViewInquiries), "Anonymous request is denied");
        Check(!await Allowed(Principal("Staff", AdminIdentityServices.ViewInquiries), "AdminAccess"), "Page grant does not confer admin rights");
        Check(!await Allowed(Principal("Manager", AdminIdentityServices.ViewInquiries), AdminIdentityServices.ManageFleet), "Page grant does not confer fleet rights");
        foreach (var permission in new[] { AdminIdentityServices.ManageCustomerAlbum, AdminIdentityServices.ManageCustomerReviews })
        {
            Check(await Allowed(Principal("Staff", permission), permission), "Staff with page permission allowed");
            Check(await Allowed(Principal("Manager", permission), permission), "Manager with page permission allowed");
            Check(!await Allowed(Principal("Staff"), permission), "Staff without page permission denied");
            Check(!await Allowed(Principal("Staff", AdminIdentityServices.ViewInquiries), permission), "Other page permission denied");
        }
        Console.WriteLine("PASS page permission authorization");
    }

    private sealed class AlbumPageStaffHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync() => Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(
            new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Guid.Empty.ToString()), new Claim(ClaimTypes.Role, "Staff"), new Claim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageCustomerAlbum)], Scheme.Name)), Scheme.Name)));
    }

    private sealed class ReviewPageStaffHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync() => Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(
            new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Guid.Empty.ToString()), new Claim(ClaimTypes.Role, "Staff"), new Claim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageCustomerReviews)], Scheme.Name)), Scheme.Name)));
    }
}
