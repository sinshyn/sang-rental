using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;
using SangRental.Infrastructure.Notifications;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyCustomerIdentityConfigurationAsync()
    {
        var notices = CustomerGoogleRegistrationNotifications.CreateMessages("testuser", "customer@example.invalid", "admin@example.invalid");
        if (notices.Count != 2 || notices[0].Recipient != "customer@example.invalid" || notices[1].Recipient != "admin@example.invalid"
            || notices.Any(x => x.TextContent.Contains("password", StringComparison.OrdinalIgnoreCase)))
            throw new InvalidOperationException("Google registration notifications are incorrect.");
        if (CustomerGoogleRegistrationNotifications.CreateMessages("testuser", "customer@example.invalid", "invalid").Count != 1)
            throw new InvalidOperationException("An invalid admin notification recipient was accepted.");
        if (!CustomerUsername.TryNormalize("User123", out var normalized) || normalized != "user123")
            throw new InvalidOperationException("Customer username is not normalized to lowercase.");
        foreach (var invalid in new[] { "", " user", "user ", "user name", "tên", "user!", "user#", "user$", "user%", "user&", "user*", "user.name", new string('a', 257) })
            if (CustomerUsername.TryNormalize(invalid, out _)) throw new InvalidOperationException("Invalid customer username was accepted.");
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddDbContext<SangRentalDbContext>(options => options.UseSqlServer(
            "Server=localhost;Database=DesignOnly;Integrated Security=true;TrustServerCertificate=true"));
        services.AddAdminIdentity(new ConfigurationBuilder().Build(), relaxedDevelopmentPasswordPolicy: true);
        services.AddCustomerIdentity();
        await using var provider = services.BuildServiceProvider(new ServiceProviderOptions { ValidateScopes = true });
        await using var scope = provider.CreateAsyncScope();
        var admin = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
        var customer = scope.ServiceProvider.GetRequiredService<UserManager<CustomerUser>>();
        if (admin.Options.Password.RequiredLength != 6 || customer.Options.Password.RequiredLength != 8)
            throw new InvalidOperationException("Customer password options changed admin Identity configuration.");
        var passwordValidator = new PasswordValidator<CustomerUser>();
        var testUser = new CustomerUser();
        if (!(await passwordValidator.ValidateAsync(customer, testUser, "Abcdef1!")).Succeeded
            || (await passwordValidator.ValidateAsync(customer, testUser, "Abcde1!")).Succeeded
            || (await passwordValidator.ValidateAsync(customer, testUser, "abcdefgh")).Succeeded)
            throw new InvalidOperationException("Customer password validation does not enforce the expected policy.");
        if (!customer.Options.User.RequireUniqueEmail || admin.Options.User.RequireUniqueEmail)
            throw new InvalidOperationException("Customer email options are not isolated.");
        if (!customer.Options.Tokens.ProviderMap.ContainsKey("CustomerEmail")
            || admin.Options.Tokens.ProviderMap.ContainsKey("CustomerEmail"))
            throw new InvalidOperationException("Customer token provider changed admin Identity configuration.");
        var schemes = scope.ServiceProvider.GetRequiredService<IAuthenticationSchemeProvider>();
        var defaultScheme = await schemes.GetDefaultAuthenticateSchemeAsync();
        var customerScheme = await schemes.GetSchemeAsync(CustomerIdentityServices.Scheme);
        if (defaultScheme?.Name != IdentityConstants.ApplicationScheme || customerScheme is null)
            throw new InvalidOperationException("Customer scheme changed the default admin authentication scheme.");
        var cookie = scope.ServiceProvider.GetRequiredService<IOptionsMonitor<CookieAuthenticationOptions>>()
            .Get(CustomerIdentityServices.Scheme);
        if (cookie.Cookie.Name != "__Host-SangRental.Customer" || cookie.Events.OnValidatePrincipal is null)
            throw new InvalidOperationException("Customer cookie is not configured correctly.");
        Console.WriteLine("PASS customer Identity DI and admin configuration isolation; no database was accessed.");
    }
}
