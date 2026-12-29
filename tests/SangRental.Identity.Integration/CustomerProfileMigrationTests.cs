using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using SangRental.Infrastructure.Persistence;
using System.Data;

internal static partial class IdentityIntegrationRunner
{
    private static async Task InspectCustomerProfileMigrationAsync(bool apply, string expected = "20261228150000_CustomerProfileDocuments")
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        await using var db = new CustomerIdentityDbContext(new DbContextOptionsBuilder<CustomerIdentityDbContext>().UseSqlServer(connection.ConnectionString).Options);
        await db.Database.OpenConnectionAsync();
        if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database.");
        var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
        Console.WriteLine("Pending customer migrations: " + string.Join(", ", pending));
        if (!apply) return;
        if (!pending.SequenceEqual([expected])) throw new InvalidOperationException("Unexpected pending migrations.");
        await db.Database.MigrateAsync();
        if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending.");
        Console.WriteLine("PASS customer profile migration on sangtest.");
    }

    private static async Task VerifyProfileDocumentSchemaAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host.");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        await using var db = new CustomerIdentityDbContext(new DbContextOptionsBuilder<CustomerIdentityDbContext>().UseSqlServer(connection.ConnectionString).Options);
        await db.Database.OpenConnectionAsync();
        if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database.");
        var customer = Guid.NewGuid();
        await using (var tx = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted))
        {
            try
            {
                db.Set<CustomerProfileDocument>().AddRange(
                    new CustomerProfileDocument { Id = Guid.NewGuid(), CustomerId = customer, Kind = "IdentityDocument", State = "Active", StorageKey = "test/" + Guid.NewGuid(), MediaType = "image/png", CreatedAtUtc = DateTime.UtcNow },
                    new CustomerProfileDocument { Id = Guid.NewGuid(), CustomerId = customer, Kind = "IdentityDocument", State = "Pending", StorageKey = "test/" + Guid.NewGuid(), MediaType = "image/png", CreatedAtUtc = DateTime.UtcNow });
                await db.SaveChangesAsync();
                db.Set<CustomerProfileDocument>().Add(new CustomerProfileDocument { Id = Guid.NewGuid(), CustomerId = customer, Kind = "IdentityDocument", State = "Active", StorageKey = "test/" + Guid.NewGuid(), MediaType = "image/png", CreatedAtUtc = DateTime.UtcNow });
                try { await db.SaveChangesAsync(); throw new InvalidOperationException("Duplicate active document accepted."); }
                catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 }) { }
            }
            finally { await tx.RollbackAsync(); }
        }
        db.ChangeTracker.Clear();
        if (await db.Set<CustomerProfileDocument>().AnyAsync(x => x.CustomerId == customer)) throw new InvalidOperationException("Test data remains after rollback.");
        Console.WriteLine("PASS profile document schema, active uniqueness and test data rollback.");
    }
}
