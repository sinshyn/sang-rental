using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyAdminEmployeesAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        await using var app = CreateFactory(connection.ConnectionString);
        using var anonymous = Client(app);
        Check((await anonymous.GetAsync("/api/admin/employees")).StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous employee list denied");
        await using var staffApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "EmployeeStaff"; o.DefaultChallengeScheme = "EmployeeStaff"; }).AddScheme<AuthenticationSchemeOptions, BookingStaffTestHandler>("EmployeeStaff", _ => { })));
        using var staff = Client(staffApp);
        Check((await staff.GetAsync("/api/admin/employees")).StatusCode == HttpStatusCode.Forbidden, "Staff employee list denied");
        await using var grantedApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "EmployeePageStaff"; o.DefaultChallengeScheme = "EmployeePageStaff"; }).AddScheme<AuthenticationSchemeOptions, EmployeePageStaffHandler>("EmployeePageStaff", _ => { })));
        using var granted = Client(grantedApp);
        await using var managerApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "EmployeePageManager"; o.DefaultChallengeScheme = "EmployeePageManager"; }).AddScheme<AuthenticationSchemeOptions, EmployeePageManagerHandler>("EmployeePageManager", _ => { })));
        using var manager = Client(managerApp);
        Check((await granted.GetAsync("/api/admin/employees")).StatusCode == HttpStatusCode.OK, "Granted staff may access employees");
        await using var adminApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "EmployeeAdmin"; o.DefaultChallengeScheme = "EmployeeAdmin"; }).AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("EmployeeAdmin", _ => { })));
        using var admin = Client(adminApp);
        var name = "employeetest" + Guid.NewGuid().ToString("N");
        var password = "SyntheticPassword1!";
        var body = new { userName = name, email = name + "@example.invalid", password, role = "Staff", permissions = AdminIdentityServices.PagePermissions.Where(permission => permission != AdminIdentityServices.ManageEmployees).ToArray() };
        var id = Guid.Empty;
        try
        {
            Check((await staff.PostAsJsonAsync("/api/admin/employees", body)).StatusCode == HttpStatusCode.Forbidden, "Staff cannot create employee");
            Check((await admin.PostAsJsonAsync("/api/admin/employees", body)).StatusCode == HttpStatusCode.BadRequest, "Employee create requires CSRF");
            Check((await granted.PostAsJsonAsync("/api/admin/employees", body)).StatusCode == HttpStatusCode.Forbidden, "Granted staff cannot create or assign permissions");
            Check((await manager.PostAsJsonAsync("/api/admin/employees", body)).StatusCode == HttpStatusCode.Forbidden, "Granted manager cannot create or assign permissions");
            var csrf = await admin.GetAsync("/auth/csrf");
            var token = (await csrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var cookie = csrf.Headers.GetValues("Set-Cookie").First(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
            async Task<HttpResponseMessage> Send(HttpMethod method, string url, object payload)
            {
                using var request = new HttpRequestMessage(method, url) { Content = JsonContent.Create(payload) };
                request.Headers.Add("Cookie", cookie); request.Headers.Add("X-CSRF-TOKEN", token);
                return await admin.SendAsync(request);
            }
            var forbiddenRole = new { userName = name, email = name + "@example.invalid", password, role = "Admin", permissions = Array.Empty<string>() };
            Check((await Send(HttpMethod.Post, "/api/admin/employees", forbiddenRole)).StatusCode == HttpStatusCode.BadRequest, "Admin role cannot be created here");
            var shortPassword = new { userName = name, email = name + "@example.invalid", password = "Abcde1!", role = "Staff", permissions = Array.Empty<string>() };
            Check((await Send(HttpMethod.Post, "/api/admin/employees", shortPassword)).StatusCode == HttpStatusCode.BadRequest, "Strong password required even in development");
            var forbiddenPermission = new { userName = name, email = name + "@example.invalid", password, role = "Staff", permissions = new[] { "fleet.manage" } };
            Check((await Send(HttpMethod.Post, "/api/admin/employees", forbiddenPermission)).StatusCode == HttpStatusCode.BadRequest, "Staff cannot receive manager permissions");
            var concurrent = await Task.WhenAll(Send(HttpMethod.Post, "/api/admin/employees", body), Send(HttpMethod.Post, "/api/admin/employees", body));
            Check(concurrent.Count(x => x.StatusCode == HttpStatusCode.Created) == 1 && concurrent.Count(x => x.StatusCode != HttpStatusCode.Created) == 1, "Concurrent duplicate creates at most one employee");
            var created = concurrent.Single(x => x.StatusCode == HttpStatusCode.Created);
            id = (await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
            Check((await Send(HttpMethod.Post, "/api/admin/employees", body)).StatusCode is HttpStatusCode.BadRequest or HttpStatusCode.Conflict, "Duplicate employee rejected");
            var loginCsrf = await anonymous.GetAsync("/auth/csrf");
            var loginToken = (await loginCsrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var loginCookie = loginCsrf.Headers.GetValues("Set-Cookie").First(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
            using (var loginRequest = new HttpRequestMessage(HttpMethod.Post, "/auth/login") { Content = JsonContent.Create(new { username = name, password }) })
            {
                loginRequest.Headers.Add("Cookie", loginCookie); loginRequest.Headers.Add("X-CSRF-TOKEN", loginToken);
                Check((await anonymous.SendAsync(loginRequest)).StatusCode == HttpStatusCode.NoContent, "Employee can sign in");
            }
            Check((await anonymous.GetAsync("/auth/session")).StatusCode == HttpStatusCode.OK, "Employee session is active");
            Check((await anonymous.GetAsync("/api/admin/inquiries")).StatusCode == HttpStatusCode.OK, "Granted inquiry page API is accessible");
            Check((await anonymous.GetAsync("/api/admin/customer-album")).StatusCode == HttpStatusCode.OK, "Granted album API is accessible");
            Check((await anonymous.GetAsync("/api/admin/customer-reviews")).StatusCode == HttpStatusCode.OK, "Granted reviews API is accessible");
            Check((await anonymous.GetAsync("/api/admin/articles/")).StatusCode == HttpStatusCode.OK, "Granted articles API is accessible");
            Check((await anonymous.GetAsync("/api/admin/booking-locations")).StatusCode == HttpStatusCode.OK, "Granted booking locations API is accessible");
            Check((await anonymous.GetAsync("/api/admin/rentals")).StatusCode == HttpStatusCode.OK, "Granted rentals API is accessible");
            Check((await anonymous.GetAsync("/api/admin/customers")).StatusCode == HttpStatusCode.OK, "Granted customers API is accessible");
            foreach (var path in new[] { "/api/admin/catalog/management/categories", "/api/admin/catalog/management/brands", "/api/admin/catalog/management/models", "/api/admin/fleet/vehicles", "/api/admin/bookings", "/api/admin/catalog/management/vouchers", "/api/admin/payment-reconciliations", "/api/admin/system-settings", "/api/admin/delivery-fees" })
                Check((await anonymous.GetAsync(path)).StatusCode == HttpStatusCode.OK, $"Signed-in employee can access granted API {path}");
            Check((await staff.GetAsync("/api/admin/articles/")).StatusCode == HttpStatusCode.Forbidden, "Article API denies missing page permission");
            Check((await staff.GetAsync("/api/admin/booking-locations")).StatusCode == HttpStatusCode.Forbidden, "Booking locations API denies missing page permission");
            Check((await staff.GetAsync("/api/admin/rentals")).StatusCode == HttpStatusCode.Forbidden, "Rentals API denies missing page permission");
            Check((await staff.GetAsync("/api/admin/customers")).StatusCode == HttpStatusCode.Forbidden, "Customers API denies missing page permission");
            Check((await anonymous.GetAsync("/api/admin/employees")).StatusCode == HttpStatusCode.Forbidden, "Page grant does not permit employee administration");
            await using var scope = app.Services.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<SangRentalDbContext>();
            var protectedAdmin = await (from u in db.Users join ur in db.UserRoles on u.Id equals ur.UserId join r in db.Roles on ur.RoleId equals r.Id where r.Name == "Admin" select new { u.Id, u.ConcurrencyStamp, u.UserName, u.Email }).FirstAsync();
            Check((await Send(HttpMethod.Put, $"/api/admin/employees/{protectedAdmin.Id}", new { userName = protectedAdmin.UserName, email = protectedAdmin.Email, role = "Staff", permissions = Array.Empty<string>(), isActive = false, version = protectedAdmin.ConcurrencyStamp })).StatusCode == HttpStatusCode.Forbidden, "Admin account cannot be modified as employee");
            var user = await db.Users.AsNoTracking().SingleAsync(x => x.Id == id);
            var revoke = new { userName = name, email = name + "@example.invalid", role = "Staff", permissions = Array.Empty<string>(), isActive = true, version = user.ConcurrencyStamp };
            Check((await granted.PutAsJsonAsync($"/api/admin/employees/{id}", revoke)).StatusCode == HttpStatusCode.Forbidden, "Granted staff cannot change employee permissions");
            Check((await manager.PutAsJsonAsync($"/api/admin/employees/{id}", revoke)).StatusCode == HttpStatusCode.Forbidden, "Granted manager cannot change employee permissions");
            Check((await Send(HttpMethod.Put, $"/api/admin/employees/{id}", revoke)).StatusCode == HttpStatusCode.NoContent, "Admin revokes page permission");
            Check((await anonymous.GetAsync("/api/admin/inquiries")).StatusCode == HttpStatusCode.Unauthorized, "Revoking page permission immediately invalidates existing session");
            user = await db.Users.AsNoTracking().SingleAsync(x => x.Id == id);
            var oldStamp = user.SecurityStamp;
            var update = new { userName = name, email = name + "@example.invalid", role = "Manager", permissions = new[] { "fleet.manage" }, isActive = false, version = user.ConcurrencyStamp };
            Check((await Send(HttpMethod.Put, $"/api/admin/employees/{id}", update)).StatusCode == HttpStatusCode.NoContent, "Admin updates employee role, permission and activity");
            Check((await Send(HttpMethod.Put, $"/api/admin/employees/{id}", update)).StatusCode == HttpStatusCode.Conflict, "Stale employee update rejected");
            var changed = await db.Users.AsNoTracking().SingleAsync(x => x.Id == id);
            Check(!changed.IsActive && changed.SecurityStamp != oldStamp, "Update revokes old sessions");
            Check((await anonymous.GetAsync("/auth/session")).StatusCode == HttpStatusCode.Unauthorized, "Disabled employee session is revoked immediately");
            Check(await db.UserRoles.AnyAsync(x => x.UserId == id && db.Roles.Any(r => r.Id == x.RoleId && r.Name == "Manager")), "Manager role persisted");
            Check(await db.UserClaims.AnyAsync(x => x.UserId == id && x.ClaimType == "permission" && x.ClaimValue == "fleet.manage"), "Explicit permission persisted");
            Check(await db.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "EmployeeAccount" && x.EntityId == id) == 3, "Employee changes audited");
            Check((await Send(HttpMethod.Delete, $"/api/admin/employees/{protectedAdmin.Id}", new { version = protectedAdmin.ConcurrencyStamp })).StatusCode == HttpStatusCode.Forbidden, "Admin cannot be deleted");
            Check((await staff.SendAsync(new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/employees/{id}") { Content = JsonContent.Create(new { version = changed.ConcurrencyStamp }) })).StatusCode == HttpStatusCode.Forbidden, "Staff cannot delete employees");
            Check((await Send(HttpMethod.Delete, $"/api/admin/employees/{id}", new { version = "stale" })).StatusCode == HttpStatusCode.Conflict, "Stale employee deletion rejected");
            Check((await admin.SendAsync(new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/employees/{id}") { Content = JsonContent.Create(new { version = changed.ConcurrencyStamp }) })).StatusCode == HttpStatusCode.BadRequest, "Employee deletion requires CSRF");
            Check((await Send(HttpMethod.Delete, $"/api/admin/employees/{id}", new { version = changed.ConcurrencyStamp })).StatusCode == HttpStatusCode.NoContent, "Admin deletes employee");
            Check(!await db.Users.AsNoTracking().AnyAsync(x => x.Id == id), "Deleted employee identity removed");
            Check(!await db.Users.AsNoTracking().AnyAsync(x => x.NormalizedUserName == name.ToUpperInvariant()), "Username available after deletion");
            Check(!await db.Users.AsNoTracking().AnyAsync(x => x.NormalizedEmail == (name + "@example.invalid").ToUpperInvariant()), "Email available after deletion");
            using (var deletedLogin = new HttpRequestMessage(HttpMethod.Post, "/auth/login") { Content = JsonContent.Create(new { username = name, password }) })
            {
                var deletedAccountProbeCsrf = await anonymous.GetFromJsonAsync<JsonElement>("/auth/csrf");
                deletedLogin.Headers.Add("X-CSRF-TOKEN", deletedAccountProbeCsrf.GetProperty("requestToken").GetString());
                Check((await anonymous.SendAsync(deletedLogin)).StatusCode == HttpStatusCode.Unauthorized, "Deleted employee cannot sign in");
            }
            Check(await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "EmployeeAccount" && x.EntityId == id && x.ActionCode == "EmployeeDeleted"), "Employee deletion audited");
            Console.WriteLine("PASS employee authorization, CSRF, role, permission, concurrency, session stamp and audit.");
        }
        finally
        {
            await using var scope = app.Services.CreateAsyncScope(); var db = scope.ServiceProvider.GetRequiredService<SangRentalDbContext>();
            await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "EmployeeAccount" && x.EntityId == id).ExecuteDeleteAsync();
            await db.Set<AdminSecurityEvent>().Where(x => x.UserId == id).ExecuteDeleteAsync();
            var fixture = await db.Users.SingleOrDefaultAsync(x => x.NormalizedUserName == name.ToUpperInvariant());
            if (fixture is not null) { db.Users.Remove(fixture); await db.SaveChangesAsync(); }
            Console.WriteLine("PASS employee fixture cleanup.");
        }
    }
}
