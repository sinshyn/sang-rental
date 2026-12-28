using System.Security.Claims;
using System.Security.Cryptography.X509Certificates;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Application.CatalogFleet;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Infrastructure.Security;

public static class AdminIdentityServices
{
    public const string PermissionClaim = "permission";
    public const string ManageFleet = "fleet.manage";
    public const string ApproveFleet = "fleet.approve";
    public const string PublishCatalog = "catalog.publish";
    public const string ManageSystemSettings = "page.system-settings";
    public const string ManageReconciliations = "page.payment-reconciliations";
    public const string LogoUploadAccess = "settings.logo-upload";
    public const string ManageOrders = "page.orders";
    public const string CatalogImageAccess = "catalog.image-access";
    public const string ManageModels = "page.catalog-models";
    public const string ManageVouchers = "page.vouchers";
    public const string ManageFleetPage = "page.fleet";
    public const string FleetPageAccess = "fleet.page-access";
    public const string ManageCategories = "page.catalog-categories";
    public const string ManageBrands = "page.catalog-brands";
    public const string CatalogPageAccess = "catalog.page-access";
    public const string ViewInquiries = "page.inquiries";
    public const string ManageCustomerAlbum = "page.customer-album";
    public const string ManageCustomerReviews = "page.customer-reviews";
    public const string ManageEmployees = "page.employees";
    public const string ManageBookingLocations = "page.booking-locations";
    public const string ManageArticles = "page.articles";
    public const string ViewRentals = "page.rentals";
    public const string ManageCustomers = "page.customers";
    public static readonly string[] PagePermissions = [ManageSystemSettings, ManageReconciliations, ManageOrders, ManageModels, ManageVouchers, ManageFleetPage, ManageCategories, ManageBrands, ViewInquiries, ManageCustomerAlbum, ManageCustomerReviews, ManageEmployees, ManageBookingLocations, ManageArticles, ViewRentals, ManageCustomers];

