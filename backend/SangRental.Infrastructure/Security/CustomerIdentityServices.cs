using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.Extensions.Logging;
using System.Security.Claims;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Notifications;

namespace SangRental.Infrastructure.Security;

public static class CustomerIdentityServices
{
    public const string Scheme = "SangRental.Customer";
    private const string EmailTokenProvider = "CustomerEmail";
    private const string PasswordResetTokenProvider = "CustomerPasswordReset";

    // Customer options and token-provider registrations are scoped to this UserManager,
    // so registering the customer store cannot change the existing admin Identity options.
    public static IServiceCollection AddCustomerIdentity(this IServiceCollection services)
    {
        services.AddDbContext<CustomerIdentityDbContext>((sp, options) =>
        {
            var connection = sp.GetRequiredService<SangRentalDbContext>().Database.GetConnectionString();
            if (string.IsNullOrWhiteSpace(connection)) throw new InvalidOperationException("Database is not configured.");
            options.UseSqlServer(connection);
        });
        services.AddScoped<IUserStore<CustomerUser>, UserOnlyStore<CustomerUser, CustomerIdentityDbContext, Guid>>();
        services.AddScoped<IPasswordHasher<CustomerUser>, PasswordHasher<CustomerUser>>();
        services.AddScoped<IUserValidator<CustomerUser>, UserValidator<CustomerUser>>();
        services.AddScoped<IPasswordValidator<CustomerUser>, PasswordValidator<CustomerUser>>();
        services.AddScoped<CustomerEmailTokenProvider>();
        services.AddScoped<CustomerPasswordResetTokenProvider>();
        services.AddScoped<UserManager<CustomerUser>>(sp =>
        {
            var options = new IdentityOptions();
            options.Password.RequiredLength = 8;
            options.Password.RequireUppercase = true;
            options.Password.RequireLowercase = true;
            options.Password.RequireDigit = true;
            options.Password.RequireNonAlphanumeric = true;
            options.User.RequireUniqueEmail = true;
            options.Lockout.AllowedForNewUsers = true;
            options.Lockout.MaxFailedAccessAttempts = 5;
            options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
            options.Tokens.ProviderMap[EmailTokenProvider] = new TokenProviderDescriptor(typeof(CustomerEmailTokenProvider));
            options.Tokens.EmailConfirmationTokenProvider = EmailTokenProvider;
            options.Tokens.ProviderMap[PasswordResetTokenProvider] = new TokenProviderDescriptor(typeof(CustomerPasswordResetTokenProvider));
            options.Tokens.PasswordResetTokenProvider = PasswordResetTokenProvider;
            return ActivatorUtilities.CreateInstance<UserManager<CustomerUser>>(sp, Options.Create(options));
        });
        services.AddScoped<CustomerRegistrationService>();
        services.AddScoped<CustomerPasswordResetService>();
        services.AddScoped<ICustomerPasswordResetCommit, CustomerPasswordResetCommit>();
        services.AddScoped<CustomerSignInService>();
        services.AddScoped<CustomerGoogleSignInService>();
        services.AddScoped<CustomerGoogleRegistrationNotifications>();
        services.AddSingleton<GoogleIdTokenVerifier>();
        services.AddAuthentication().AddCookie(Scheme, options =>
        {
            options.Cookie.Name = "__Host-SangRental.Customer";
            options.Cookie.Path = "/";
            options.Cookie.HttpOnly = true;
            options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
            options.Cookie.SameSite = SameSiteMode.Strict;
            options.SlidingExpiration = false;
            options.ExpireTimeSpan = TimeSpan.FromHours(8);
            options.Events = new CookieAuthenticationEvents
            {
                OnValidatePrincipal = async context =>
                {
                    var manager = context.HttpContext.RequestServices.GetRequiredService<UserManager<CustomerUser>>();
                    var id = context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
                    var stamp = context.Principal?.FindFirstValue(manager.Options.ClaimsIdentity.SecurityStampClaimType);
                    var user = id is null ? null : await manager.FindByIdAsync(id);
                    if (user is null || !user.IsActive || await manager.IsLockedOutAsync(user)
                        || string.IsNullOrEmpty(stamp) || stamp != await manager.GetSecurityStampAsync(user))
                        context.RejectPrincipal();
                },
                OnRedirectToLogin = context => { context.Response.StatusCode = StatusCodes.Status401Unauthorized; return Task.CompletedTask; },
                OnRedirectToAccessDenied = context => { context.Response.StatusCode = StatusCodes.Status403Forbidden; return Task.CompletedTask; }
            };
        });
        services.AddAuthorization(options => options.AddPolicy(Scheme, policy =>
            policy.AddAuthenticationSchemes(Scheme).RequireAuthenticatedUser()));
        return services;
    }
}

public sealed class CustomerEmailTokenProvider(IDataProtectionProvider protection, ILogger<DataProtectorTokenProvider<CustomerUser>> logger)
    : DataProtectorTokenProvider<CustomerUser>(protection, Microsoft.Extensions.Options.Options.Create(new DataProtectionTokenProviderOptions
    {
        Name = "SangRental.Customer.EmailConfirmation.v1",
        TokenLifespan = TimeSpan.FromHours(24)
    }), logger);

public sealed class CustomerPasswordResetTokenProvider(IDataProtectionProvider protection, ILogger<DataProtectorTokenProvider<CustomerUser>> logger)
    : DataProtectorTokenProvider<CustomerUser>(protection, Microsoft.Extensions.Options.Options.Create(new DataProtectionTokenProviderOptions
    {
        Name = "SangRental.Customer.PasswordReset.v1",
        TokenLifespan = TimeSpan.FromMinutes(30)
    }), logger);
