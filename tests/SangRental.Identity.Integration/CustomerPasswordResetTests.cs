using System.Text;
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;
using SangRental.Infrastructure.Notifications;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyCustomerPasswordResetAsync()
    {
        var services = new ServiceCollection();
        services.AddLogging(); services.AddSingleton(TimeProvider.System);
        services.AddDbContext<SangRentalDbContext>(o => o.UseSqlServer("Server=localhost;Database=DesignOnly;Integrated Security=true;TrustServerCertificate=true"));
        services.AddAdminIdentity(new ConfigurationBuilder().Build(), relaxedDevelopmentPasswordPolicy: true);
        services.AddCustomerIdentity();
        services.Replace(ServiceDescriptor.Singleton<IDataProtectionProvider>(new EphemeralDataProtectionProvider()));
        var store = new ResetTestStore();
        services.Replace(ServiceDescriptor.Singleton<IUserStore<CustomerUser>>(store));
        services.Replace(ServiceDescriptor.Singleton<ICustomerPasswordResetCommit>(new ResetTestCommit()));
        services.AddSingleton<IConfiguration>(new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Notifications:OutboxEnabled"] = "true", ["CustomerIdentity:PasswordResetPage"] = "https://example.invalid/tai-khoan/dat-lai-mat-khau"
        }).Build());
        await using var provider = services.BuildServiceProvider();
        await using var scope = provider.CreateAsyncScope();
        var manager = scope.ServiceProvider.GetRequiredService<UserManager<CustomerUser>>();
        manager.Options.User.RequireUniqueEmail = false;
        var reset = scope.ServiceProvider.GetRequiredService<CustomerPasswordResetService>();
        if (!reset.IsAvailable) throw new InvalidOperationException("Valid reset configuration rejected.");
        foreach (var values in new[]
        {
            new Dictionary<string, string?> { ["Notifications:OutboxEnabled"] = "false", ["CustomerIdentity:PasswordResetPage"] = "https://example.invalid/tai-khoan/dat-lai-mat-khau" },
            new Dictionary<string, string?> { ["Notifications:OutboxEnabled"] = "true", ["CustomerIdentity:PasswordResetPage"] = "http://example.invalid/tai-khoan/dat-lai-mat-khau" },
            new Dictionary<string, string?> { ["Notifications:OutboxEnabled"] = "true", ["CustomerIdentity:PasswordResetPage"] = "https://example.invalid/tai-khoan/dat-lai-mat-khau?redirect=other" }
        })
        {
            var unavailable = new CustomerPasswordResetService(scope.ServiceProvider.GetRequiredService<CustomerIdentityDbContext>(), manager,
                scope.ServiceProvider.GetRequiredService<IDataProtectionProvider>(), new ConfigurationBuilder().AddInMemoryCollection(values).Build(), TimeProvider.System, new ResetTestCommit());
            if (unavailable.IsAvailable) throw new InvalidOperationException("Unsafe or disabled reset configuration accepted.");
        }
        var user = await manager.FindByIdAsync(store.Id.ToString()) ?? throw new InvalidOperationException("Missing test user.");
        var originalStamp = user.SecurityStamp;
        var token = await manager.GeneratePasswordResetTokenAsync(user);
        var encoded = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token));
        if (await reset.ResetAsync(user.Id, "not-a-token", "NewPass1!")) throw new InvalidOperationException("Invalid token accepted.");
        if (await reset.ResetAsync(user.Id, encoded, "short")) throw new InvalidOperationException("Weak password accepted.");
        var expired = new DataProtectorTokenProvider<CustomerUser>(scope.ServiceProvider.GetRequiredService<IDataProtectionProvider>(),
            Options.Create(new DataProtectionTokenProviderOptions { Name = "SangRental.Customer.PasswordReset.v1", TokenLifespan = TimeSpan.FromTicks(-1) }),
            NullLogger<DataProtectorTokenProvider<CustomerUser>>.Instance);
        if (await expired.ValidateAsync("ResetPassword", token, manager, user)) throw new InvalidOperationException("Expired token accepted.");
        if (!await reset.ResetAsync(user.Id, encoded, "NewPass1!")) throw new InvalidOperationException("Valid reset rejected.");
        if (await reset.ResetAsync(user.Id, encoded, "OtherPass2!")) throw new InvalidOperationException("Token reuse accepted.");
        var changed = await manager.FindByIdAsync(user.Id.ToString()) ?? throw new InvalidOperationException();
        if (changed.SecurityStamp == originalStamp || !await manager.CheckPasswordAsync(changed, "NewPass1!")) throw new InvalidOperationException("Password or security stamp was not updated.");
        var concurrentToken = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(await manager.GeneratePasswordResetTokenAsync(changed)));
        await using var otherScope = provider.CreateAsyncScope();
        otherScope.ServiceProvider.GetRequiredService<UserManager<CustomerUser>>().Options.User.RequireUniqueEmail = false;
        var otherReset = otherScope.ServiceProvider.GetRequiredService<CustomerPasswordResetService>();
        var results = await Task.WhenAll(Task.Run(() => reset.ResetAsync(user.Id, concurrentToken, "FirstPass1!")), Task.Run(() => otherReset.ResetAsync(user.Id, concurrentToken, "SecondPass2!")));
        if (results.Count(x => x) != 1) throw new InvalidOperationException("Concurrent reset did not have exactly one winner.");
        store.Disable();
        await using var factory = CreateFactory("Server=localhost;Database=DesignOnly;Integrated Security=true;TrustServerCertificate=true")
            .WithWebHostBuilder(builder =>
            {
                builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?>
                {
                    ["CustomerIdentity:Enabled"] = "true", ["Notifications:OutboxEnabled"] = "true",
                    ["CustomerIdentity:PasswordResetPage"] = "https://example.invalid/tai-khoan/dat-lai-mat-khau"
                }));
                builder.ConfigureServices(s =>
                {
                    s.Replace(ServiceDescriptor.Singleton<IUserStore<CustomerUser>>(store));
                    s.Replace(ServiceDescriptor.Singleton<ICustomerPasswordResetCommit>(new ResetTestCommit()));
                    foreach (var descriptor in s.Where(x => x.ServiceType == typeof(IHostedService)
                        && (x.ImplementationType == typeof(NotificationOutboxWorker) || x.ImplementationType == typeof(BookingPickupReminderWorker))).ToArray()) s.Remove(descriptor);
                });
            });
        using var client = Client(factory);
        store.Enable();
        using (var authScope = factory.Services.CreateScope())
        {
            var managerForLogin = authScope.ServiceProvider.GetRequiredService<UserManager<CustomerUser>>();
            var customer = await managerForLogin.FindByIdAsync(store.Id.ToString()) ?? throw new InvalidOperationException();
            var context = new DefaultHttpContext { RequestServices = authScope.ServiceProvider };
            context.Request.Scheme = "https";
            if (!await authScope.ServiceProvider.GetRequiredService<CustomerSignInService>().SignInUserAsync(context, customer)) throw new InvalidOperationException("Test sign-in failed.");
            var customerCookie = context.Response.Headers.SetCookie.ToString().Split(';')[0];
            client.DefaultRequestHeaders.Add("Cookie", customerCookie);
            var anonymousToken = (await client.GetFromJsonAsync<System.Text.Json.JsonElement>("/auth/csrf")).GetProperty("requestToken").GetString();
            using var wrong = new HttpRequestMessage(HttpMethod.Post, "/api/customer/auth/logout");
            wrong.Headers.Add("X-CSRF-TOKEN", anonymousToken);
            if ((await client.SendAsync(wrong)).StatusCode != HttpStatusCode.BadRequest) throw new InvalidOperationException("Anonymous CSRF token accepted for customer logout.");
            var logoutToken = (await client.GetFromJsonAsync<System.Text.Json.JsonElement>("/api/customer/auth/csrf")).GetProperty("requestToken").GetString();
            using var logout = new HttpRequestMessage(HttpMethod.Post, "/api/customer/auth/logout");
            logout.Headers.Add("X-CSRF-TOKEN", logoutToken);
            using var logoutResponse = await client.SendAsync(logout);
            if (logoutResponse.StatusCode != HttpStatusCode.NoContent) throw new InvalidOperationException($"Customer logout failed with customer CSRF token: {(int)logoutResponse.StatusCode}.");
            if ((await client.GetAsync("/api/customer/auth/session")).StatusCode != HttpStatusCode.Unauthorized) throw new InvalidOperationException("Customer cookie still valid after logout.");
            client.DefaultRequestHeaders.Remove("Cookie");
        }
        store.Disable();
        using var missingCsrf = await client.PostAsJsonAsync("/api/customer/auth/forgot-password", new { identifier = "unknown" });
        if (missingCsrf.StatusCode != HttpStatusCode.BadRequest) throw new InvalidOperationException("Reset request accepted without CSRF.");
        using var unknown = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/forgot-password", new { identifier = "unknown" });
        using var inactive = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/forgot-password", new { identifier = "resettest" });
        using var unknownEmail = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/forgot-password", new { identifier = "missing@example.invalid" });
        if (unknown.StatusCode != HttpStatusCode.Accepted || inactive.StatusCode != HttpStatusCode.Accepted
            || unknownEmail.StatusCode != HttpStatusCode.Accepted || await unknown.Content.ReadAsStringAsync() != await inactive.Content.ReadAsStringAsync())
            throw new InvalidOperationException("Reset request discloses account status.");
        using var badToken = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/reset-password", new { userId = user.Id, token = "invalid", password = "NewPass1!" });
        if (badToken.StatusCode != HttpStatusCode.BadRequest || badToken.Headers.CacheControl?.NoStore != true)
            throw new InvalidOperationException("Invalid reset token or no-store policy failed.");
        var limited = false;
        for (var i = 0; i < 12; i++)
        {
            using var attempt = await SendAsync(client, HttpMethod.Post, "/api/customer/auth/forgot-password", new { identifier = "unknown" });
            if (attempt.StatusCode == HttpStatusCode.TooManyRequests) { limited = true; break; }
        }
        if (!limited) throw new InvalidOperationException("Password reset rate limit not enforced.");
        Console.WriteLine("PASS reset token expiry, tampering, password policy, single use, session stamp, concurrency, CSRF, rate limit and generic responses; no database accessed.");
    }

    private sealed class ResetTestCommit : ICustomerPasswordResetCommit
    {
        public Task<bool> ExecuteAsync(Guid userId, Func<Task<bool>> changePassword) => changePassword();
    }

    private sealed class ResetTestStore : IUserPasswordStore<CustomerUser>, IUserSecurityStampStore<CustomerUser>, IUserEmailStore<CustomerUser>, IUserLockoutStore<CustomerUser>
    {
        private readonly object gate = new();
        private CustomerUser user = new() { UserName = "resettest", NormalizedUserName = "RESETTEST", Email = "reset@example.invalid", NormalizedEmail = "RESET@EXAMPLE.INVALID", SecurityStamp = Guid.NewGuid().ToString(), ConcurrencyStamp = Guid.NewGuid().ToString(), PasswordHash = "initial" };
        public Guid Id => user.Id;
        public void Disable() { lock (gate) user.IsActive = false; }
        public void Enable() { lock (gate) user.IsActive = true; }
        private static CustomerUser Copy(CustomerUser value) => new() { Id = value.Id, UserName = value.UserName, NormalizedUserName = value.NormalizedUserName, Email = value.Email, NormalizedEmail = value.NormalizedEmail, SecurityStamp = value.SecurityStamp, ConcurrencyStamp = value.ConcurrencyStamp, PasswordHash = value.PasswordHash, IsActive = value.IsActive };
        public Task<CustomerUser?> FindByIdAsync(string id, CancellationToken ct) { lock (gate) return Task.FromResult(id == user.Id.ToString() ? Copy(user) : null); }
        public Task<CustomerUser?> FindByNameAsync(string name, CancellationToken ct) { lock (gate) return Task.FromResult(name == user.NormalizedUserName ? Copy(user) : null); }
        public Task<IdentityResult> UpdateAsync(CustomerUser value, CancellationToken ct) { lock (gate) { if (value.ConcurrencyStamp != user.ConcurrencyStamp) return Task.FromResult(IdentityResult.Failed(new IdentityError { Code = "ConcurrencyFailure" })); value.ConcurrencyStamp = Guid.NewGuid().ToString(); user = Copy(value); return Task.FromResult(IdentityResult.Success); } }
        public Task<string> GetUserIdAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.Id.ToString());
        public Task<string?> GetUserNameAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.UserName);
        public Task SetUserNameAsync(CustomerUser value, string? name, CancellationToken ct) { value.UserName = name; return Task.CompletedTask; }
        public Task<string?> GetNormalizedUserNameAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.NormalizedUserName);
        public Task SetNormalizedUserNameAsync(CustomerUser value, string? name, CancellationToken ct) { value.NormalizedUserName = name; return Task.CompletedTask; }
        public Task<string?> GetPasswordHashAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.PasswordHash);
        public Task SetPasswordHashAsync(CustomerUser value, string? hash, CancellationToken ct) { value.PasswordHash = hash; return Task.CompletedTask; }
        public Task<bool> HasPasswordAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.PasswordHash is not null);
        public Task<string?> GetSecurityStampAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.SecurityStamp);
        public Task SetSecurityStampAsync(CustomerUser value, string stamp, CancellationToken ct) { value.SecurityStamp = stamp; return Task.CompletedTask; }
        public Task SetEmailAsync(CustomerUser value, string? email, CancellationToken ct) { value.Email = email; return Task.CompletedTask; }
        public Task<string?> GetEmailAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.Email);
        public Task<bool> GetEmailConfirmedAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.EmailConfirmed);
        public Task SetEmailConfirmedAsync(CustomerUser value, bool confirmed, CancellationToken ct) { value.EmailConfirmed = confirmed; return Task.CompletedTask; }
        public Task<CustomerUser?> FindByEmailAsync(string normalizedEmail, CancellationToken ct) => Task.FromResult<CustomerUser?>(null);
        public Task<string?> GetNormalizedEmailAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.NormalizedEmail);
        public Task SetNormalizedEmailAsync(CustomerUser value, string? email, CancellationToken ct) { value.NormalizedEmail = email; return Task.CompletedTask; }
        public Task<DateTimeOffset?> GetLockoutEndDateAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.LockoutEnd);
        public Task SetLockoutEndDateAsync(CustomerUser value, DateTimeOffset? end, CancellationToken ct) { value.LockoutEnd = end; return Task.CompletedTask; }
        public Task<int> IncrementAccessFailedCountAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(++value.AccessFailedCount);
        public Task ResetAccessFailedCountAsync(CustomerUser value, CancellationToken ct) { value.AccessFailedCount = 0; return Task.CompletedTask; }
        public Task<int> GetAccessFailedCountAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.AccessFailedCount);
        public Task<bool> GetLockoutEnabledAsync(CustomerUser value, CancellationToken ct) => Task.FromResult(value.LockoutEnabled);
        public Task SetLockoutEnabledAsync(CustomerUser value, bool enabled, CancellationToken ct) { value.LockoutEnabled = enabled; return Task.CompletedTask; }
        public Task<IdentityResult> CreateAsync(CustomerUser value, CancellationToken ct) => throw new NotSupportedException();
        public Task<IdentityResult> DeleteAsync(CustomerUser value, CancellationToken ct) => throw new NotSupportedException();
        public void Dispose() { }
    }
}
