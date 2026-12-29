using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task ApplyOfferImagesMigrationAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        await using var db = new SangRentalDbContext(new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options);
        await db.Database.OpenConnectionAsync();
        if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database.");
        var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
        if (!pending.SequenceEqual(["20261228030000_SystemSettingsOfferImages"])) throw new InvalidOperationException("Unexpected pending migrations: " + string.Join(", ", pending));
        await db.Database.MigrateAsync();
        if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending.");
        await using var transaction = await db.Database.BeginTransactionAsync();
        var settings = await db.Set<SystemSettings>().SingleOrDefaultAsync(x => x.Id == 1);
        if (settings is null) { settings = new SystemSettings(); db.Add(settings); }
        settings.OfferOneImageUrl = "/media/system-logo/2026/12/28/0123456789abcdef0123456789abcdef.webp";
        settings.OfferTwoImageUrl = "/media/system-logo/2026/12/28/abcdef0123456789abcdef0123456789.webp";
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        var read = await db.Set<SystemSettings>().AsNoTracking().SingleAsync(x => x.Id == 1);
        if (read.OfferOneImageUrl != "/media/system-logo/2026/12/28/0123456789abcdef0123456789abcdef.webp" || read.OfferTwoImageUrl != "/media/system-logo/2026/12/28/abcdef0123456789abcdef0123456789.webp") throw new InvalidOperationException("Image paths round-trip failed.");
        await transaction.RollbackAsync();
        Console.WriteLine("PASS offer image migration and synthetic round-trip rolled back on sangtest.");
    }
}
