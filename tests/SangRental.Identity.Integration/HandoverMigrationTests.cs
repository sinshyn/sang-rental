using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Configuration;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task ApplyHandoverToSangtestAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected host");
        connection.DataSource = "tcp:127.0.0.1,1436";
        connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using var db = new SangRentalDbContext(options);
        await db.Database.OpenConnectionAsync();
        if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database");
        const string target = "20261227183641_BookingHandoverEvidence";
        var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
        if (!pending.SequenceEqual(new[] { target }))
        {
            Console.WriteLine($"Pending count: {pending.Length}");
            foreach (var migration in pending) Console.WriteLine($"Pending: {migration}");
            throw new InvalidOperationException("Unexpected pending migrations; no changes made");
        }
        await using (var guard = db.Database.GetDbConnection().CreateCommand())
        {
            guard.CommandText = "SELECT CASE WHEN OBJECT_ID(N'[sangrental].[CompanySigningAssets]', N'U') IS NULL AND OBJECT_ID(N'[sangrental].[HandoverRecords]', N'U') IS NULL THEN 1 ELSE 0 END";
            if (Convert.ToInt32(await guard.ExecuteScalarAsync()) != 1) throw new InvalidOperationException("Handover tables already exist; no changes made");
        }
        await db.GetService<IMigrator>().MigrateAsync(target);
        Check(!(await db.Database.GetPendingMigrationsAsync()).Any(), "No pending migrations after update");
        Check((await db.Database.GetAppliedMigrationsAsync()).Contains(target), "Handover migration history recorded");
        await using var verify = db.Database.GetDbConnection().CreateCommand();
        verify.CommandText = "SELECT CASE WHEN OBJECT_ID(N'[sangrental].[CompanySigningAssets]', N'U') IS NOT NULL AND OBJECT_ID(N'[sangrental].[HandoverRecords]', N'U') IS NOT NULL AND EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'[sangrental].[HandoverRecords]') AND name = N'IX_HandoverRecords_BookingId' AND is_unique = 1) THEN 1 ELSE 0 END";
        Check(Convert.ToInt32(await verify.ExecuteScalarAsync()) == 1, "Handover tables and unique index exist");
        Console.WriteLine("PASS handover migration applied and verified on sangtest; no test data inserted.");
    }
    private static async Task InspectHandoverTargetAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436") || connection.InitialCatalog != "SangRentalDb")
            throw new InvalidOperationException("Unexpected target");
        connection.DataSource = "tcp:127.0.0.1,1436";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using var db = new SangRentalDbContext(options);
        await db.Database.OpenConnectionAsync();
        Console.WriteLine($"Database: {db.Database.GetDbConnection().Database}");
        var pending = await db.Database.GetPendingMigrationsAsync();
        foreach (var migration in pending) Console.WriteLine($"Pending: {migration}");
        Console.WriteLine($"Pending count: {pending.Count()}");
    }
    private static async Task VerifyHandoverMigrationAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected host");
        connection.DataSource = "tcp:127.0.0.1,1436";
        connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using var db = new SangRentalDbContext(options);
        await db.Database.OpenConnectionAsync();
        if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database");
        var migrations = db.GetService<IMigrationsAssembly>();
        const string target = "20261227183641_BookingHandoverEvidence";
        if (!migrations.Migrations.TryGetValue(target, out var type)) throw new InvalidOperationException("Migration not found");
        var applied = await db.Database.GetAppliedMigrationsAsync();
        if (applied.Contains(target)) throw new InvalidOperationException("Migration already applied; no test changes made");
        await using var transaction = await db.Database.BeginTransactionAsync();
        try
        {
            await using (var guard = db.Database.GetDbConnection().CreateCommand())
            {
                guard.Transaction = transaction.GetDbTransaction();
                guard.CommandText = "SELECT CASE WHEN OBJECT_ID(N'[sangrental].[CompanySigningAssets]', N'U') IS NULL AND OBJECT_ID(N'[sangrental].[HandoverRecords]', N'U') IS NULL THEN 1 ELSE 0 END";
                if (Convert.ToInt32(await guard.ExecuteScalarAsync()) != 1) throw new InvalidOperationException("Handover tables already exist; no test changes made");
            }
            var migration = migrations.CreateMigration(type, db.Database.ProviderName!);
            var generator = db.GetService<IMigrationsSqlGenerator>();
            var commands = generator.Generate(migration.UpOperations, db.Model);
            foreach (var command in commands)
            {
                if (command.TransactionSuppressed) throw new InvalidOperationException("Migration cannot be tested transactionally");
                await db.Database.ExecuteSqlRawAsync(command.CommandText);
            }
            var asset = new CompanySigningAsset { Id = Guid.NewGuid(), SignatureStorageKey = "private/HandoverEvidence/test-signature.png", SealStorageKey = "private/HandoverEvidence/test-seal.png", SignatureHash = new byte[32], SealHash = new byte[32], CreatedAtUtc = DateTime.UtcNow, CreatedByReference = "handover-migration-test" };
            db.Add(asset);
            await db.SaveChangesAsync();
            Check(await db.Set<CompanySigningAsset>().AsNoTracking().AnyAsync(x => x.Id == asset.Id), "Synthetic signing asset persists in transaction");
            asset.CreatedByReference = "modified-test";
            var rejectedModification = false;
            try { await db.SaveChangesAsync(); }
            catch (InvalidOperationException) { rejectedModification = true; }
            Check(rejectedModification, "Signing asset cannot be modified through DbContext");
            db.Entry(asset).State = EntityState.Unchanged;
            await using var verify = db.Database.GetDbConnection().CreateCommand();
            verify.Transaction = transaction.GetDbTransaction();
            verify.CommandText = "SELECT COUNT(*) FROM sys.indexes WHERE object_id = OBJECT_ID(N'[sangrental].[HandoverRecords]') AND name = N'IX_HandoverRecords_BookingId' AND is_unique = 1";
            Check(Convert.ToInt32(await verify.ExecuteScalarAsync()) == 1, "One handover per booking enforced by unique index");
            Console.WriteLine("PASS transactional handover migration and synthetic insert checks.");
        }
        finally { await transaction.RollbackAsync(); }
        await using var cleanup = db.Database.GetDbConnection().CreateCommand();
        cleanup.CommandText = "SELECT CASE WHEN OBJECT_ID(N'[sangrental].[CompanySigningAssets]', N'U') IS NULL AND OBJECT_ID(N'[sangrental].[HandoverRecords]', N'U') IS NULL THEN 1 ELSE 0 END";
        Check(Convert.ToInt32(await cleanup.ExecuteScalarAsync()) == 1, "Transactional test tables and data were removed");
        Console.WriteLine("PASS rollback removed test tables and data.");
    }
}
