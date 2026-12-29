using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;
using SangRental.Domain.CatalogFleet;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyAdminCustomersAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        await using var app = CreateFactory(connection.ConnectionString).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<CustomerIdentityDbContext>>();
            services.AddDbContext<CustomerIdentityDbContext>(options => options.UseSqlServer(connection.ConnectionString));
        }));
        using var anonymous = Client(app);
        Check((await anonymous.GetAsync("/api/admin/customers")).StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous customer list denied");
        await using var staffApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "CustomerStaff"; o.DefaultChallengeScheme = "CustomerStaff"; }).AddScheme<AuthenticationSchemeOptions, BookingStaffTestHandler>("CustomerStaff", _ => { })));
        using var staff = Client(staffApp);
        Check((await staff.GetAsync("/api/admin/customers")).StatusCode == HttpStatusCode.Forbidden, "Staff customer list denied");
        await using var grantedApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "CustomerPageStaff"; o.DefaultChallengeScheme = "CustomerPageStaff"; }).AddScheme<AuthenticationSchemeOptions, CustomerPageStaffHandler>("CustomerPageStaff", _ => { })));
        using var granted = Client(grantedApp);
        Check((await granted.GetAsync("/api/admin/customers")).StatusCode == HttpStatusCode.OK, "Granted staff may view customers");
        await using var adminApp = app.WithWebHostBuilder(builder => builder.ConfigureServices(services => services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "CustomerAdmin"; o.DefaultChallengeScheme = "CustomerAdmin"; }).AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("CustomerAdmin", _ => { })));
        using var admin = Client(adminApp);
        var first = await admin.GetFromJsonAsync<JsonElement>("/api/admin/customers?page=1");
        Check(first.GetProperty("page").GetInt32() == 1 && first.GetProperty("pageSize").GetInt32() == 25, "Customer pagination metadata");
        foreach (var item in first.GetProperty("items").EnumerateArray())
            Check(item.EnumerateObject().Select(x => x.Name).Order().SequenceEqual(new[] { "createdAtUtc", "email", "emailConfirmed", "id", "isActive", "userName", "version", "fullName", "profileAvailable", "identityNumber", "identityRestricted", "phone" }.Order()), "Customer projection excludes secrets");
        Check((await admin.GetAsync("/api/admin/customers?page=0")).StatusCode == HttpStatusCode.BadRequest, "Invalid page denied");
        using var setupScope = app.Services.CreateScope();
        var customerDb = setupScope.ServiceProvider.GetRequiredService<CustomerIdentityDbContext>();
        var manager = setupScope.ServiceProvider.GetRequiredService<UserManager<CustomerUser>>();
        var username = "activitytest" + Guid.NewGuid().ToString("N");
        var user = new CustomerUser { UserName = username, Email = username + "@example.invalid", CreatedAtUtc = DateTime.UtcNow };
        try
        {
            Check((await manager.CreateAsync(user, "ValidPassword1!")).Succeeded, "Fixture customer created");
            user.ProtectedProfile = setupScope.ServiceProvider.GetRequiredService<IDataProtectionProvider>().CreateProtector("SangRental.CustomerProfile.v1").Protect(JsonSerializer.SerializeToUtf8Bytes(new { FullName = "Test Customer", IdentityNumber = "private-test", Phone = "0900000000", Address = "private-address" }));
            Check((await manager.UpdateAsync(user)).Succeeded, "Fixture profile saved");
            var profilePages = (int)Math.Ceiling((first.GetProperty("total").GetInt32() + 1) / 25.0);
            JsonElement? profileItem = null;
            for (var page = 1; page <= profilePages; page++)
            {
                var pageResult = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/customers?page={page}");
                foreach (var item in pageResult.GetProperty("items").EnumerateArray())
                    if (item.GetProperty("id").GetGuid() == user.Id) profileItem = item;
            }
            Check(profileItem.HasValue && profileItem.Value.GetProperty("fullName").GetString() == "Test Customer" && profileItem.Value.GetProperty("profileAvailable").GetBoolean(), "Admin list displays protected profile name");
            Check(profileItem!.Value.GetProperty("identityNumber").GetString() == "private-test" && profileItem.Value.GetProperty("phone").GetString() == "0900000000", "Admin list displays identity and phone");
            Check(!profileItem.Value.ToString().Contains("private-address", StringComparison.Ordinal), "Admin list excludes other protected profile fields");
            JsonElement? staffItem = null;
            for (var page = 1; page <= profilePages; page++)
            {
                var pageResult = await granted.GetFromJsonAsync<JsonElement>($"/api/admin/customers?page={page}");
                foreach (var item in pageResult.GetProperty("items").EnumerateArray())
                    if (item.GetProperty("id").GetGuid() == user.Id) staffItem = item;
            }
            Check(staffItem.HasValue && staffItem.Value.GetProperty("identityNumber").ValueKind == JsonValueKind.Null && staffItem.Value.GetProperty("identityRestricted").GetBoolean(), "Non-admin cannot access identity number");
            Check((await anonymous.GetAsync($"/api/admin/customers/{user.Id}")).StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous customer detail denied");
            Check((await staff.GetAsync($"/api/admin/customers/{user.Id}")).StatusCode == HttpStatusCode.Forbidden, "Staff without permission cannot view customer detail");
            var adminDetail = await admin.GetFromJsonAsync<JsonElement>($"/api/admin/customers/{user.Id}");
            Check(adminDetail.GetProperty("fullName").GetString() == "Test Customer" && adminDetail.GetProperty("identityNumber").GetString() == "private-test" && adminDetail.GetProperty("address").GetString() == "private-address", "Admin detail returns customer profile");
            var staffDetail = await granted.GetFromJsonAsync<JsonElement>($"/api/admin/customers/{user.Id}");
            Check(staffDetail.GetProperty("identityNumber").ValueKind == JsonValueKind.Null && staffDetail.GetProperty("identityRestricted").GetBoolean(), "Non-admin detail excludes identity number");
            Check(await setupScope.ServiceProvider.GetRequiredService<SangRentalDbContext>().Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "CustomerAccount" && x.EntityId == user.Id && x.ActionCode == "AdminProfileViewed"), "Customer detail access audited");

            Check(await setupScope.ServiceProvider.GetRequiredService<SangRentalDbContext>().Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "CustomerAccount" && x.EntityId == user.Id && x.ActionCode == "AdminProfileNameViewed"), "Admin profile name access audited");
            var login = new DefaultHttpContext { RequestServices = setupScope.ServiceProvider }; login.Request.Scheme = "https";
            Check(await setupScope.ServiceProvider.GetRequiredService<CustomerSignInService>().SignInAsync(login, username, "ValidPassword1!"), "Active customer can sign in");
            var customerCookie = login.Response.Headers.SetCookie.ToString().Split(';')[0];
            var payload = new { isActive = false, version = user.ConcurrencyStamp };
            Check((await staff.PutAsJsonAsync($"/api/admin/customers/{user.Id}/activity", payload)).StatusCode == HttpStatusCode.Forbidden, "Staff cannot change activity");
            Check((await admin.PutAsJsonAsync($"/api/admin/customers/{user.Id}/activity", payload)).StatusCode == HttpStatusCode.BadRequest, "Activity change requires CSRF");
            var csrf = await granted.GetAsync("/auth/csrf");
            var token = (await csrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var cookie = csrf.Headers.GetValues("Set-Cookie").First(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
            async Task<HttpResponseMessage> Update(object body)
            {
                using var request = new HttpRequestMessage(HttpMethod.Put, $"/api/admin/customers/{user.Id}/activity") { Content = JsonContent.Create(body) };
                request.Headers.Add("Cookie", cookie); request.Headers.Add("X-CSRF-TOKEN", token);
                return await granted.SendAsync(request);
            }
            Check((await Update(payload)).StatusCode == HttpStatusCode.NoContent, "Admin can deactivate");
            Check((await Update(payload)).StatusCode == HttpStatusCode.Conflict, "Stale activity change rejected");
            using var checkScope = app.Services.CreateScope();
            var inactiveLogin = new DefaultHttpContext { RequestServices = checkScope.ServiceProvider }; inactiveLogin.Request.Scheme = "https";
            Check(!await checkScope.ServiceProvider.GetRequiredService<CustomerSignInService>().SignInAsync(inactiveLogin, username, "ValidPassword1!"), "Inactive customer cannot sign in");
            var session = new DefaultHttpContext { RequestServices = checkScope.ServiceProvider }; session.Request.Scheme = "https"; session.Request.Headers.Cookie = customerCookie;
            Check(!(await session.AuthenticateAsync(CustomerIdentityServices.Scheme)).Succeeded, "Inactive customer session revoked");
            var fresh = await checkScope.ServiceProvider.GetRequiredService<CustomerIdentityDbContext>().Users.AsNoTracking().SingleAsync(x => x.Id == user.Id);
            Check(!fresh.IsActive && fresh.CreatedAtUtc != null, "Activity and registration date stored");
            Check((await Update(new { isActive = true, version = fresh.ConcurrencyStamp })).StatusCode == HttpStatusCode.NoContent, "Admin can reactivate");
            using var reactivatedScope = app.Services.CreateScope();
            var reactivated = new DefaultHttpContext { RequestServices = reactivatedScope.ServiceProvider }; reactivated.Request.Scheme = "https";
            Check(await reactivatedScope.ServiceProvider.GetRequiredService<CustomerSignInService>().SignInAsync(reactivated, username, "ValidPassword1!"), "Reactivated customer can sign in");
            var auditCount = await checkScope.ServiceProvider.GetRequiredService<SangRentalDbContext>().Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "CustomerAccount" && x.EntityId == user.Id && (x.ActionCode == "Activated" || x.ActionCode == "Deactivated"));
            Check(auditCount == 2, "Activity changes audited");
            Console.WriteLine("PASS activity authorization, CSRF, concurrency, session revocation and audit.");
        }
        finally
        {
            await setupScope.ServiceProvider.GetRequiredService<SangRentalDbContext>().Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "CustomerAccount" && x.EntityId == user.Id).ExecuteDeleteAsync();
            await customerDb.Users.Where(x => x.Id == user.Id && x.NormalizedUserName == username.ToUpperInvariant()).ExecuteDeleteAsync();
            Console.WriteLine("PASS activity fixture cleanup.");
        }
        Console.WriteLine("PASS admin customer list, privacy, pagination and authorization.");
    }
}
