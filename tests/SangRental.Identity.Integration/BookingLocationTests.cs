using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyBookingLocationsAsync(bool migrate)
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using var db = new SangRentalDbContext(options);
        var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
        if (migrate)
        {
            if (!pending.SequenceEqual(["20261221230000_BookingLocationSettings"])) throw new InvalidOperationException("Unexpected pending migrations");
            Console.WriteLine($"EF pending model changes: {db.Database.HasPendingModelChanges()}");
            if (db.Database.HasPendingModelChanges())
            {
                var snapshot = db.GetService<IMigrationsAssembly>().ModelSnapshot!.Model;
                var initialized = db.GetService<IModelRuntimeInitializer>().Initialize(snapshot, designTime: true);
                var current = db.GetService<IDesignTimeModel>().Model;
                foreach (var op in db.GetService<IMigrationsModelDiffer>().GetDifferences(initialized.GetRelationalModel(), current.GetRelationalModel()))
                    Console.WriteLine(op is Microsoft.EntityFrameworkCore.Migrations.Operations.AlterColumnOperation column ? $"Model difference: {column.Table}.{column.Name} {column.OldColumn.ColumnType} -> {column.ColumnType}" : $"Model difference: {op.GetType().Name}");
            }
            await db.Database.MigrateAsync();
            Check(!(await db.Database.GetPendingMigrationsAsync()).Any(), "No pending migration remains");
            Console.WriteLine("PASS applied BookingLocationSettings migration on sangtest.");
            return;
        }
        if (pending.Length != 0 || await db.Set<BookingLocationSettings>().AnyAsync()) throw new InvalidOperationException("Test requires empty settings and no pending migration");
        var marker = "Synthetic location " + Guid.NewGuid().ToString("N");
        var testActor = "c598b60f-5bf0-4e14-9aa8-ecf7b4104167";
        var existingAudit = await db.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "BookingLocations" && x.ActorReference == testActor).Select(x => x.Id).ToListAsync();
        try
        {
            await using var app = CreateFactory(connection.ConnectionString).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
                services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "LocationAdmin"; o.DefaultChallengeScheme = "LocationAdmin"; })
                    .AddScheme<AuthenticationSchemeOptions, ReconciliationAdminHandler>("LocationAdmin", _ => { })));
            using var admin = Client(app);
            using var csrf = await admin.GetAsync("/auth/csrf");
            var token = (await csrf.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("requestToken").GetString();
            var cookie = csrf.Headers.GetValues("Set-Cookie").Single(x => x.StartsWith("__Host-SangRental.Antiforgery=", StringComparison.Ordinal)).Split(';')[0];
            async Task<HttpStatusCode> Save(string? version)
            {
                using var req = new HttpRequestMessage(HttpMethod.Put, "/api/admin/booking-locations") { Content = JsonContent.Create(new { locations = new[] { new { name = marker, fee = 20000 } }, version }) };
                req.Headers.Add("Cookie", cookie); req.Headers.Add("X-CSRF-TOKEN", token);
                using var response = await admin.SendAsync(req); return response.StatusCode;
            }
            var initial = await admin.GetFromJsonAsync<JsonElement>("/api/admin/booking-locations");
            Check(initial.GetProperty("version").ValueKind == JsonValueKind.Null, "New location settings have no version");
            var first = await Task.WhenAll(Save(null), Save(null));
            Check(first.Count(x => x == HttpStatusCode.NoContent) == 1 && first.Count(x => x == HttpStatusCode.Conflict) == 1, "Concurrent initial writes do not overwrite");
            var result = await admin.GetFromJsonAsync<JsonElement>("/api/admin/booking-locations");
            Check(result.GetProperty("locations")[0].GetProperty("name").GetString() == marker && result.GetProperty("locations")[0].GetProperty("fee").GetDecimal() == 20000, "Admin reads saved location and fee");
            var publicLocations = await admin.GetFromJsonAsync<string[]>("/api/booking-locations");
            Check(publicLocations is { Length: 1 } && publicLocations[0] == marker, "Public endpoint reads saved location");
            Check(await Save(null) == HttpStatusCode.Conflict, "Stale version is rejected");
            Check(await db.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "BookingLocations" && x.ActorReference == testActor && !existingAudit.Contains(x.Id)) == 1, "One successful update is audited");
            Console.WriteLine("PASS booking locations SQL concurrency, public read and audit checks.");
        }
        finally
        {
            await using var cleanup = new SangRentalDbContext(options);
            var item = await cleanup.Set<BookingLocationSettings>().AsNoTracking().SingleOrDefaultAsync(x => x.Id == 1);
            if (item is not null && BookingLocationPolicy.Read(item.LocationsJson) is [var value] && value.Name == marker)
                await cleanup.Set<BookingLocationSettings>().Where(x => x.Id == 1 && x.RowVersion == item.RowVersion).ExecuteDeleteAsync();
            await cleanup.Set<CatalogFleetAuditEvent>().Where(x => x.EntityType == "BookingLocations" && x.ActorReference == testActor && !existingAudit.Contains(x.Id)).ExecuteDeleteAsync();
        }
    }
}