    public static IServiceCollection AddAdminIdentity(
        this IServiceCollection services,
        IConfiguration configuration,
        bool relaxedDevelopmentPasswordPolicy = false, bool production = false)
    {
        var protection = services.AddDataProtection().SetApplicationName("SangRental.Admin.Identity.v1");
        if (production)
        {
            var directory = configuration["DataProtection:KeyDirectory"];
            var certificatePath = configuration["DataProtection:CertificatePath"];
            var certificatePassword = configuration["DataProtection:CertificatePassword"];
            if (string.IsNullOrWhiteSpace(directory) || !Path.IsPathFullyQualified(directory) || !Directory.Exists(directory)
                || string.IsNullOrWhiteSpace(certificatePath) || !Path.IsPathFullyQualified(certificatePath) || !File.Exists(certificatePath)
                || string.IsNullOrWhiteSpace(certificatePassword))
                throw new InvalidOperationException("Production Data Protection requires a persistent key directory and encryption certificate.");
            var certificate = X509CertificateLoader.LoadPkcs12FromFile(certificatePath, certificatePassword, System.Security.Cryptography.X509Certificates.X509KeyStorageFlags.EphemeralKeySet);
            if (!certificate.HasPrivateKey) throw new InvalidOperationException("Data Protection certificate requires a private key.");
            protection.PersistKeysToFileSystem(new DirectoryInfo(directory)).ProtectKeysWithCertificate(certificate);
        }
        else if (configuration["DataProtection:KeyDirectory"] is { Length: > 0 } keyDirectory)
        {
            protection.PersistKeysToFileSystem(new DirectoryInfo(keyDirectory));
            if (OperatingSystem.IsWindows()) protection.ProtectKeysWithDpapi();
        }

        services.AddIdentity<AdminUser, IdentityRole<Guid>>(options =>
        {
            options.Password.RequiredLength = relaxedDevelopmentPasswordPolicy ? 6 : 12;
            options.Password.RequireUppercase = true;
            options.Password.RequireLowercase = true;
            options.Password.RequireDigit = true;
            options.Password.RequireNonAlphanumeric = !relaxedDevelopmentPasswordPolicy;
            options.Password.RequiredUniqueChars = relaxedDevelopmentPasswordPolicy ? 1 : 4;
            options.Lockout.MaxFailedAccessAttempts = 5;
            options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
            options.User.RequireUniqueEmail = false; // Internal usernames; email delivery is not configured yet.
        }).AddEntityFrameworkStores<SangRentalDbContext>().AddDefaultTokenProviders();
        services.Configure<SecurityStampValidatorOptions>(options => options.ValidationInterval = TimeSpan.Zero);
        services.ConfigureApplicationCookie(options =>
        {
            options.Cookie.Name = "__Host-SangRental.Admin";
            options.Cookie.Path = "/";
            options.Cookie.HttpOnly = true;
            options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
            options.Cookie.SameSite = SameSiteMode.Strict;
            options.ExpireTimeSpan = TimeSpan.FromMinutes(30);
            options.SlidingExpiration = false;
            options.LoginPath = "/account/login";
            options.AccessDeniedPath = "/account/access-denied";
            options.EventsType = typeof(AdminCookieEvents);
        });
        services.AddScoped<AdminCookieEvents>();
        services.AddHttpContextAccessor();
        services.AddScoped<ICatalogFleetActorSource, HttpCatalogFleetActorSource>();
        services.AddScoped<CatalogFleetCommandService>();
        services.AddScoped<CatalogFleetSetupService>();
        services.AddScoped<AdminSignInService>();
        services.AddScoped<AdminProvisioningService>();
        services.AddAuthorization(options =>
        {
            options.AddPolicy("AdminAccess", policy => policy.RequireAuthenticatedUser().RequireRole("Admin"));
            foreach (var pagePermission in PagePermissions)
                options.AddPolicy(pagePermission, policy => policy.RequireAuthenticatedUser().RequireAssertion(context =>
                    context.User.IsInRole("Admin") || (context.User.IsInRole("Manager") || context.User.IsInRole("Staff"))
                    && context.User.HasClaim(PermissionClaim, pagePermission)));
            options.AddPolicy(CatalogPageAccess, policy => policy.RequireAuthenticatedUser().RequireAssertion(context =>
            {
                if (context.User.IsInRole("Admin")) return true;
                if (!context.User.IsInRole("Manager") && !context.User.IsInRole("Staff")) return false;
                if (context.Resource is not HttpContext http) return false;
                var path = http.Request.Path;
                if (HttpMethods.IsGet(http.Request.Method) && path.Equals(new PathString("/api/admin/catalog/management/models"))
                    && context.User.HasClaim(PermissionClaim, ManageFleetPage)) return true;
                if ((path.StartsWithSegments("/api/admin/catalog/models") || path.StartsWithSegments("/api/admin/catalog/management/models")
                    || path.StartsWithSegments("/api/admin/catalog/management/model-options") || path.StartsWithSegments("/api/admin/catalog/model-order"))
                    && context.User.HasClaim(PermissionClaim, ManageModels)) return true;
                if (path.StartsWithSegments("/api/admin/catalog/management/vouchers") && context.User.HasClaim(PermissionClaim, ManageVouchers)) return true;
                return (path.StartsWithSegments("/api/admin/catalog/categories") || path.StartsWithSegments("/api/admin/catalog/management/categories"))
                    && context.User.HasClaim(PermissionClaim, ManageCategories)
                    || (path.StartsWithSegments("/api/admin/catalog/brands") || path.StartsWithSegments("/api/admin/catalog/management/brands"))
                    && context.User.HasClaim(PermissionClaim, ManageBrands);
            }));
            options.AddPolicy(LogoUploadAccess, policy => policy.RequireAuthenticatedUser().RequireAssertion(context =>
                context.User.IsInRole("Admin") || (context.User.IsInRole("Staff") || context.User.IsInRole("Manager"))
                && (context.User.HasClaim(PermissionClaim, ManageBrands) || context.User.HasClaim(PermissionClaim, ManageSystemSettings))));
            options.AddPolicy(CatalogImageAccess, policy => policy.RequireAuthenticatedUser().RequireAssertion(context =>
            {
                if (context.User.IsInRole("Admin")) return true;
                if (!context.User.IsInRole("Staff") && !context.User.IsInRole("Manager")) return false;
                if (context.User.HasClaim(PermissionClaim, ManageModels)) return true;
                return context.Resource is HttpContext http && HttpMethods.IsGet(http.Request.Method)
                    && http.Request.Path.Value?.EndsWith("/content", StringComparison.OrdinalIgnoreCase) == true
                    && context.User.HasClaim(PermissionClaim, ManageOrders);
            }));
            options.AddPolicy(FleetPageAccess, policy => policy.RequireAuthenticatedUser().RequireAssertion(context =>
                context.User.IsInRole("Admin") || (context.User.IsInRole("Staff") || context.User.IsInRole("Manager"))
                && context.User.HasClaim(PermissionClaim, ManageFleetPage) || context.User.IsInRole("Manager")
                && context.User.HasClaim(PermissionClaim, ManageFleet)));
            foreach (var permission in new[] { ManageFleet, ApproveFleet, PublishCatalog })
                options.AddPolicy(permission, policy => policy.RequireAuthenticatedUser().RequireAssertion(context =>
                    context.User.IsInRole("Admin") || context.User.IsInRole("Manager")
                    && context.User.HasClaim(PermissionClaim, permission)));
        });
        services.AddAntiforgery(options =>
        {
            options.HeaderName = "X-CSRF-TOKEN";
            options.Cookie.Name = "__Host-SangRental.Antiforgery";
            options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
            options.Cookie.SameSite = SameSiteMode.Strict;
            options.Cookie.HttpOnly = true;
        });
        return services;
    }
}

