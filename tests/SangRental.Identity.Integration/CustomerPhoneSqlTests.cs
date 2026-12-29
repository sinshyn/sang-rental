using System.Text.Json;
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Hosting;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyCustomerPhoneSqlAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        await using var app = CreateFactory(connection.ConnectionString).WithWebHostBuilder(builder => { builder.UseSetting("CustomerIdentity:Enabled", "true"); builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<CustomerIdentityDbContext>>();
            services.AddDbContext<CustomerIdentityDbContext>(options => options.UseSqlServer(connection.ConnectionString));
            services.RemoveAll<IHostedService>();
        }); });
        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<CustomerIdentityDbContext>();
        if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database.");
        var users = scope.ServiceProvider.GetRequiredService<UserManager<CustomerUser>>();
        var name = "phonetest" + Guid.NewGuid().ToString("N");
        var first = new CustomerUser { UserName = name + "a", Email = name + "a@example.invalid" };
        var second = new CustomerUser { UserName = name + "b", Email = name + "b@example.invalid" };
        var phone = "0" + System.Security.Cryptography.RandomNumberGenerator.GetInt32(100000000, 999999999).ToString();
        CustomerPhone.TryNormalize(phone, out var normalized);
        try
        {
            Check((await users.CreateAsync(first, "ValidPassword1!")).Succeeded && (await users.CreateAsync(second, "ValidPassword1!")).Succeeded, "Phone fixtures created");
            var protection = scope.ServiceProvider.GetRequiredService<IDataProtectionProvider>();
            first.ProtectedProfile = protection.CreateProtector("SangRental.CustomerProfile.v1").Protect(JsonSerializer.SerializeToUtf8Bytes(new { Phone = phone }));
            Check((await users.UpdateAsync(first)).Succeeded, "Legacy encrypted phone saved");
            Check(await CustomerPhoneLookup.ExistsAsync(db, protection, normalized, second.Id, CancellationToken.None), "Legacy encrypted phone detected");
            Check(!await CustomerPhoneLookup.ExistsAsync(db, protection, normalized, first.Id, CancellationToken.None), "Own legacy phone excluded");
            var registration = scope.ServiceProvider.GetRequiredService<CustomerRegistrationService>();
            var duplicate = await registration.RegisterAsync(name + "c", name + "c@example.invalid", "ValidPassword1!", phone, CancellationToken.None);
            Check(!duplicate.Succeeded && duplicate.Errors.Any(x => x.Code == "DuplicatePhone"), "Registration rejects phone from encrypted legacy profile");
            using var client = Client(app);
            var csrf = await client.GetAsync("/auth/csrf");
            var token = (await csrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var cookie = csrf.Headers.GetValues("Set-Cookie").First(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
            using var register = new HttpRequestMessage(HttpMethod.Post, "/api/customer/auth/register") { Content = JsonContent.Create(new { username = name + "c", email = name + "c@example.invalid", password = "ValidPassword1!", phone }) };
            register.Headers.Add("Cookie", cookie); register.Headers.Add("X-CSRF-TOKEN", token);
            var response = await client.SendAsync(register);
            Check(response.StatusCode == HttpStatusCode.Conflict && (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString() == "phone_duplicate", "Registration API reports duplicate phone");
            Check(!await db.Users.AsNoTracking().AnyAsync(x => x.NormalizedUserName == (name + "c").ToUpperInvariant()), "Duplicate registration creates no account");
            using var loginScope = app.Services.CreateScope();
            var login = new DefaultHttpContext { RequestServices = loginScope.ServiceProvider }; login.Request.Scheme = "https";
            Check(await loginScope.ServiceProvider.GetRequiredService<CustomerSignInService>().SignInAsync(login, second.UserName!, "ValidPassword1!"), "Second fixture signed in");
            var customerCookie = login.Response.Headers.SetCookie.ToString().Split(';')[0];
            using var customerCsrfRequest = new HttpRequestMessage(HttpMethod.Get, "/api/customer/auth/csrf"); customerCsrfRequest.Headers.Add("Cookie", customerCookie);
            var customerCsrf = await client.SendAsync(customerCsrfRequest);
            var customerToken = (await customerCsrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var customerAnti = customerCsrf.Headers.TryGetValues("Set-Cookie", out var customerCookies) ? customerCookies.First(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0] : cookie;
            var current = await db.Users.AsNoTracking().SingleAsync(x => x.Id == second.Id);
            using var save = new HttpRequestMessage(HttpMethod.Post, "/api/customer/auth/profile") { Content = JsonContent.Create(new { profile = new { phone }, version = current.ConcurrencyStamp }) };
            save.Headers.Add("Cookie", customerCookie + "; " + customerAnti); save.Headers.Add("X-CSRF-TOKEN", customerToken);
            var saveResponse = await client.SendAsync(save);
            Check(saveResponse.StatusCode == HttpStatusCode.Conflict && (await saveResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString() == "phone_duplicate", "Profile API rejects another customer's phone");
            first.ProtectedProfile = null;
            Check((await users.UpdateAsync(first)).Succeeded, "Legacy fixture cleared");
            async Task<bool> SetPhone(Guid id)
            {
                using var inner = app.Services.CreateScope();
                var context = inner.ServiceProvider.GetRequiredService<CustomerIdentityDbContext>();
                try { return await context.Users.Where(x => x.Id == id).ExecuteUpdateAsync(s => s.SetProperty(x => x.NormalizedPhone, normalized)) == 1; }
                catch (SqlException ex) when (ex.Number is 2601 or 2627) { return false; }
            }
            var attempts = await Task.WhenAll(SetPhone(first.Id), SetPhone(second.Id));
            Check(attempts.Count(x => x) == 1, "Concurrent duplicate phone rejected by database");
            Console.WriteLine("PASS legacy encrypted phone lookup and concurrent uniqueness.");
        }
        finally
        {
            await db.Users.Where(x => x.Id == first.Id || x.Id == second.Id).ExecuteDeleteAsync();
            Check(!await db.Users.AsNoTracking().AnyAsync(x => x.Id == first.Id || x.Id == second.Id), "Phone fixtures removed");
        }
    }
}
