using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.WebUtilities;
using SangRental.Domain.Notifications;
using SangRental.Infrastructure.Notifications;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;
using System.Text.Json;

internal static partial class IdentityIntegrationRunner
{
    private static async Task InspectBookingOwnershipMigrationAsync(bool apply)
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436"))
            throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using var db = new SangRentalDbContext(options);
        await db.Database.OpenConnectionAsync();
        if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database.");
        var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
        if (!pending.SequenceEqual(["20261221020635_BookingCustomerOwnership"]))
            throw new InvalidOperationException("Unexpected pending booking migrations: " + string.Join(", ", pending));
        Console.WriteLine("Verified local SQL endpoint, sangtest and exactly BookingCustomerOwnership pending.");
        if (!apply) return;
        await db.Database.MigrateAsync();
        if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Booking migration remains pending.");
        Console.WriteLine("PASS booking ownership migration applied on sangtest.");
    }
    private static async Task InspectCustomerOutboxCountsAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        await using var sql = new SqlConnection(connection.ConnectionString); await sql.OpenAsync();
        await using var command = sql.CreateCommand(); command.CommandText = "SELECT Status, COUNT(*) FROM [sangrental].[NotificationOutbox] GROUP BY Status";
        await using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync()) Console.WriteLine($"{reader.GetString(0)}: {reader.GetInt32(1)}");
    }
    private static async Task VerifyCustomerRegistrationSqlAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436"))
            throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var services = new ServiceCollection();
        services.AddLogging(); services.AddSingleton(TimeProvider.System);
        services.AddDbContext<SangRentalDbContext>(options => options.UseSqlServer(connection.ConnectionString));
        services.AddAdminIdentity(new ConfigurationBuilder().Build(), relaxedDevelopmentPasswordPolicy: true);
        services.AddCustomerIdentity();
        services.Replace(ServiceDescriptor.Singleton<IDataProtectionProvider>(new EphemeralDataProtectionProvider()));
        await using var provider = services.BuildServiceProvider();
        await using var scope = provider.CreateAsyncScope();
        var customerDb = scope.ServiceProvider.GetRequiredService<CustomerIdentityDbContext>();
        var manager = scope.ServiceProvider.GetRequiredService<UserManager<CustomerUser>>();
        var registration = scope.ServiceProvider.GetRequiredService<CustomerRegistrationService>();
        var protector = scope.ServiceProvider.GetRequiredService<IDataProtectionProvider>().CreateProtector("SangRental.NotificationOutbox.v1");
        await using var sql = new SqlConnection(connection.ConnectionString); await sql.OpenAsync();
        if (sql.Database != "sangtest") throw new InvalidOperationException("Unexpected database.");
        await using var gate = (SqlTransaction)await sql.BeginTransactionAsync();
        await using (var command = sql.CreateCommand())
        {
            command.Transaction = gate;
            command.CommandText = "DECLARE @r int; EXEC @r = sp_getapplock @Resource='SangRental:Notifications:Outbox', @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=5000; SELECT @r";
            if (Convert.ToInt32(await command.ExecuteScalarAsync()) < 0) throw new InvalidOperationException("Outbox lock unavailable.");
        }
        var initialIds = (await scope.ServiceProvider.GetRequiredService<SangRentalDbContext>().Set<NotificationOutbox>()
            .AsNoTracking().Select(x => x.Id).ToListAsync()).ToHashSet();
        var suffix = Guid.NewGuid().ToString("N"); var username = "test" + suffix; var email = username + "@example.invalid"; var phone = "0" + System.Security.Cryptography.RandomNumberGenerator.GetInt32(100000000, 999999999).ToString();
        async Task<List<Guid>> FindTestMessagesAsync()
        {
            var rows = await scope.ServiceProvider.GetRequiredService<SangRentalDbContext>().Set<NotificationOutbox>().AsNoTracking()
                .Where(x => !initialIds.Contains(x.Id)).Select(x => new { x.Id, x.EncryptedPayload }).ToListAsync();
            var ids = new List<Guid>();
            foreach (var row in rows)
            {
                try
                {
                    var message = JsonSerializer.Deserialize<BrevoEmail>(protector.Unprotect(row.EncryptedPayload));
                    if (message?.Recipient == email) ids.Add(row.Id);
                }
                catch (System.Security.Cryptography.CryptographicException) { }
            }
            return ids;
        }
        try
        {
            using var competingScope = provider.CreateScope();
            var competingRegistration = competingScope.ServiceProvider.GetRequiredService<CustomerRegistrationService>();
            var results = await Task.WhenAll(
                registration.RegisterAsync(username, email, "TestPassword!123", phone, CancellationToken.None),
                competingRegistration.RegisterAsync(username, email, "TestPassword!123", phone, CancellationToken.None));
            if (results.Count(x => x.Succeeded) != 1 || results.Count(x => !x.Succeeded) != 1)
                throw new InvalidOperationException("Concurrent duplicate registration was not rejected.");
            var user = await manager.FindByNameAsync(username) ?? throw new InvalidOperationException("Test user missing.");
            if (user.EmailConfirmed) throw new InvalidOperationException("New user is already confirmed.");
            if (!user.IsActive || user.CreatedAtUtc is null || (DateTime.UtcNow - user.CreatedAtUtc.Value).Duration() > TimeSpan.FromMinutes(2))
                throw new InvalidOperationException("New customer activity or registration time is incorrect.");
            step = "test message";
            var ids = await FindTestMessagesAsync();
            if (ids.Count != 1) throw new InvalidOperationException("Expected one encrypted test notification.");
            var outbox = await scope.ServiceProvider.GetRequiredService<SangRentalDbContext>().Set<NotificationOutbox>().AsNoTracking().SingleAsync(x => x.Id == ids[0]);
            var message = JsonSerializer.Deserialize<BrevoEmail>(protector.Unprotect(outbox.EncryptedPayload))!;
            if (!message.TextContent.Contains(username, StringComparison.Ordinal)
                || message.TextContent.Contains("TestPassword!123", StringComparison.Ordinal)
                || message.TextContent.Contains("https://", StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("Registration notice contains incorrect or sensitive content.");
            step = "login without email confirmation";
            using var loginScope = provider.CreateScope();
            var login = new DefaultHttpContext { RequestServices = loginScope.ServiceProvider }; login.Request.Scheme = "https";
            if (!await loginScope.ServiceProvider.GetRequiredService<CustomerSignInService>().SignInAsync(login, username, "TestPassword!123")) throw new InvalidOperationException("Customer login failed.");
            var cookie = login.Response.Headers.SetCookie.ToString().Split(';')[0];
            step = "customer cookie";
            using var sessionScope = provider.CreateScope();
            var session = new DefaultHttpContext { RequestServices = sessionScope.ServiceProvider }; session.Request.Scheme = "https"; session.Request.Headers.Cookie = cookie;
            var authResult = await session.AuthenticateAsync(CustomerIdentityServices.Scheme);
            if (!authResult.Succeeded)
            {
                Console.WriteLine($"Customer cookie authentication failed: {authResult.Failure?.GetType().Name ?? "no principal"}; cookie present: {cookie.StartsWith("__Host-SangRental.Customer=", StringComparison.Ordinal)}.");
                throw new InvalidOperationException("Customer session failed.");
            }
            if ((await session.AuthenticateAsync(IdentityConstants.ApplicationScheme)).Succeeded)
                throw new InvalidOperationException("Customer cookie authenticated as admin.");
            step = "customer logout";
            await sessionScope.ServiceProvider.GetRequiredService<CustomerSignInService>().SignOutAsync(session);
            step = "revoked cookie";
            using var replayScope = provider.CreateScope();
            var replay = new DefaultHttpContext { RequestServices = replayScope.ServiceProvider }; replay.Request.Scheme = "https"; replay.Request.Headers.Cookie = cookie;
            if ((await replay.AuthenticateAsync(CustomerIdentityServices.Scheme)).Succeeded) throw new InvalidOperationException("Revoked customer session remained valid.");
            Console.WriteLine("PASS concurrent registration, encrypted outbox, login without email confirmation, admin isolation and replay rejection on sangtest.");
        }
        finally
        {
            foreach (var id in await FindTestMessagesAsync())
                await customerDb.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM [sangrental].[NotificationOutbox] WHERE [Id] = {id}");
            await customerDb.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM [customer_identity].[Users] WHERE [NormalizedUserName] = {username.ToUpperInvariant()} AND [NormalizedEmail] = {email.ToUpperInvariant()}");
            if ((await FindTestMessagesAsync()).Count != 0 || await customerDb.Users.AsNoTracking().AnyAsync(x => x.NormalizedUserName == username.ToUpperInvariant()))
                throw new InvalidOperationException("Test fixture cleanup failed.");
            await gate.RollbackAsync();
            Console.WriteLine("PASS customer fixture cleanup.");
        }
    }
    private static async Task ApplyCustomerStatusMigrationAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<CustomerIdentityDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using var db = new CustomerIdentityDbContext(options);
        await db.Database.OpenConnectionAsync();
        if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database.");
        var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
        if (!pending.SequenceEqual(["20261227000000_CustomerAccountStatus"])) throw new InvalidOperationException("Unexpected pending customer migrations.");
        await db.Database.MigrateAsync();
        if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Pending customer migration remains.");
        Console.WriteLine("PASS customer status migration applied on sangtest.");
    }
    private static async Task InspectCustomerMigrationAsync(bool apply)
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436"))
            throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436";
        connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<CustomerIdentityDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using var db = new CustomerIdentityDbContext(options);
        await db.Database.OpenConnectionAsync();
        if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database.");
        var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
        if (!pending.SequenceEqual(["20261221010228_CustomerIdentityInitial"]))
            throw new InvalidOperationException("Unexpected pending customer migrations: " + string.Join(", ", pending));
        Console.WriteLine("Verified local SQL endpoint, sangtest and exactly CustomerIdentityInitial pending.");
        if (!apply) return;
        await db.Database.MigrateAsync();
        if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Customer migration remains pending.");
        Console.WriteLine("PASS customer Identity migration applied on sangtest.");
    }
}