public sealed class AdminCookieEvents(ISecurityStampValidator stampValidator, UserManager<AdminUser> users)
    : CookieAuthenticationEvents
{
    public override async Task ValidatePrincipal(CookieValidatePrincipalContext context)
    {
        await stampValidator.ValidateAsync(context);
        if (context.Principal?.Identity?.IsAuthenticated != true) return;
        var user = await users.GetUserAsync(context.Principal);
        var stamp = context.Principal.FindFirst(users.Options.ClaimsIdentity.SecurityStampClaimType)?.Value;
        if (user is null || !user.IsActive || await users.IsLockedOutAsync(user)
            || string.IsNullOrEmpty(stamp) || stamp != await users.GetSecurityStampAsync(user)) context.RejectPrincipal();
    }

    public override Task RedirectToLogin(RedirectContext<CookieAuthenticationOptions> context)
    {
        if (context.Request.Path.StartsWithSegments("/api") || context.Request.Path.StartsWithSegments("/auth"))
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        else context.Response.Redirect(context.RedirectUri);
        return Task.CompletedTask;
    }

    public override Task RedirectToAccessDenied(RedirectContext<CookieAuthenticationOptions> context)
    {
        if (context.Request.Path.StartsWithSegments("/api") || context.Request.Path.StartsWithSegments("/auth"))
            context.Response.StatusCode = StatusCodes.Status403Forbidden;
        else context.Response.Redirect(context.RedirectUri);
        return Task.CompletedTask;
    }
}

public sealed class HttpCatalogFleetActorSource(IHttpContextAccessor accessor) : ICatalogFleetActorSource
{
    public CatalogFleetActor GetRequiredActor()
    {
        var principal = accessor.HttpContext?.User;
        var id = principal?.FindFirstValue(ClaimTypes.NameIdentifier);
        if (principal?.Identity?.IsAuthenticated != true || !Guid.TryParse(id, out _))
            throw new UnauthorizedAccessException("An authenticated server-side actor is required.");
        bool Has(string permission) => principal.IsInRole("Manager")
            && principal.HasClaim(AdminIdentityServices.PermissionClaim, permission);
        bool HasPage(string permission) => (principal.IsInRole("Manager") || principal.IsInRole("Staff"))
            && principal.HasClaim(AdminIdentityServices.PermissionClaim, permission);
        return new CatalogFleetActor(id, principal.IsInRole("Admin"),
            Has(AdminIdentityServices.ManageFleet) || HasPage(AdminIdentityServices.ManageFleetPage), Has(AdminIdentityServices.ApproveFleet) || HasPage(AdminIdentityServices.ManageFleetPage),
            Has(AdminIdentityServices.PublishCatalog),
            HasPage(AdminIdentityServices.ManageCategories), HasPage(AdminIdentityServices.ManageBrands), HasPage(AdminIdentityServices.ManageFleetPage),
            HasPage(AdminIdentityServices.ManageModels), HasPage(AdminIdentityServices.ManageVouchers),
            HasPage(AdminIdentityServices.ManageSystemSettings), HasPage(AdminIdentityServices.ManageReconciliations), HasPage(AdminIdentityServices.ManageBookingLocations));
    }
}
