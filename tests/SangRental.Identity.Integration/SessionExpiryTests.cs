using System.Net;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private sealed class SessionClock : TimeProvider
    {
        public DateTimeOffset Now = DateTimeOffset.UtcNow;
        public override DateTimeOffset GetUtcNow() => Now;
    }

    private static async Task VerifySessionExpiryAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource == "localhost,1436") connection.DataSource = "tcp:127.0.0.1,1436";
        if (connection.DataSource is not ("tcp:127.0.0.1,1436" or "127.0.0.1,1436")) throw new InvalidOperationException("Test endpoint is not local.");
        connection.InitialCatalog = LocalTestDatabaseConfiguration.DatabaseName;
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using (var db = new SangRentalDbContext(options))
            if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Pending test migrations.");
        var clock = new SessionClock();
        var username = "expiry-test-" + Guid.NewGuid().ToString("N");
        var password = "Sang!9a" + Guid.NewGuid().ToString("N");
        await using var root = CreateFactory(connection.ConnectionString);
        await using var api = root.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.PostConfigure<CookieAuthenticationOptions>(IdentityConstants.ApplicationScheme, cookie => cookie.TimeProvider = clock)));
        try
        {
            using (var scope = api.Services.CreateScope())
                await CreateUserAsync(scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>(), username, password, "Admin");
            using var client = api.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
            step = "session expiry";
            Status(await LoginAsync(client, username, password), HttpStatusCode.NoContent, "Session login");
            Status(await client.GetAsync("/auth/session"), HttpStatusCode.OK, "Session initially valid");
            clock.Now = clock.Now.AddMinutes(31);
            Status(await client.GetAsync("/auth/session"), HttpStatusCode.Unauthorized, "Expired session rejected");
            Console.WriteLine($"PASS: {checks} session expiry checks.");
        }
        finally
        {
            using var scope = api.Services.CreateScope();
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            var user = await users.FindByNameAsync(username);
            if (user is not null) { user.IsActive = false; await users.UpdateAsync(user); await users.UpdateSecurityStampAsync(user); }
        }
    }
}
