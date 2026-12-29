using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyCustomerProfileAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        await using var app = CreateFactory(connection.ConnectionString).WithWebHostBuilder(builder => {
            builder.UseSetting("CustomerIdentity:Enabled", "true");
            builder.ConfigureServices(services => { services.RemoveAll<DbContextOptions<CustomerIdentityDbContext>>(); services.AddDbContext<CustomerIdentityDbContext>(options => options.UseSqlServer(connection.ConnectionString)); });
        });
        using var client = Client(app);
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CustomerIdentityDbContext>();
        var manager = scope.ServiceProvider.GetRequiredService<UserManager<CustomerUser>>();
        var username = "profiletest" + Guid.NewGuid().ToString("N");
        var user = new CustomerUser { UserName = username, Email = username + "@example.invalid" };
        try
        {
            Check((await manager.CreateAsync(user, "ValidPassword1!")).Succeeded, "Profile fixture created");
            Check((await client.GetAsync("/api/customer/auth/profile")).StatusCode == HttpStatusCode.Unauthorized, "Anonymous profile denied");
            var login = new DefaultHttpContext { RequestServices = scope.ServiceProvider }; login.Request.Scheme = "https";
            Check(await scope.ServiceProvider.GetRequiredService<CustomerSignInService>().SignInAsync(login, username, "ValidPassword1!"), "Fixture sign in");
            var cookie = login.Response.Headers.SetCookie.ToString().Split(';')[0];
            using var read = new HttpRequestMessage(HttpMethod.Get, "/api/customer/auth/profile"); read.Headers.Add("Cookie", cookie);
            var response = await client.SendAsync(read); Check(response.StatusCode == HttpStatusCode.OK, "Own profile readable");
            var result = await response.Content.ReadFromJsonAsync<JsonElement>(); var version = result.GetProperty("version").GetString();
            var payload = new { profile = new { fullName = "Synthetic Name", address = "Synthetic Address", phone = "0123456789", identityNumber = "synthetic-id", taxNumber = "synthetic-tax", identityIssueDate = "2020-01-01" }, version };
            using var noCsrf = new HttpRequestMessage(HttpMethod.Post, "/api/customer/auth/profile") { Content = JsonContent.Create(payload) }; noCsrf.Headers.Add("Cookie", cookie);
            Check((await client.SendAsync(noCsrf)).StatusCode == HttpStatusCode.BadRequest, "Profile update requires CSRF");
            using var csrfReq = new HttpRequestMessage(HttpMethod.Get, "/api/customer/auth/csrf"); csrfReq.Headers.Add("Cookie", cookie);
            var csrf = await client.SendAsync(csrfReq); Check(csrf.StatusCode == HttpStatusCode.OK, "CSRF acquired");
            var token = (await csrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var antiforgery = csrf.Headers.GetValues("Set-Cookie").First(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
            async Task<HttpStatusCode> Update() { using var request = new HttpRequestMessage(HttpMethod.Post, "/api/customer/auth/profile") { Content = JsonContent.Create(payload) }; request.Headers.Add("Cookie", cookie + "; " + antiforgery); request.Headers.Add("X-CSRF-TOKEN", token); return (await client.SendAsync(request)).StatusCode; }
            var changes = await Task.WhenAll(Update(), Update());
            Check(changes.Count(x => x == HttpStatusCode.NoContent) == 1 && changes.Count(x => x == HttpStatusCode.Conflict) == 1, "Concurrent stale profile update rejected");
            using var refresh = new HttpRequestMessage(HttpMethod.Get, "/api/customer/auth/profile"); refresh.Headers.Add("Cookie", cookie);
            var refreshed = await (await client.SendAsync(refresh)).Content.ReadFromJsonAsync<JsonElement>();
            Check(refreshed.GetProperty("profile").GetProperty("fullName").GetString() == "Synthetic Name", "Profile round trip");
            var stored = await db.Users.AsNoTracking().SingleAsync(x => x.Id == user.Id);
            Check(stored.ProtectedProfile is { Length: > 0 } && !Encoding.UTF8.GetString(stored.ProtectedProfile).Contains("Synthetic Name"), "Profile encrypted at rest");
            var audits = await scope.ServiceProvider.GetRequiredService<SangRentalDbContext>().Set<CatalogFleetAuditEvent>().AsNoTracking().Where(x => x.EntityType == "CustomerAccount" && x.EntityId == user.Id).Select(x => x.ActionCode).ToListAsync();
            Check(audits.Contains("ProfileViewed") && audits.Count(x => x == "ProfileUpdated") == 1, "Profile access and update audited");
            async Task<HttpStatusCode> ChangePassword(string oldPassword, bool includeCsrf)
            {
                using var request = new HttpRequestMessage(HttpMethod.Post, "/api/customer/auth/change-password") { Content = JsonContent.Create(new { currentPassword = oldPassword, newPassword = "NewValidPassword2!" }) };
                request.Headers.Add("Cookie", includeCsrf ? cookie + "; " + antiforgery : cookie);
                if (includeCsrf) request.Headers.Add("X-CSRF-TOKEN", token);
                return (await client.SendAsync(request)).StatusCode;
            }
            Check(await ChangePassword("ValidPassword1!", false) == HttpStatusCode.BadRequest, "Password change requires CSRF");
            Check(await ChangePassword("WrongPassword1!", true) == HttpStatusCode.BadRequest, "Password change requires current password");
            Check(await ChangePassword("ValidPassword1!", true) == HttpStatusCode.NoContent, "Password changed");
            using var revoked = new HttpRequestMessage(HttpMethod.Get, "/api/customer/auth/profile"); revoked.Headers.Add("Cookie", cookie);
            Check((await client.SendAsync(revoked)).StatusCode == HttpStatusCode.Unauthorized, "Old session revoked after password change");
            using var passwordScope = app.Services.CreateScope();
            var passwordManager = passwordScope.ServiceProvider.GetRequiredService<UserManager<CustomerUser>>();
            var updatedUser = await passwordManager.FindByIdAsync(user.Id.ToString());
            Check(updatedUser is not null && await passwordManager.CheckPasswordAsync(updatedUser, "NewValidPassword2!"), "New password verified");
            Console.WriteLine("PASS profile authentication, CSRF, concurrency, encrypted round trip and audit.");
            Console.WriteLine("PASS password change, CSRF, current password and session revocation.");
        }
        finally
        {
            await scope.ServiceProvider.GetRequiredService<SangRentalDbContext>().Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "CustomerAccount" && x.EntityId == user.Id).ExecuteDeleteAsync();
            await db.Users.Where(x => x.Id == user.Id && x.NormalizedUserName == username.ToUpperInvariant()).ExecuteDeleteAsync();
            if (await db.Users.AsNoTracking().AnyAsync(x => x.Id == user.Id) || await scope.ServiceProvider.GetRequiredService<SangRentalDbContext>().Set<CatalogFleetAuditEvent>().AsNoTracking().AnyAsync(x => x.EntityType == "CustomerAccount" && x.EntityId == user.Id))
                throw new InvalidOperationException("Profile fixture cleanup failed.");
            Console.WriteLine("PASS profile fixture and associated audit cleanup.");
        }
    }
}
