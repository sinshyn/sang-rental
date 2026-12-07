using System.Diagnostics;
using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyNextBrowserAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource == "localhost,1436") connection.DataSource = "tcp:127.0.0.1,1436";
        if (connection.DataSource is not ("tcp:127.0.0.1,1436" or "127.0.0.1,1436")) throw new InvalidOperationException("Test endpoint is not local.");
        connection.InitialCatalog = LocalTestDatabaseConfiguration.DatabaseName;
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using (var db = new SangRentalDbContext(options))
            if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Pending test migrations.");
        var suffix = Guid.NewGuid().ToString("N");
        var username = "browser-admin-" + suffix;
        var password = "Sang!9a" + Guid.NewGuid().ToString("N");
        await using var api = CreateFactory(connection.ConnectionString);
        try
        {
            using (var scope = api.Services.CreateScope())
                await CreateUserAsync(scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>(), username, password, "Admin");
            step = "browser login and navigation";
            var start = new ProcessStartInfo("node") { UseShellExecute = false, RedirectStandardOutput = true, RedirectStandardError = true, WorkingDirectory = Directory.GetCurrentDirectory() };
            start.ArgumentList.Add("tests/SangRental.Identity.Integration/next-admin-browser.cjs");
            start.Environment["SANG_TEST_USER"] = username;
            start.Environment["SANG_TEST_PASSWORD"] = password;
            using var child = Process.Start(start) ?? throw new InvalidOperationException("Browser process could not start.");
            var output = child.StandardOutput.ReadToEndAsync(); var errors = child.StandardError.ReadToEndAsync();
            await child.WaitForExitAsync();
            Console.Write(await output);
            if (child.ExitCode != 0) { Console.Error.Write(await errors); throw new CheckFailedException("Browser checks failed."); }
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
