using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;

namespace SangRental.Infrastructure.Security;

public sealed class CustomerSignInService(UserManager<CustomerUser> users)
{
    private static readonly PasswordHasher<CustomerUser> DummyHasher = new();
    private static readonly CustomerUser DummyUser = new();
    private static readonly string DummyHash = DummyHasher.HashPassword(DummyUser, Guid.NewGuid().ToString());

    public async Task<bool> SignInAsync(HttpContext context, string username, string password)
    {
        if (string.IsNullOrWhiteSpace(username) || username.Length > 256 || string.IsNullOrEmpty(password) || password.Length > 256)
            return false;
        var user = await users.FindByNameAsync(username.Trim());
        if (user is null)
        {
            _ = DummyHasher.VerifyHashedPassword(DummyUser, DummyHash, password);
            return false;
        }
        if (!user.IsActive || await users.IsLockedOutAsync(user)) return false;
        if (!await users.CheckPasswordAsync(user, password))
        {
            await users.AccessFailedAsync(user);
            return false;
        }
        if (user.TwoFactorEnabled) return false;
        if (!(await users.ResetAccessFailedCountAsync(user)).Succeeded) return false;
        return await SignInUserAsync(context, user);
    }

    public async Task<bool> SignInUserAsync(HttpContext context, CustomerUser user)
    {
        if (!user.IsActive || user.TwoFactorEnabled || await users.IsLockedOutAsync(user)) return false;
        var stamp = await users.GetSecurityStampAsync(user);
        if (string.IsNullOrEmpty(stamp)) return false;
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString("D")),
            new Claim(ClaimTypes.Name, user.UserName!),
            new Claim(users.Options.ClaimsIdentity.SecurityStampClaimType, stamp)
        };
        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, CustomerIdentityServices.Scheme));
        await context.SignInAsync(CustomerIdentityServices.Scheme, principal, new AuthenticationProperties { IsPersistent = false });
        return true;
    }

    public async Task SignOutAsync(HttpContext context)
    {
        var auth = await context.AuthenticateAsync(CustomerIdentityServices.Scheme);
        var id = auth.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
        var user = id is null ? null : await users.FindByIdAsync(id);
        if (user is not null && !(await users.UpdateSecurityStampAsync(user)).Succeeded)
            throw new InvalidOperationException("Customer session revocation failed.");
        await context.SignOutAsync(CustomerIdentityServices.Scheme);
    }
}
