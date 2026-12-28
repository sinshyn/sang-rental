using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.Configuration;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task ApplyRemoveInquiryImageSangtestAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected host");
        connection.DataSource = "tcp:127.0.0.1,1436";
        connection.InitialCatalog = "sangtest";
        await using var db = new SangRentalDbContext(new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options);
        await db.Database.OpenConnectionAsync();
        if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database");
        const string target = "20261228010000_RemoveInquiryImage";
        if (!(await db.Database.GetPendingMigrationsAsync()).SequenceEqual([target])) throw new InvalidOperationException("Unexpected pending migrations; no changes made");
        await using (var guard = db.Database.GetDbConnection().CreateCommand())
        {
            guard.CommandText = "SELECT CASE WHEN COL_LENGTH(N'sangrental.SystemSettings', N'InquiryImageUrl') IS NOT NULL THEN 1 ELSE 0 END";
            if (Convert.ToInt32(await guard.ExecuteScalarAsync()) != 1) throw new InvalidOperationException("Expected column missing; no changes made");
        }
        await using (var references = db.Database.GetDbConnection().CreateCommand())
        {
            references.CommandText = "SELECT COUNT(*) FROM sangrental.SystemSettings s WHERE s.InquiryImageUrl <> N'' AND (s.InquiryImageUrl = s.LogoUrl OR EXISTS (SELECT 1 FROM sangrental.VehicleBrands b WHERE b.LogoUrl = s.InquiryImageUrl))";
            Console.WriteLine($"Shared image references in logo fields: {Convert.ToInt32(await references.ExecuteScalarAsync())}");
        }
        await db.GetService<IMigrator>().MigrateAsync(target);
        if ((await db.Database.GetPendingMigrationsAsync()).Any() || !(await db.Database.GetAppliedMigrationsAsync()).Contains(target)) throw new InvalidOperationException("Migration history verification failed");
        await using var verify = db.Database.GetDbConnection().CreateCommand();
        verify.CommandText = "SELECT CASE WHEN COL_LENGTH(N'sangrental.SystemSettings', N'InquiryImageUrl') IS NULL AND COL_LENGTH(N'sangrental.SystemSettings', N'LogoUrl') IS NOT NULL THEN 1 ELSE 0 END";
        if (Convert.ToInt32(await verify.ExecuteScalarAsync()) != 1) throw new InvalidOperationException("Schema verification failed");
        Console.WriteLine("PASS migration recorded; inquiry image column removed and logo column retained on sangtest.");
    }
}
