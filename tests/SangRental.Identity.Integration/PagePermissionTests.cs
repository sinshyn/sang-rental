using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Hosting;
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using System.Text.Encodings.Web;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Infrastructure.Security;
using SangRental.Domain.Pricing;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyPagePermissionsAsync()
    {
        Check(RecordedBookingPayment.Amount(110000, 100000, 0, true, true, false) == 100000, "Manual advance records only the amount due now");
        Check(RecordedBookingPayment.Amount(110000, 110000, 0, true, true, false) == 110000, "Manual full payment records the full amount");
        Check(RecordedBookingPayment.Amount(110000, 100000, 0, true, true, true) == 110000, "Confirmed balance completes payment");
        Check(RecordedBookingPayment.Amount(110000, 100000, 0, true, false, false) is null, "Ambiguous historical manual payment requires reconciliation");
        Check(RecordedBookingPayment.Amount(110000, 100000, 100000, false, false, false) == 100000, "Online advance remains partial");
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
        Check(!await Allowed(Principal("Staff", AdminIdentityServices.ManageEmployees), "AdminAccess"), "Employee page does not allow staff to assign permissions");
        Check(!await Allowed(Principal("Manager", AdminIdentityServices.ManageEmployees), "AdminAccess"), "Employee page does not allow managers to assign permissions");
        Check(!await Allowed(Principal("Manager", AdminIdentityServices.ViewInquiries), AdminIdentityServices.ManageFleet), "Page grant does not confer fleet rights");
        foreach (var permission in AdminIdentityServices.PagePermissions.Where(permission => permission != AdminIdentityServices.ViewInquiries))
        {
            Check(await Allowed(Principal("Staff", permission), permission), "Staff with page permission allowed");
            Check(await Allowed(Principal("Manager", permission), permission), "Manager with page permission allowed");
            Check(!await Allowed(Principal("Staff"), permission), "Staff without page permission denied");
            Check(!await Allowed(Principal("Staff", AdminIdentityServices.ViewInquiries), permission), "Other page permission denied");
        }
        async Task<bool> CatalogAllowed(string role, string permission, string path)
        {
            var context = new DefaultHttpContext();
            context.Request.Method = "GET";
            context.Request.Path = path;
            return (await authorization.AuthorizeAsync(Principal(role, permission), context, AdminIdentityServices.CatalogPageAccess)).Succeeded;
        }
        foreach (var role in new[] { "Staff", "Manager" })
        {
            Check(await CatalogAllowed(role, AdminIdentityServices.ManageCategories, "/api/admin/catalog/management/categories"), "Category grant permits category API");
            Check(await CatalogAllowed(role, AdminIdentityServices.ManageCategories, "/api/admin/catalog/categories/123/status"), "Category grant permits category mutation API");
            Check(!await CatalogAllowed(role, AdminIdentityServices.ManageCategories, "/api/admin/catalog/management/brands"), "Category grant cannot access brands");
            Check(await CatalogAllowed(role, AdminIdentityServices.ManageBrands, "/api/admin/catalog/management/brands/123/status"), "Brand grant permits brand mutation API");
            Check(!await CatalogAllowed(role, AdminIdentityServices.ManageBrands, "/api/admin/catalog/management/models"), "Brand grant cannot access models");
            Check(!await CatalogAllowed(role, AdminIdentityServices.ManageBrands, "/api/admin/catalog/brands-extra"), "Path prefix cannot bypass brand isolation");
            var accessor = new HttpContextAccessor { HttpContext = new DefaultHttpContext { User = Principal(role, AdminIdentityServices.ManageCategories) } };
            accessor.HttpContext.User.Identities.First().AddClaim(new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()));
            var actor = new HttpCatalogFleetActorSource(accessor).GetRequiredActor();
            Check(actor.CanManageCategories && !actor.CanManageBrands && !actor.IsAdmin, "Service actor receives only granted capability");
        }
        foreach (var role in new[] { "Staff", "Manager" })
        {
            var principal = Principal(role, AdminIdentityServices.ManageFleetPage);
            Check((await authorization.AuthorizeAsync(principal, null, AdminIdentityServices.FleetPageAccess)).Succeeded, "Fleet page grant permits fleet operations");
            Check(await CatalogAllowed(role, AdminIdentityServices.ManageFleetPage, "/api/admin/catalog/management/models"), "Fleet grant permits shared model list");
            Check(!await CatalogAllowed(role, AdminIdentityServices.ManageFleetPage, "/api/admin/catalog/management/models/123/pricing"), "Fleet grant cannot access model management");
            var accessor = new HttpContextAccessor { HttpContext = new DefaultHttpContext { User = principal } };
            principal.Identities.First().AddClaim(new Claim(ClaimTypes.NameIdentifier, Guid.NewGuid().ToString()));
            var actor = new HttpCatalogFleetActorSource(accessor).GetRequiredActor();
            Check(actor.CanManageVehicleRecords && actor.CanManageFleet && actor.CanApproveFleet && !actor.CanManageCategories, "Fleet grant yields fleet service capabilities only");
        }
        Check(!(await authorization.AuthorizeAsync(Principal("Staff"), null, AdminIdentityServices.FleetPageAccess)).Succeeded, "Fleet access requires grant");
        foreach (var role in new[] { "Staff", "Manager" })
        {
            Check(await CatalogAllowed(role, AdminIdentityServices.ManageModels, "/api/admin/catalog/management/models/123/price"), "Model grant permits model pricing API");
            Check(!await CatalogAllowed(role, AdminIdentityServices.ManageModels, "/api/admin/catalog/management/vouchers"), "Model grant cannot access vouchers");
            Check(await CatalogAllowed(role, AdminIdentityServices.ManageVouchers, "/api/admin/catalog/management/vouchers/123"), "Voucher grant permits voucher API");
            Check(!await CatalogAllowed(role, AdminIdentityServices.ManageVouchers, "/api/admin/catalog/management/models"), "Voucher grant cannot access model API");
            var imageContext = new DefaultHttpContext(); imageContext.Request.Method = "GET"; imageContext.Request.Path = "/api/admin/catalog/models/1/images/2/content";
            var orderPrincipal = Principal(role, AdminIdentityServices.ManageOrders);
            Check((await authorization.AuthorizeAsync(orderPrincipal, imageContext, AdminIdentityServices.CatalogImageAccess)).Succeeded, "Orders may read model image content");
            imageContext.Request.Method = "POST";
            Check(!(await authorization.AuthorizeAsync(orderPrincipal, imageContext, AdminIdentityServices.CatalogImageAccess)).Succeeded, "Orders cannot mutate model images");
            Check(!(await authorization.AuthorizeAsync(orderPrincipal, null, "AdminAccess")).Succeeded, "Orders cannot approve manual payments");
        }
        Check(!await CatalogAllowed("Customer", AdminIdentityServices.ManageBrands, "/api/admin/catalog/brands"), "Customer cannot use brand grant");
        Console.WriteLine("PASS page permission authorization");
    }

    private static async Task VerifyPageEndpointGuardsAsync()
    {
        await using var app = CreateFactory("Server=127.0.0.1,1;Database=unused;User Id=unused;Password=unused;TrustServerCertificate=True").WithWebHostBuilder(builder =>
            builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "PageGuard"; o.DefaultChallengeScheme = "PageGuard"; })
                .AddScheme<AuthenticationSchemeOptions, PageGuardHandler>("PageGuard", _ => { }))
            .ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?> { ["ManualPayments:Enabled"] = "true", ["Handover:Enabled"] = "true", ["BookingDocuments:Enabled"] = "false" })));
        using var client = Client(app);
        async Task CheckPost(string permission, string path, object body, HttpStatusCode expected)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, path) { Content = JsonContent.Create(body) };
            request.Headers.Add("X-Test-Permission", permission);
            var response = await client.SendAsync(request);
            Check(response.StatusCode == expected, $"{permission} POST {path}: expected {expected}, got {response.StatusCode}");
        }
        foreach (var role in new[] { "Staff", "Manager" })
        {
            client.DefaultRequestHeaders.Remove("X-Test-Role"); client.DefaultRequestHeaders.Add("X-Test-Role", role);
            async Task CheckGet(string permission, string path, HttpStatusCode expected)
            {
                using var request = new HttpRequestMessage(HttpMethod.Get, path);
                request.Headers.Add("X-Test-Permission", permission);
                using var response = await client.SendAsync(request);
                Check(response.StatusCode == expected, $"{permission} GET {path}: expected {expected}, got {response.StatusCode}");
            }
            await CheckGet(AdminIdentityServices.ManageOrders, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/handover/invalid", HttpStatusCode.NotFound);
            await CheckGet(AdminIdentityServices.ViewInquiries, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/handover/signature", HttpStatusCode.Forbidden);
            await CheckGet(AdminIdentityServices.ManageOrders, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/documents/", HttpStatusCode.ServiceUnavailable);
            await CheckGet(AdminIdentityServices.ViewInquiries, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/documents/", HttpStatusCode.Forbidden);
            await CheckPost(AdminIdentityServices.ManageOrders, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/reconcile-manual-payment", new { verifiedAmount = 1 }, HttpStatusCode.BadRequest);
            await CheckPost(AdminIdentityServices.ViewInquiries, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/reconcile-manual-payment", new { verifiedAmount = 1 }, HttpStatusCode.Forbidden);
            await CheckPost(AdminIdentityServices.ManageOrders, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/cancel", new { vehicleNotHandedOver = true }, HttpStatusCode.BadRequest);
            await CheckPost(AdminIdentityServices.ViewInquiries, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/cancel", new { vehicleNotHandedOver = true }, HttpStatusCode.Forbidden);
            await CheckPost(AdminIdentityServices.ManageCategories, "/api/admin/catalog/categories", new { }, HttpStatusCode.BadRequest);
            await CheckPost(AdminIdentityServices.ManageCategories, "/api/admin/catalog/brands", new { }, HttpStatusCode.Forbidden);
            await CheckPost(AdminIdentityServices.ManageBrands, "/api/admin/catalog/brands", new { }, HttpStatusCode.BadRequest);
            await CheckPost(AdminIdentityServices.ManageModels, "/api/admin/catalog/management/models/draft-with-price", new { }, HttpStatusCode.BadRequest);
            await CheckPost(AdminIdentityServices.ManageVouchers, "/api/admin/catalog/management/vouchers", new { }, HttpStatusCode.BadRequest);
            await CheckPost(AdminIdentityServices.ManageFleetPage, "/api/admin/fleet/vehicles/00000000-0000-0000-0000-000000000001/activate", new { }, HttpStatusCode.BadRequest);
            await CheckPost(AdminIdentityServices.ManageOrders, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/confirm-payment", new { }, HttpStatusCode.BadRequest);
            await CheckPost(AdminIdentityServices.ViewInquiries, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/confirm-payment", new { }, HttpStatusCode.Forbidden);
            await CheckPost(AdminIdentityServices.ManageOrders, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/confirm-handover-balance", new { }, HttpStatusCode.BadRequest);
            await CheckPost(AdminIdentityServices.ViewInquiries, "/api/admin/bookings/00000000-0000-0000-0000-000000000001/confirm-handover-balance", new { }, HttpStatusCode.Forbidden);
            await CheckPost(AdminIdentityServices.ManageEmployees, "/api/admin/employees", new { }, HttpStatusCode.Forbidden);
            await CheckPost(AdminIdentityServices.ManageReconciliations, "/api/admin/payment-reconciliations/1/history", new { }, HttpStatusCode.BadRequest);
            await CheckPost(AdminIdentityServices.ManageOrders, "/api/admin/payment-reconciliations/1/history", new { }, HttpStatusCode.Forbidden);
            await CheckPost(AdminIdentityServices.ManageOrders, "/api/admin/system-settings/logo", new { }, HttpStatusCode.Forbidden);
        }
        Console.WriteLine("PASS page endpoint authorization and CSRF guards (no database)");
    }

    private sealed class PageGuardHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync() => Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(
            new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Request.Headers["X-Test-Role"].ToString() == "Manager" ? "aa036da4-4e19-409d-b258-54e0d083e7d8" : "e55d3aec-e029-4a04-bf71-90995f909361"),
                new Claim(ClaimTypes.Role, Request.Headers["X-Test-Role"].ToString()),
                new Claim(AdminIdentityServices.PermissionClaim, Request.Headers["X-Test-Permission"].ToString())], Scheme.Name)), Scheme.Name)));
    }

    private sealed class AlbumPageStaffHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync() => Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(
            new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Guid.Empty.ToString()), new Claim(ClaimTypes.Role, "Staff"), new Claim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageCustomerAlbum)], Scheme.Name)), Scheme.Name)));
    }

    private sealed class EmployeePageStaffHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync() => Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(
            new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Guid.Empty.ToString()), new Claim(ClaimTypes.Role, "Staff"), new Claim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageEmployees)], Scheme.Name)), Scheme.Name)));
    }

    private sealed class EmployeePageManagerHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync() => Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(
            new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Guid.Empty.ToString()), new Claim(ClaimTypes.Role, "Manager"), new Claim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageEmployees)], Scheme.Name)), Scheme.Name)));
    }

    private sealed class ReviewPageStaffHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync() => Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(
            new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Guid.Empty.ToString()), new Claim(ClaimTypes.Role, "Staff"), new Claim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageCustomerReviews)], Scheme.Name)), Scheme.Name)));
    }

    private sealed class CustomerPageStaffHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
        : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync() => Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(
            new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, Guid.Empty.ToString()), new Claim(ClaimTypes.Role, "Staff"), new Claim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageCustomers)], Scheme.Name)), Scheme.Name)));
    }
}
