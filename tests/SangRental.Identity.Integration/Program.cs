extern alias ApiHost;
#if LEGACY_BLAZOR
extern alias AdminHost;
#endif
using ApiEntryPoint = ApiHost::Program;
#if LEGACY_BLAZOR
using AdminEntryPoint = AdminHost::Program;
#endif
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static int checks;
    private static string step = "startup";
    private static readonly DirectoryInfo TestKeys = new(Path.GetFullPath("artifacts/identity-integration-keys"));

    public static async Task<int> Main(string[] args)
    {
        if (args.Contains("--identity-card-text-parser-only"))
        {
            var parsed = SangRental.Application.CustomerIdentity.IdentityCardTextParser.Parse("CĂN CƯỚC CÔNG DÂN\nSố / No.: 012345678901\nHọ và tên / Full name:\nNGUYỄN VĂN THỬ\nNgày sinh / Date of birth: 01/01/2000");
            var unrelated = SangRental.Application.CustomerIdentity.IdentityCardTextParser.Parse("Mã đơn hàng: 012345678901\nNgày sinh / Date of birth: 01/01/2000");
            if (parsed.IdentityNumber != "012345678901" || parsed.FullName != "NGUYỄN VĂN THỬ" || unrelated.IdentityNumber is not null || unrelated.FullName is not null) return 1;
            Console.WriteLine("PASS identity card text parser synthetic cases.");
            return 0;
        }
        if (args.Contains("--customer-phone-migrate-sangtest"))
        {
            try { await InspectCustomerProfileMigrationAsync(true, "20261228160000_CustomerNormalizedPhone"); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer phone migration: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--customer-phone-test-sangtest"))
        {
            try { await VerifyCustomerPhoneSqlAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer phone: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--customer-phone-normalization-only"))
        {
            if (!CustomerPhone.TryNormalize("0901 234 567", out var local) || !CustomerPhone.TryNormalize("+84 901-234-567", out var international) || local != international || CustomerPhone.TryNormalize("abc", out _) || CustomerPhone.TryNormalize("123", out _) || CustomerPhone.TryNormalize("12+345678", out _)) return 1;
            Console.WriteLine("PASS customer phone normalization.");
            return 0;
        }
        if (args.Contains("--customer-documents-test-sangtest"))
        {
            try { await VerifyCustomerDocumentsAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer documents: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--customer-document-schema-test-sangtest"))
        {
            try { await VerifyProfileDocumentSchemaAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer document schema: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--customer-profile-test-sangtest"))
        {
            try { await VerifyCustomerProfileAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer profile test: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--customer-profile-inspect-sangtest") || args.Contains("--customer-profile-migrate-sangtest"))
        {
            try { await InspectCustomerProfileMigrationAsync(args.Contains("--customer-profile-migrate-sangtest")); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer profile migration: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--offer-images-migrate-sangtest"))
        {
            try { await ApplyOfferImagesMigrationAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL offer image migration: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--favicon-migrate-sangtest"))
        {
            try { await ApplyFaviconMigrationAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL favicon migration: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--remove-inquiry-image-migrate-sangtest"))
        {
            try { await ApplyRemoveInquiryImageSangtestAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL inquiry image migration: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--tax-code-inspect-sangtest") || args.Contains("--tax-code-migrate-sangtest"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                await using var db = new SangRentalDbContext(new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options);
                await db.Database.OpenConnectionAsync();
                if (db.Database.GetDbConnection().Database != "sangtest") throw new InvalidOperationException("Unexpected database");
                var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
                Console.WriteLine("Pending migrations: " + string.Join(", ", pending));
                if (args.Contains("--tax-code-migrate-sangtest"))
                {
                    if (!pending.SequenceEqual(["20261227040000_SystemSettingsTaxCode"])) throw new InvalidOperationException("Unexpected pending migrations");
                    await db.Database.MigrateAsync();
                    if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
                    Console.WriteLine("PASS tax code migration on sangtest");
                }
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL tax code migration: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--customer-password-reset-only"))
        {
            try { await VerifyCustomerPasswordResetAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer password reset: {e}"); return 1; }
        }
        if (args.Contains("--customer-password-reset-sangtest"))
        {
            try { await VerifyCustomerPasswordResetSqlAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer password reset SQL: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--home-offers-inspect-sangtest") || args.Contains("--home-offers-migrate-sangtest") || args.Contains("--home-offers-verify-sangtest"))
        {
            try { await VerifyHomeOffersSangtestAsync(args.Contains("--home-offers-migrate-sangtest"), args.Contains("--home-offers-verify-sangtest")); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL home offers: {e.GetType().Name}: {(e is InvalidOperationException ? e.Message : "database operation failed")}"); return 1; }
        }
        if (args.Contains("--page-permission-only"))
        {
            try { await VerifyPagePermissionsAsync(); await VerifyPageEndpointGuardsAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL page permissions: {e}"); return 1; }
        }
        if (args.Contains("--page-permission-sangtest"))
        {
            try { await VerifyPagePermissionSqlAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL SQL page permissions: {e}"); return 1; }
        }
        if (args.Contains("--customer-booking-fixtures-inspect"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                await using var sql = new SqlConnection(connection.ConnectionString);
                await sql.OpenAsync();
                await using var command = sql.CreateCommand();
                command.CommandText = """
                    SELECT COUNT(*) FROM sangrental.VehicleModels WHERE CreatedByReference = 'booking-create-test';
                    SELECT COUNT(*) FROM sangrental.Bookings b JOIN sangrental.BookingHolds h ON h.Id = b.HoldId JOIN sangrental.VehicleModels m ON m.Id = h.VehicleModelId WHERE m.CreatedByReference = 'booking-create-test';
                    SELECT COUNT(*) FROM sangrental.BookingDocuments d JOIN sangrental.Bookings b ON b.Id = d.BookingId JOIN sangrental.BookingHolds h ON h.Id = b.HoldId JOIN sangrental.VehicleModels m ON m.Id = h.VehicleModelId WHERE m.CreatedByReference = 'booking-create-test';
                    SELECT OBJECT_SCHEMA_NAME(f.parent_object_id) + '.' + OBJECT_NAME(f.parent_object_id), f.name FROM sys.foreign_keys f WHERE f.referenced_object_id = OBJECT_ID('sangrental.Bookings');
                    SELECT COUNT(*) FROM sangrental.SePayTransactions s JOIN sangrental.Bookings b ON b.Id = s.BookingId JOIN sangrental.BookingHolds h ON h.Id = b.HoldId JOIN sangrental.VehicleModels m ON m.Id = h.VehicleModelId WHERE m.CreatedByReference = 'booking-create-test';
                    SELECT OBJECT_SCHEMA_NAME(f.parent_object_id) + '.' + OBJECT_NAME(f.parent_object_id), f.name FROM sys.foreign_keys f WHERE f.referenced_object_id IN (OBJECT_ID('sangrental.BookingHolds'), OBJECT_ID('sangrental.PhysicalVehicles'), OBJECT_ID('sangrental.VehicleModels'));
                    SELECT Status, COUNT(*) FROM sangrental.NotificationOutbox GROUP BY Status;
                    """;
                await using var reader = await command.ExecuteReaderAsync();
                await reader.ReadAsync(); Console.WriteLine($"Synthetic booking models remaining: {reader.GetInt32(0)}");
                await reader.NextResultAsync(); await reader.ReadAsync(); Console.WriteLine($"Related bookings remaining: {reader.GetInt32(0)}");
                await reader.NextResultAsync(); await reader.ReadAsync(); Console.WriteLine($"Related documents remaining: {reader.GetInt32(0)}");
                await reader.NextResultAsync(); while (await reader.ReadAsync()) Console.WriteLine($"Booking reference: {reader.GetString(0)} ({reader.GetString(1)})");
                await reader.NextResultAsync(); await reader.ReadAsync(); Console.WriteLine($"Related transactions remaining: {reader.GetInt32(0)}");
                await reader.NextResultAsync(); while (await reader.ReadAsync()) Console.WriteLine($"Fixture reference: {reader.GetString(0)} ({reader.GetString(1)})");
                await reader.NextResultAsync(); while (await reader.ReadAsync()) Console.WriteLine($"Outbox {reader.GetString(0)}: {reader.GetInt32(1)}");
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL fixture inspection: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--customer-email-exists-sangtest"))
        {
            try
            {
                var email = Environment.GetEnvironmentVariable("SANGRENTAL_TEST_CUSTOMER_EMAIL")?.Trim().ToUpperInvariant();
                if (string.IsNullOrEmpty(email)) throw new InvalidOperationException("Email not configured");
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                var options = new DbContextOptionsBuilder<SangRental.Infrastructure.Persistence.CustomerIdentityDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRental.Infrastructure.Persistence.CustomerIdentityDbContext(options);
                var count = await db.Users.AsNoTracking().CountAsync(x => x.NormalizedEmail == email);
                Console.WriteLine($"Matching accounts: {count}"); return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL email check: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--customer-review-fixture-read-only"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRentalDbContext(options);
                var count = await db.Set<SangRental.Domain.CatalogFleet.CustomerReview>().CountAsync(x => x.CustomerName == "Synthetic review" && x.Content == "Synthetic review content");
                Console.WriteLine($"Synthetic review fixtures remaining: {count}"); return count == 0 ? 0 : 1;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL review fixture inspection: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--review-avatar-migrate-sangtest"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRentalDbContext(options);
                var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
                Console.WriteLine($"Database: {db.Database.GetDbConnection().Database}; pending: {string.Join(", ", pending)}");
                if (!pending.SequenceEqual(["20261227000000_CustomerReviewAvatar"])) throw new InvalidOperationException("Unexpected pending migrations");
                await db.Database.MigrateAsync();
                if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
                Console.WriteLine("PASS review avatar migration on sangtest."); return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL review avatar migration: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--customer-review-migrate-sangtest"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRentalDbContext(options);
                if (!(await db.Database.GetPendingMigrationsAsync()).SequenceEqual(["20261226000000_CustomerReviews"])) throw new InvalidOperationException("Unexpected pending migrations");
                await db.Database.MigrateAsync();
                if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
                Console.WriteLine("PASS customer reviews migration on sangtest."); return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL review migration: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--admin-employees-sangtest"))
        {
            try { await VerifyAdminEmployeesAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL admin employees: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--admin-customers-sangtest"))
        {
            try { await VerifyAdminCustomersAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL admin customers: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--customer-review-sangtest"))
        {
            try { await VerifyCustomerReviewsAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer reviews: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--customer-album-sangtest"))
        {
            try { await VerifyCustomerAlbumAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer album: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--pickup-reminder-only"))
        {
            try { await VerifyBookingCreationAsync(reminderOnly: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL pickup reminder: {e.Message}"); return 1; }
        }
        if (args.Contains("--booking-confirmation-notifications-sql"))
        {
            try { await VerifySePayPaymentsAsync(withNotifications: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking confirmation notifications SQL: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        if (args.Contains("--booking-confirmation-notifications-only"))
        {
            try { await VerifyBookingConfirmationNotifications(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking confirmation notifications: {e.Message}"); return 1; }
        }
        if (args.Contains("--booking-document-retention-only"))
        {
            try { VerifyBookingDocumentRetention(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL document retention: {e.Message}"); return 1; }
        }
        if (args.Contains("--booking-ownership-inspect") || args.Contains("--booking-ownership-apply"))
        {
            try { await InspectBookingOwnershipMigrationAsync(args.Contains("--booking-ownership-apply")); return 0; }
            catch (Exception e)
            {
                for (Exception? item = e; item is not null; item = item.InnerException)
                    Console.Error.WriteLine($"FAIL booking migration: {item.GetType().Name}{(item is SqlException sql ? $" SQL {sql.Number}" : "")}");
                return 1;
            }
        }
        if (args.Contains("--customer-status-migration-apply"))
        {
            try { await ApplyCustomerStatusMigrationAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer status migration: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--customer-outbox-count"))
        {
            try { await InspectCustomerOutboxCountsAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL outbox inspection: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--customer-registration-sangtest"))
        {
            try { await VerifyCustomerRegistrationSqlAsync(); return 0; }
            catch (Exception e)
            {
                for (Exception? item = e; item is not null; item = item.InnerException)
                    Console.Error.WriteLine($"FAIL customer registration at {step}: {item.GetType().Name}{(item is SqlException sql ? $" SQL {sql.Number}" : "")}");
                return 1;
            }
        }
        if (args.Contains("--customer-migration-inspect") || args.Contains("--customer-migration-apply"))
        {
            try { await InspectCustomerMigrationAsync(args.Contains("--customer-migration-apply")); return 0; }
            catch (Exception e)
            {
                for (Exception? item = e; item is not null; item = item.InnerException)
                    Console.Error.WriteLine($"FAIL customer migration: {item.GetType().Name}{(item is SqlException sql ? $" SQL {sql.Number}" : "")}");
                return 1;
            }
        }
        if (args.Contains("--customer-identity-only"))
        {
            try { await VerifyCustomerIdentityConfigurationAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL customer Identity: {e}"); return 1; }
        }
        if (args.Contains("--google-customer-token-only"))
        {
            try { await VerifyGoogleCustomerTokenAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL Google customer token: {e}"); return 1; }
        }
        if (args.Contains("--notification-outbox-migration-sangtest"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRentalDbContext(options);
                if (!(await db.Database.GetPendingMigrationsAsync()).SequenceEqual(["20261220230000_NotificationOutbox"])) throw new InvalidOperationException("Unexpected pending migrations");
                await db.Database.MigrateAsync();
                if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
                Console.WriteLine("PASS applied notification outbox migration on sangtest.");
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL notification outbox migration: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--notification-outbox-sangtest"))
        {
            try { await VerifyNotificationOutboxAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL notification outbox SQL: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--brevo-adapter-only"))
        {
            try { await VerifyBrevoEmailSenderAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL Brevo adapter: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--brevo-secret-store-only"))
        {
            try { await VerifyBrevoSecretStoreAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL Brevo secret store: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--booking-email-migration-sangtest"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRentalDbContext(options);
                if (!(await db.Database.GetPendingMigrationsAsync()).SequenceEqual(["20261220220000_BookingEmail"])) throw new InvalidOperationException("Unexpected pending migrations");
                await db.Database.MigrateAsync();
                if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
                Console.WriteLine("PASS applied booking email migration on sangtest.");
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking email migration: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--payment-reconciliation-sangtest"))
        {
            try { await VerifyPaymentReconciliationAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL reconciliation SQL: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--payment-reconciliation-migration-sangtest"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRentalDbContext(options);
                if (!(await db.Database.GetPendingMigrationsAsync()).SequenceEqual(["20261220135630_PaymentReconciliationHistory"])) throw new InvalidOperationException("Unexpected pending migrations");
                await db.Database.MigrateAsync();
                if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
                Console.WriteLine("PASS applied reconciliation history migration on sangtest."); return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL reconciliation migration: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--booking-reconciliation-migration-sangtest"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRentalDbContext(options);
                var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
                if (!pending.SequenceEqual(["20261220124842_PaymentReconciliationReason"])) throw new InvalidOperationException("Unexpected pending migrations");
                await db.Database.MigrateAsync();
                if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
                Console.WriteLine("PASS applied reconciliation reason migration on sangtest.");
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL reconciliation migration: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--booking-documents-migration-sangtest"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRentalDbContext(options);
                var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
                if (!pending.SequenceEqual(["20261221124755_BookingDocuments"])) throw new InvalidOperationException("Unexpected pending migrations");
                await db.Database.MigrateAsync();
                if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
                Console.WriteLine("PASS applied BookingDocuments migration on sangtest.");
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL document migration: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--booking-location-policy"))
        {
            var oldLocations = SangRental.Domain.CatalogFleet.BookingLocationPolicy.Read("[\"Old location\"]");
            var newLocations = SangRental.Domain.CatalogFleet.BookingLocationPolicy.Read("[{\"name\":\"New location\",\"fee\":20000},{\"name\":\"Free location\",\"fee\":0}]");
            Check(oldLocations is [{ Name: "Old location", Fee: 0 }], "Legacy location defaults to free");
            Check(newLocations is [{ Name: "New location", Fee: 20000 }, { Name: "Free location", Fee: 0 }], "Configured and free fees are read correctly");
            Console.WriteLine("PASS booking location policy"); return 0;
        }
        if (args.Contains("--booking-locations-migrate-sangtest"))
        {
            try { await VerifyBookingLocationsAsync(migrate: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking locations migration: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--booking-locations-sangtest"))
        {
            try { await VerifyBookingLocationsAsync(migrate: false); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking locations test: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--booking-documents-sangtest"))
        {
            try { await VerifyBookingCreationAsync(documentOnly: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking documents SQL ({step}): {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--booking-return-sangtest"))
        {
            try { await VerifyBookingCreationAsync(returnOnly: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking return SQL ({step}): {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--handover-apply-sangtest"))
        {
            try { await ApplyHandoverToSangtestAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL handover migration: {e.GetType().Name}: {(e is CheckFailedException || e.Message == "Unexpected pending migrations; no changes made" || e.Message == "Handover tables already exist; no changes made" ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--handover-inspect-local"))
        {
            try { await InspectHandoverTargetAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL inspect target: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--handover-migration-rollback-sangtest"))
        {
            try { await VerifyHandoverMigrationAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL handover migration test: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--vehicle-maintenance-history-sangtest"))
        {
            try { await VerifyBookingCreationAsync(maintenanceHistoryOnly: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL maintenance history SQL ({step}): {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--vehicle-engine-profile-sangtest"))
        {
            try { await VerifyBookingCreationAsync(vehicleEngineOnly: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL vehicle engine profile SQL ({step}): {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--handover-confirm-sangtest"))
        {
            try { await VerifyBookingCreationAsync(handoverOnly: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL handover SQL ({step}): {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--handover-cancel-race-sangtest") || args.Contains("--handover-return-race-sangtest"))
        {
            try { await VerifyBookingCreationAsync(handoverOnly: true, handoverRace: args.Contains("--handover-cancel-race-sangtest") ? "cancel" : "return"); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL handover race SQL ({step}): {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--booking-cancel-sangtest"))
        {
            try { await VerifyBookingCreationAsync(cancelOnly: true); return 0; }
            catch (Exception e) { var detail = e is CheckFailedException || e.Message is "Unexpected host" or "Pending migrations" or "System settings unavailable" ? e.Message : e.Message.StartsWith("An error was generated for warning", StringComparison.Ordinal) ? e.Message.Split('\n')[0] : "see test setup"; Console.Error.WriteLine($"FAIL booking cancel SQL ({step}): {e.GetType().Name}: {detail}"); return 1; }
        }
        if (args.Contains("--booking-cancel-return-race-sangtest"))
        {
            try { await VerifyBookingCreationAsync(cancelOnly: true, cancelReturnRace: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL cancel/return race SQL ({step}): {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--booking-cancel-payment-race-sangtest"))
        {
            try { await VerifyBookingCreationAsync(cancelOnly: true, cancelPaymentRace: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL cancel/payment race SQL ({step}): {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--booking-return-availability-sangtest"))
        {
            try { await VerifyBookingCreationAsync(availabilityOnly: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL return availability: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--booking-creation-sangtest"))
        {
            try { await VerifyBookingCreationAsync(); return 0; }
            catch (Exception e)
            {
                var sql = e as SqlException;
                var constraint = sql is null ? "" : Regex.Match(sql.Message, @"(?:FK|CK|PK)_[A-Za-z0-9_]+").Value;
                Console.Error.WriteLine($"FAIL booking creation SQL ({step}): {e.GetType().Name}{(sql is null ? "" : $" SQL {sql.Number} line {sql.LineNumber} {constraint}")}: {(e is CheckFailedException ? e.Message : "see test setup")}");
                return 1;
            }
        }
        if (args.Contains("--booking-next-migrations-sangtest"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRentalDbContext(options);
                string[] expected = ["20261220122840_BookingSnapshots", "20261220123843_SePayTransactions",
                    "20261220123918_BookingRequestIdempotency", "20261220124256_PaymentConfirmationUniqueness", "20261220124452_DeliveryFeeSettings"];
                var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
                if (!pending.SequenceEqual(expected)) throw new InvalidOperationException("Unexpected pending migrations");
                await db.Database.MigrateAsync();
                if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
                Console.WriteLine("PASS applied five booking migrations on sangtest.");
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking migrations: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--sepay-payments-sangtest"))
        {
            try { await VerifySePayPaymentsAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL SePay SQL: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--booking-http-security-only"))
        {
            try { await VerifyBookingHttpSecurityAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking HTTP security: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--booking-migrate-sangtest"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436";
                connection.InitialCatalog = "sangtest";
                var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRentalDbContext(options);
                var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
                if (pending.Length != 1 || pending[0] != "20261220114958_BookingHolds") throw new InvalidOperationException("Unexpected pending migrations");
                await db.Database.MigrateAsync();
                if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
                Console.WriteLine("PASS applied BookingHolds migration on sangtest.");
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking migration: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--booking-inventory-sangtest"))
        {
            try { await VerifyBookingInventoryAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking inventory SQL: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--booking-identity-migrate-sangtest"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436";
                connection.InitialCatalog = "sangtest";
                await using var db = new SangRentalDbContext(new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options);
                if (!(await db.Database.GetPendingMigrationsAsync()).SequenceEqual(["20261228170000_BookingProtectedIdentityNumber"])) throw new InvalidOperationException("Unexpected pending migrations");
                await db.Database.MigrateAsync();
                if ((await db.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Migration remains pending");
                Console.WriteLine("PASS booking protected identity migration on sangtest"); return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking identity migration: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--booking-vario-interval-inspect"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                await using var db = new SangRentalDbContext(new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options);
                var model = await db.Set<VehicleModel>().AsNoTracking().SingleAsync(m => m.Code == "model-3a4befe1bc97475ab5c2650189e51d59");
                var ids = await db.Set<PhysicalVehicle>().AsNoTracking().Where(v => v.VehicleModelId == model.Id && v.RecordLifecycle == "Active" && v.OperationalStatus == "Ready").Select(v => v.Id).ToListAsync();
                var start = new DateTime(2026, 12, 28, 22, 30, 0, DateTimeKind.Utc);
                var end = new DateTime(2026, 12, 30, 12, 0, 0, DateTimeKind.Utc);
                var now = DateTime.UtcNow;
                var type = typeof(BookingInventoryService).Assembly.GetType("SangRental.Infrastructure.Persistence.BookingHoldAvailability", true)!;
                var method = type.GetMethod("Blocking")!;
                var available = 0;
                foreach (var id in ids)
                {
                    var query = (IQueryable<BookingHold>)method.Invoke(null, [db, id, start, end, now])!;
                    var blocked = await query.AnyAsync();
                    var maintenance = await db.Set<MaintenanceEpisode>().AnyAsync(m => m.PhysicalVehicleId == id && m.StatusCode != "Cancelled" && m.ScheduledStartUtc < end && (m.ActualEndUtc != null ? m.ActualEndUtc > start : m.ScheduledEndUtc == null || m.ScheduledEndUtc <= now || m.ScheduledEndUtc > start));
                    if (!blocked && !maintenance) available++;
                }
                Console.WriteLine($"Read-only Vario interval check: ready={ids.Count}, available={available}"); return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL interval inspection: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--booking-availability-inspect"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
                await using var db = new SangRentalDbContext(new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options);
                var now = DateTime.UtcNow;
                var models = await db.Set<VehicleModel>().AsNoTracking().Where(m => m.Status == "Active").Select(m => new { m.Id, m.Code, m.CommercialName }).ToListAsync();
                foreach (var model in models)
                {
                    var ready = await db.Set<PhysicalVehicle>().AsNoTracking().CountAsync(v => v.VehicleModelId == model.Id && v.RecordLifecycle == "Active" && v.OperationalStatus == "Ready");
                    if (ready == 0) continue;
                    var holds = await db.Set<BookingHold>().AsNoTracking().Where(h => h.VehicleModelId == model.Id && h.ReservedEndUtc > now && (h.Status == "Confirmed" || h.Status == "Held" && h.ExpiresAtUtc > now)).Select(h => new { h.Id, h.Status, h.PhysicalVehicleId, h.ReservedStartUtc, h.ReservedEndUtc }).OrderBy(h => h.ReservedStartUtc).ToListAsync();
                    var maint = await (from m in db.Set<MaintenanceEpisode>().AsNoTracking() join v in db.Set<PhysicalVehicle>().AsNoTracking() on m.PhysicalVehicleId equals v.Id where v.VehicleModelId == model.Id && m.StatusCode != "Cancelled" && (m.ActualEndUtc == null || m.ActualEndUtc > now) select m.Id).CountAsync();
                    Console.WriteLine($"{model.CommercialName} [{model.Code}]: ready={ready}, future/current holds={holds.Count}, maintenance={maint}");
                    foreach (var hold in holds)
                    {
                        var returned = await (from b in db.Set<Booking>().AsNoTracking() join a in db.Set<CatalogFleetAuditEvent>().AsNoTracking() on b.Id equals a.EntityId
                            where b.HoldId == hold.Id && a.EntityType == "Booking" && a.ActionCode == "VehicleReturned" select a.OccurredAtUtc).FirstOrDefaultAsync();
                        var inspected = returned != default && await db.Set<VehicleInspection>().AsNoTracking().AnyAsync(i => i.PhysicalVehicleId == hold.PhysicalVehicleId && i.InspectionTypeCode == "ReturnInspection" && i.ResultCode == "Passed" && i.InspectedAtUtc >= returned && i.InspectedAtUtc <= now);
                        Console.WriteLine($"  {hold.Status}: {hold.ReservedStartUtc:yyyy-MM-dd HH:mm} - {hold.ReservedEndUtc:yyyy-MM-dd HH:mm} UTC; returned={(returned == default ? "no" : "yes")}; inspection passed={inspected}");
                    }
                    var blockedVehicles = holds.Select(h => h.PhysicalVehicleId).Distinct().ToArray();
                    var readyWithHolds = await db.Set<PhysicalVehicle>().AsNoTracking().CountAsync(v => v.VehicleModelId == model.Id && v.RecordLifecycle == "Active" && v.OperationalStatus == "Ready" && blockedVehicles.Contains(v.Id));
                    Console.WriteLine($"  ready vehicles with holds: {readyWithHolds}");
                    var visibleRented = await (from v in db.Set<PhysicalVehicle>().AsNoTracking()
                        where v.VehicleModelId == model.Id && v.RecordLifecycle == "Active" && v.OperationalStatus == "Ready"
                            && (from h in db.Set<BookingHold>() join b in db.Set<Booking>() on h.Id equals b.HoldId
                                where h.PhysicalVehicleId == v.Id && h.Status == "Confirmed" && h.PickupUtc <= now
                                    && !db.Set<CatalogFleetAuditEvent>().Any(a => a.EntityType == "Booking" && a.EntityId == b.Id && a.ActionCode == "VehicleReturned")
                                select h.Id).Any()
                        select v.Id).CountAsync();
                    Console.WriteLine($"  ready vehicles reported as currently rented by current API: {visibleRented}");
                }
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL availability inspection: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--booking-schema-read-only"))
        {
            try
            {
                var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
                var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
                if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
                connection.DataSource = "tcp:127.0.0.1,1436";
                connection.InitialCatalog = "sangtest";
                await using var sql = new SqlConnection(connection.ConnectionString);
                await sql.OpenAsync();
                await using var command = sql.CreateCommand();
                command.CommandText = "SELECT CASE WHEN OBJECT_ID(N'sangrental.Inquiries', N'U') IS NULL THEN 0 ELSE 1 END, CASE WHEN OBJECT_ID(N'sangrental.BookingHolds', N'U') IS NULL THEN 0 ELSE 1 END";
                await using var reader = await command.ExecuteReaderAsync();
                await reader.ReadAsync();
                Console.WriteLine($"sangtest schema: Inquiries={(reader.GetInt32(0) == 1 ? "present" : "absent")}, BookingHolds={(reader.GetInt32(1) == 1 ? "present" : "absent")}");
                await reader.DisposeAsync();
                var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
                await using var db = new SangRentalDbContext(options);
                Console.WriteLine("Pending migrations: " + string.Join(", ", await db.Database.GetPendingMigrationsAsync()));
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking schema read: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--booking-payment-decision-only"))
        {
            try
            {
                var expires = DateTimeOffset.Parse("2026-12-21T10:15:00Z");
                var now = expires.AddTicks(-1);
                var valid = SangRental.Domain.Pricing.BookingPaymentDecision.Evaluate;
                var confirm = SangRental.Domain.Pricing.BookingPaymentDisposition.Confirm;
                var reconcile = SangRental.Domain.Pricing.BookingPaymentDisposition.Reconcile;
                Check(valid(true, false, true, 100000, 100000, expires, now, true) == confirm, "Verified payment with active hold and allocation confirms");
                Check(valid(false, true, true, 100000, 100000, expires, now, true) == SangRental.Domain.Pricing.BookingPaymentDisposition.RejectUnverified, "Unauthenticated notification is rejected before duplicate handling");
                Check(valid(true, true, true, 100000, 100000, expires, now, true) == SangRental.Domain.Pricing.BookingPaymentDisposition.Duplicate, "Duplicate notification is not applied twice");
                Check(valid(true, false, true, 100000, 100000, expires, expires, true) == reconcile, "Payment at expiry requires reconciliation");
                Check(valid(true, false, true, 100000, 100000, expires, now, false) == reconcile, "Paid without allocation requires reconciliation");
                Check(valid(true, false, false, 100000, 100000, expires, now, true) == reconcile, "Wrong account or reference requires reconciliation");
                Check(valid(true, false, true, 99999, 100000, expires, now, true) == reconcile, "Wrong amount requires reconciliation");
                Check(valid(true, false, true, 0, 0, expires, now, true) == reconcile, "Zero obligation cannot confirm");
                Console.WriteLine("PASS booking payment decisions (no SQL).");
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL booking payment decisions: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--google-routes-only"))
        {
            try { await GoogleRoutesDistanceTests.RunAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL Google Routes: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--delivery-fee-only"))
        {
            try
            {
                SangRental.Domain.Pricing.DeliveryFeeBand[] bands = [new(10000, 0), new(null, 20000)];
                var calculate = SangRental.Domain.Pricing.DeliveryFeePolicy.Calculate;
                Check(calculate(0, bands) == 0 && calculate(10000, bands) == 0, "Free delivery includes 10 km");
                Check(calculate(10001, bands) == 20000 && calculate(20000, bands) == 20000 && calculate(30000, bands) == 20000, "Delivery beyond 10 km costs 20000");
                SangRental.Domain.Pricing.DeliveryFeeBand[] changed = [new(5000, 0), new(20000, 25000), new(null, 50000)];
                Check(calculate(5001, changed) == 25000 && calculate(20001, changed) == 50000, "Configurable distance bands");
                await ExpectAsync<ArgumentOutOfRangeException>(() => Task.Run(() => calculate(-1, bands)));
                await ExpectAsync<ArgumentException>(() => Task.Run(() => calculate(1, [new(10000, 0)])));
                await ExpectAsync<ArgumentException>(() => Task.Run(() => calculate(1, [new(10000, 0), new(5000, 1), new(null, 2)])));
                var advance = SangRental.Domain.Pricing.BookingPaymentPlan.Calculate(300000, 20000, SangRental.Domain.Pricing.BookingPaymentChoice.Advance);
                Check(advance.Total == 320000 && advance.DueNow == 100000 && advance.DueAtPickup == 220000, "Advance leaves delivery fee in the balance");
                var full = SangRental.Domain.Pricing.BookingPaymentPlan.Calculate(300000, 20000, SangRental.Domain.Pricing.BookingPaymentChoice.Full);
                Check(full.DueNow == 320000 && full.DueAtPickup == 0, "Full payment includes delivery");
                await ExpectAsync<ArgumentOutOfRangeException>(() => Task.Run(() => SangRental.Domain.Pricing.BookingPaymentPlan.Calculate(50000, 0, SangRental.Domain.Pricing.BookingPaymentChoice.Advance)));
                var pickup = DateTimeOffset.Parse("2026-12-21T10:00:00+07:00");
                var reserved = RentalTimeWindow.Create(pickup, pickup.AddHours(2), 30, 60);
                Check(reserved.StartUtc == pickup.ToUniversalTime().AddMinutes(-30) && reserved.EndUtc == pickup.ToUniversalTime().AddHours(3), "Rental window captures both buffers in UTC");
                var adjacent = RentalTimeWindow.Create(pickup.AddHours(3).AddMinutes(30), pickup.AddHours(4), 30, 60);
                var conflicting = RentalTimeWindow.Create(pickup.AddHours(3).AddMinutes(29), pickup.AddHours(4), 30, 60);
                Check(!reserved.Overlaps(adjacent) && reserved.Overlaps(conflicting), "Half-open rental windows allow adjacent reservations only");
                await ExpectAsync<ArgumentException>(() => Task.Run(() => RentalTimeWindow.Create(pickup, pickup, 30, 60)));
                Console.WriteLine("PASS delivery fee boundaries and validation (no SQL).");
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL delivery fee: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--article-publication-sangtest"))
        {
            try { await VerifyArticlePublicationSangtestAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL article publication: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--articles-http-only"))
        {
            try
            {
                Check(ApiHost::SangRental.Api.ArticleEndpoints.CreateSlug("bài báo mới An di cư") == "bai-bao-moi-an-di-cu", "Vietnamese article slug");
                Check(ApiHost::SangRental.Api.ArticleEndpoints.CreateSlug("  Đà Nẵng!  2026  ") == "da-nang-2026", "Slug removes punctuation and repeated separators");
                await using var app = CreateFactory("Server=127.0.0.1,1436;Database=SangRentalAdminNextTest_20261206;Integrated Security=true;TrustServerCertificate=true");
                using var client = Client(app);
                var read = await client.GetAsync("/api/admin/articles/");
                Check(read.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous article list is forbidden");
                var settingsRead = await client.GetAsync("/api/admin/system-settings");
                Check(settingsRead.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous settings read is forbidden");
                var settingsWrite = await client.PutAsJsonAsync("/api/admin/system-settings", new { companyName = "Test" });
                Check(settingsWrite.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous settings update is forbidden");
                using var logoBody = new MultipartFormDataContent(); logoBody.Add(new ByteArrayContent([1, 2, 3]), "upload", "logo.png");
                var logoUpload = await client.PostAsync("/api/admin/system-settings/logo", logoBody);
                Check(logoUpload.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous logo upload is forbidden");
                var create = await client.PostAsJsonAsync("/api/admin/articles/", new { id = Guid.NewGuid(), title = "Test", content = "Test" });
                Check(create.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous article creation is forbidden");
                using var mediaBody = new MultipartFormDataContent();
                mediaBody.Add(new ByteArrayContent([1, 2, 3]), "upload", "image.png");
                var mediaUpload = await client.PostAsync($"/api/admin/content-media/article/{Guid.NewGuid()}", mediaBody);
                Check(mediaUpload.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous article media upload is forbidden");
                var move = await client.PutAsJsonAsync("/api/admin/articles/order", new { id = Guid.NewGuid(), position = 1, items = Array.Empty<object>() });
                Check(move.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous article reorder is forbidden");
                var update = await client.PutAsJsonAsync($"/api/admin/articles/{Guid.NewGuid()}", new { title = "Test", content = "Test", version = "AA==" });
                Check(update.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous article update is forbidden");
                var publication = await client.PutAsJsonAsync($"/api/admin/articles/{Guid.NewGuid()}/publication", new { isPublished = true, version = "AA==" });
                Check(publication.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous article publication is forbidden");
                using var deletion = new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/articles/{Guid.NewGuid()}") { Content = JsonContent.Create(new { version = "AA==" }) };
                using var deleteResponse = await client.SendAsync(deletion);
                Check(deleteResponse.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous article deletion is forbidden");
                var bulkDelete = await client.PostAsJsonAsync("/api/admin/articles/bulk-delete", new { items = Array.Empty<object>() });
                Check(bulkDelete.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden, "Anonymous bulk article deletion is forbidden");
                Console.WriteLine($"PASS: {checks} article authorization checks (no SQL).");
                return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL article HTTP: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--model-image-retry-only"))
        {
            try { await VerifyModelImageRetryAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL image retry at {step}: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--inspect-development-admin"))
        {
            var configuration = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
            var connection = new SqlConnectionStringBuilder(configuration.GetConnectionString("SangRental"));
            if (connection.DataSource is not ("localhost,1436" or "tcp:127.0.0.1,1436" or "127.0.0.1,1436")) throw new InvalidOperationException("Test endpoint is not local.");
            connection.DataSource = "tcp:127.0.0.1,1436";
            connection.InitialCatalog = LocalTestDatabaseConfiguration.DatabaseName;
            await using var app = CreateFactory(connection.ConnectionString);
            using var scope = app.Services.CreateScope();
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            foreach (var name in new[] { "admin", "admin-dev" })
            {
                var user = await users.FindByNameAsync(name);
                Console.WriteLine(user is null ? $"{name}: not found" : $"{name}: active={user.IsActive}, admin={await users.IsInRoleAsync(user, "Admin")}, locked={await users.IsLockedOutAsync(user)}");
            }
            return 0;
        }
        if (args.Contains("--voucher-selection-only"))
        {
            try { await VerifyVoucherSelectionAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL voucher selection: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--pricing-guards-only"))
        {
            try { await VerifyPricingGuardsAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL pricing guards: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--pricing-http-only"))
        {
            try
            {
                await using var app = CreateFactory("Server=127.0.0.1,1436;Database=SangRentalAdminNextTest_20261206;Integrated Security=true;TrustServerCertificate=true");
                using var client = Client(app);
                var invalid = await client.GetAsync("/api/catalog/models/test/quote?start=2026-12-05T00%3A00%3A00%2B07%3A00&end=2026-12-04T00%3A00%3A00%2B07%3A00");
                Status(invalid, HttpStatusCode.BadRequest, "Quote rejects reversed interval before database query");
                Check(invalid.Headers.CacheControl?.NoStore == true, "Quote responses are not cached");
                var invalidPayment = await client.GetAsync("/api/catalog/models/test/quote?start=2026-12-04T00%3A00%3A00%2B07%3A00&end=2026-12-05T00%3A00%3A00%2B07%3A00&paymentMethod=invalid");
                Status(invalidPayment, HttpStatusCode.BadRequest, "Quote rejects invalid payment choice before database query");
                var invalidVoucher = await client.GetAsync("/api/catalog/models/test/quote?start=2026-12-04T00%3A00%3A00%2B07%3A00&end=2026-12-05T00%3A00%3A00%2B07%3A00&voucher=%20%20");
                Status(invalidVoucher, HttpStatusCode.BadRequest, "Quote rejects whitespace voucher before database query");
#if LEGACY_BLAZOR
                await using var adminApp = new WebApplicationFactory<AdminEntryPoint>().WithWebHostBuilder(builder =>
                {
                    builder.UseContentRoot(Path.GetFullPath("admin/SangRental.Admin"));
                    builder.UseEnvironment("Development");
                    ConfigureTestServices(builder, "Server=127.0.0.1,1436;Database=SangRentalAdminNextTest_20261206;Integrated Security=true;TrustServerCertificate=true");
                });
                using var anonymousAdmin = adminApp.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
                var anonymousPricing = await anonymousAdmin.GetAsync("/pricing");
                Status(anonymousPricing, HttpStatusCode.Redirect, "Anonymous pricing page redirects to login");
                Check(anonymousPricing.Headers.Location?.OriginalString.Contains("/account/login", StringComparison.Ordinal) == true, "Pricing redirect targets login");
#endif
                Console.WriteLine($"PASS: {checks} pricing HTTP checks (no SQL)."); return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL pricing HTTP: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--pricing-sql-only"))
        {
            try { await VerifyPricingSqlAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL pricing SQL at {step}: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--rental-duration-only"))
        {
            foreach (var (duration, expected) in new[] { (TimeSpan.Zero, 0m), (TimeSpan.FromTicks(1), 1m), (TimeSpan.FromMinutes(1), 1m), (TimeSpan.FromDays(1), 1m), (TimeSpan.FromDays(1) + TimeSpan.FromTicks(1), 2m), (TimeSpan.FromDays(2), 2m) })
                Check(SangRental.Domain.Pricing.RentalDurationPricing.ChargeableDaysDefault(duration) == expected, $"default duration {duration}");
            Check(SangRental.Domain.Pricing.LateReturnSurcharge.CalculateDefault(TimeSpan.FromTicks(1), 150000m) == 150000m, "default late return starts immediately");
            foreach (var (late, expected) in new[] { (TimeSpan.Zero, 0m), (TimeSpan.FromMinutes(1), 100000m), (TimeSpan.FromHours(24), 100000m), (TimeSpan.FromHours(24) + TimeSpan.FromMinutes(1), 200000m) })
                Check(SangRental.Domain.Pricing.LateReturnSurcharge.CalculateDefault(late, 100000m) == expected, $"late return at rental rate: {late}");
            var cases = new (TimeSpan Duration, decimal Expected)[]
            {
                (TimeSpan.FromDays(7), 7m),
                (TimeSpan.FromDays(7) + TimeSpan.FromHours(2) - TimeSpan.FromTicks(1), 7m),
                (TimeSpan.FromDays(7) + TimeSpan.FromHours(2), 7.5m),
                (TimeSpan.FromDays(6) + TimeSpan.FromHours(3), 6.5m),
                (TimeSpan.FromDays(7) + TimeSpan.FromHours(6), 8m),
                (TimeSpan.FromDays(6) + TimeSpan.FromHours(22), 7m),
                (TimeSpan.FromHours(27), 1.5m)
            };
            foreach (var (duration, expected) in cases)
                Check(SangRental.Domain.Pricing.RentalDurationPricing.ChargeableDays(duration, 120, 50, 360, 100) == expected,
                    $"duration {duration}");
            Check(SangRental.Domain.Pricing.RentalDurationPricing.ChargeableDays(TimeSpan.FromHours(3), 60, 25, 240, 75) == .25m,
                "configured thresholds and percentage");
            Check(SangRental.Domain.Pricing.RentalDurationPricing.RentalChargeableDays(TimeSpan.FromHours(1), 120, 50, 360, 100) == 1m,
                "short rental minimum is one day");
            Check(SangRental.Domain.Pricing.RentalDurationPricing.ChargeableDays(TimeSpan.FromHours(1), 120, 50, 360, 100) == 0m,
                "late return below threshold has no minimum surcharge");
            Check(SangRental.Domain.Pricing.VoucherDiscount.Calculate(1050000m, [10m, 10m, 5m]) == 262500m,
                "combined discounts use the original rental amount");
            Check(SangRental.Domain.Pricing.VoucherDiscount.Calculate(150000m, [80m, 30m]) == 150000m,
                "combined discount capped at 100 percent");
            Check(SangRental.Domain.Pricing.VoucherDiscount.Calculate(123.45m, [10m]) == 12.345m,
                "decimal discount is not rounded prematurely");
            Check(SangRental.Domain.Pricing.LateReturnSurcharge.Calculate(TimeSpan.FromHours(3), 150000m, 120, 50, 360, 100) == 75000m,
                "late return uses rental daily rate without voucher");
            Check(SangRental.Domain.Pricing.LateReturnSurcharge.Calculate(TimeSpan.FromHours(27), 150000m, 120, 50, 360, 100) == 225000m,
                "late return counts full days and remaining hours");
            await ExpectAsync<ArgumentOutOfRangeException>(() => Task.Run(() => SangRental.Domain.Pricing.RentalDurationPricing.RentalChargeableDays(TimeSpan.Zero, 120, 50, 360, 100)));
            await ExpectAsync<ArgumentOutOfRangeException>(() => Task.Run(() => SangRental.Domain.Pricing.LateReturnSurcharge.Calculate(TimeSpan.FromHours(3), 0, 120, 50, 360, 100)));
            await ExpectAsync<ArgumentOutOfRangeException>(() => Task.Run(() => SangRental.Domain.Pricing.VoucherDiscount.Calculate(100, [101m])));
            Console.WriteLine($"PASS: {checks} rental duration checks (no SQL).");
            return 0;
        }
        if (args.Contains("--content-media-only") || args.Contains("--content-media-browser"))
        {
            try { await VerifyContentMediaAsync(args.Contains("--content-media-browser")); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL content media: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--status-isolated"))
        {
            try { await VerifyCatalogStatusHttpAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL status integration at {step}: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--catalog-management-only"))
        {
            try { await VerifyCatalogManagementAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL catalog management at {step}: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--next-browser-only"))
        {
            try { await VerifyNextBrowserAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL Next browser at {step}: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--session-expiry-only"))
        {
            try { await VerifySessionExpiryAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL session expiry at {step}: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--vehicle-intake-sql-only"))
        {
            try { await VerifyVehicleIntakeSqlAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL vehicle intake SQL: {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--vehicle-primary-photo-sangtest"))
        {
            try { await VerifyBookingCreationAsync(primaryMediaOnly: true); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL primary photo SQL ({step}): {e.GetType().Name}: {(e is CheckFailedException ? e.Message : "see test setup")}"); return 1; }
        }
        if (args.Contains("--vehicle-intake-validation-only"))
        {
            try { await VerifyVehicleIntakeValidationAsync(); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL vehicle intake validation: {e.GetType().Name}"); return 1; }
        }
        if (args.Contains("--brand-code-only"))
        {
            try
            {
                foreach (var (name, expected) in new[] { ("Honda", "honda"), ("Yamaha", "yamaha"), ("Mercedes-Benz", "mercedes-benz"), ("Royal Enfield", "royal-enfield"), ("VinFast", "vinfast"), (" ĐIỆN  --  XE!!! ", "dien-xe") })
                    Check(BrandCode.FromName(name) == expected, $"Brand code: {name}");
                foreach (var invalid in new[] { "!!!", new string('a', 65) })
                {
                    try { BrandCode.FromName(invalid); throw new CheckFailedException("Invalid brand code accepted"); }
                    catch (System.ComponentModel.DataAnnotations.ValidationException e) { Check(e.Message == "catalog.brand_code_invalid", "Invalid brand code rejected"); }
                }
                Check(BrandName.Format("VinFast") == "VinFast", "Brand display name preserved");
                Console.WriteLine($"PASS: {checks} brand code checks (no SQL)."); return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL brand code: {e.Message}"); return 1; }
        }
        if (args.Contains("--category-code-only"))
        {
            try
            {
                foreach (var (name, expected) in new[] { ("Xe tay ga", "xe-tay-ga"), ("XE TAY GA", "xe-tay-ga"), ("Xe số", "xe-so"), ("Xe tay côn", "xe-tay-con"), ("Xe máy điện", "xe-may-dien"), ("Ô tô 7 chỗ", "o-to-7-cho"), ("Xe đạp điện", "xe-dap-dien"), ("Xe   tay   ga", "xe-tay-ga"), ("Xe tay ga!!!", "xe-tay-ga"), (" --Đ-- ", "d") })
                    Check(CategoryCode.FromName(name) == expected, $"Category code: {name}");
                foreach (var invalid in new[] { "!!!", new string('a', 65) })
                {
                    try { CategoryCode.FromName(invalid); throw new CheckFailedException("Invalid category code accepted"); }
                    catch (System.ComponentModel.DataAnnotations.ValidationException) { Check(true, "Invalid category code rejected"); }
                }
                Console.WriteLine($"PASS: {checks} category code checks (no SQL)."); return 0;
            }
            catch (Exception e) { Console.Error.WriteLine($"FAIL category code: {e.Message}"); return 1; }
        }
        if (args.Contains("--video-validation-only"))
        {
            if (SangRental.Infrastructure.Media.ContentVideoValidation.DetectType(new byte[] { 0,0,0,16,102,116,121,112,105,115,111,109,0,0,0,0,0,0,0,9,109,111,111,118,1,0,0,0,9,109,100,97,116,2 }, 34) != "video/mp4") return 1;
            if (SangRental.Infrastructure.Media.ContentVideoValidation.DetectType(new byte[] { 0x1a,0x45,0xdf,0xa3,1,2,3,4,5,6,7,8,119,101,98,109,0x18,0x53,0x80,0x67,1,2,3,4,5,6,7,8,9 }, 29) != "video/webm") return 1;
            foreach (var sample in new[] { (new byte[] { 1, 2, 3, 4 }, 4L), (new byte[] { 0x1a, 0x45, 0xdf, 0xa3 }, 0L), (new byte[] { 0x1a, 0x45, 0xdf, 0xa3 }, 104857601L) })
            {
                try { SangRental.Infrastructure.Media.ContentVideoValidation.DetectType(sample.Item1, sample.Item2); return 1; }
                catch (SangRental.Application.Media.MediaValidationException) { }
            }
            Console.WriteLine("PASS: video header and size validation checks.");
            return 0;
        }
        if (args.Contains("--rich-text-only"))
        {
            var safe = CatalogRichText.ForStorage("<p>Hello <strong>world</strong><img src=x onerror=alert(1)><a href=\"javascript:alert(1)\">link</a></p>");
            if (safe is null || !safe.Contains("<strong>world</strong>") || safe.Contains("onerror") || safe.Contains("javascript:") || !safe.Contains("<img")) return 1;
            var unsafeImage = CatalogRichText.ForStorage("<img src=\"javascript:alert(1)\" onerror=\"alert(1)\">");
            if (unsafeImage is null || unsafeImage.Contains("javascript:") || unsafeImage.Contains("onerror")) return 1;
            if (CatalogRichText.ForPublic("Plain < text") != "Plain < text") return 1;
            if (CatalogRichText.ForPublic("SRHTML1:<script>alert(1)</script><p>safe</p>")?.Contains("<script>") != false) return 1;
            var video = CatalogRichText.ForStorage("<figure class=\"media\"><oembed url=\"https://www.youtube.com/watch?v=dQw4w9WgXcQ\"></oembed></figure>");
            if (video is null || !video.Contains("<oembed") || !video.Contains("class=\"media\"")) return 1;
            var rendered = CatalogRichText.ForPublic(video);
            if (rendered is null || !rendered.Contains("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ") || !rendered.Contains("<iframe")) return 1;
            var hostile = CatalogRichText.ForPublic("SRHTML1:<oembed url=\"https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ\"></oembed><iframe src=\"https://evil.test\"></iframe>");
            if (hostile is null || hostile.Contains("iframe") || hostile.Contains("evil.test")) return 1;
            var formatted = CatalogRichText.ForStorage("<figure class=\"image image_resized image-style-align-left\" style=\"width:50%\"><img src=\"/media/content/00000000000000000000000000000000\"></figure>");
            if (formatted is null || !formatted.Contains("image-style-align-left") || !formatted.Contains("width:50%") || !formatted.Contains("image_resized")) return 1;
            var publicFormatted = CatalogRichText.ForPublic(formatted);
            if (publicFormatted is null || !publicFormatted.Contains("width:50%") || !publicFormatted.Contains("image-style-align-left")) return 1;
            foreach (var alignment in new[] { "left", "center", "right" })
            {
                var alignedVideo = CatalogRichText.ForStorage($"<p class=\"content-align-{alignment}\"><video src=\"/media/content/00000000000000000000000000000000\"></video></p>");
                if (alignedVideo is null || !alignedVideo.Contains($"content-align-{alignment}") || !alignedVideo.Contains("<video")
                    || CatalogRichText.ForPublic(alignedVideo)?.Contains($"content-align-{alignment}") != true) return 1;
            }
            foreach (var invalid in new[] { "width:101%", "width:0%", "width:1px", "width:expression(alert(1))" })
                if (CatalogRichText.ForStorage($"<figure class=\"image\" style=\"{invalid}\"><img src=\"https://example.org/a.png\"></figure>")?.Contains("style=") != false) return 1;
            if (CatalogRichText.ForStorage("<p style=\"width:50%\">text</p>")?.Contains("style=") != false) return 1;
            Console.WriteLine("PASS: rich text sanitization and legacy text checks.");
            return 0;
        }
        if (args.Contains("--media-only"))
        {
            try { await VerifyMediaPrimitivesAsync(); await VerifyR2Async(); Console.WriteLine($"PASS: {checks} media processing/storage checks (no SQL)."); return 0; }
            catch (Exception e) { Console.Error.WriteLine($"FAIL media primitives: {e.GetType().Name}: {e.Message}"); return 1; }
        }
        try { await RunAsync(args.Contains("--check-test-migrations"), args.Contains("--brand-delete-only")); return 0; }
        catch (Exception error)
        {
            Console.Error.WriteLine($"FAIL at {step}: {(error is CheckFailedException ? error.Message : error.GetType().Name)}. No credentials or SQL payloads are printed.");
            return 1;
        }
    }

    private static async Task RunAsync(bool checkMigrationsOnly = false, bool brandDeleteOnly = false)
    {
        var configuration = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development")
            .AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(configuration.GetConnectionString("SangRental")
            ?? throw new InvalidOperationException("Configure the local SQL connection first."));
        if (connection.DataSource.Equals("localhost,1436", StringComparison.OrdinalIgnoreCase))
            connection.DataSource = "tcp:127.0.0.1,1436";
        if (connection.DataSource is not ("tcp:127.0.0.1,1436" or "127.0.0.1,1436"))
            throw new InvalidOperationException("Integration tests allow only the approved local SQL endpoint.");
        connection.InitialCatalog = LocalTestDatabaseConfiguration.DatabaseName;
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        step = "migrate SangRentalAdminNextTest_20261206";
        await using (var db = new SangRentalDbContext(options))
        {
            // Never apply destructive migrations without a separate review and approval.
            var pending = (await db.Database.GetPendingMigrationsAsync()).ToArray();
            if (checkMigrationsOnly || pending.Length != 0)
            {
                Console.WriteLine(pending.Length == 0 ? "No pending test DB migrations." : "Pending test DB migrations: " + string.Join(", ", pending));
                if (checkMigrationsOnly) return;
                throw new InvalidOperationException("Test database has pending migrations; review required before applying.");
            }
            Check(!(await db.Database.GetPendingMigrationsAsync()).Any(), "Test DB has no pending migrations");
        }
        await using var factory = CreateFactory(connection.ConnectionString);
        var password = "Sang!9a" + Guid.NewGuid().ToString("N");
        var suffix = Guid.NewGuid().ToString("N")[..12];
        var adminName = "admin-" + suffix;
        var staffName = "staff-" + suffix;
        var managerName = "manager-" + suffix;
        var createdUsers = new List<Guid>();
        try
        {
            step = "provision isolated identities";
            using (var scope = factory.Services.CreateScope())
            {
                var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
                var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
                foreach (var name in new[] { "Admin", "Manager", "Staff" })
                    if (!await roles.RoleExistsAsync(name)) Success(await roles.CreateAsync(new IdentityRole<Guid>(name) { Id = Guid.NewGuid() }));
                var bootstrap = scope.ServiceProvider.GetRequiredService<AdminProvisioningService>();
                if ((await users.GetUsersInRoleAsync("Admin")).Count == 0)
                {
                    await bootstrap.ProvisionFirstAdminAsync(adminName, password);
                    createdUsers.Add((await users.FindByNameAsync(adminName))!.Id);
                    Check(true, "First Admin bootstrap");
                }
                else createdUsers.Add(await CreateUserAsync(users, adminName, password, "Admin"));
                await ExpectAsync<InvalidOperationException>(() => bootstrap.ProvisionFirstAdminAsync("second-" + suffix, password));
                await bootstrap.ProvisionLocalTestAdminAsync("manual-" + suffix, password);
                createdUsers.Add((await users.FindByNameAsync("manual-" + suffix))!.Id);
                Check(true, "Additional local test administrator provisioning");
                createdUsers.Add(await CreateUserAsync(users, staffName, password, "Staff"));
                createdUsers.Add(await CreateUserAsync(users, managerName, password, "Manager"));
            }
            using var anonymous = Client(factory);
            step = "anonymous and CSRF boundaries";
            Status(await anonymous.GetAsync("/auth/session"), HttpStatusCode.Unauthorized, "Anonymous session denied");
            Status(await anonymous.GetAsync("/api/admin/fleet/vehicles"), HttpStatusCode.Unauthorized, "Anonymous fleet denied");
            Status(await anonymous.PostAsJsonAsync("/auth/login", new { username = adminName, password }),
                HttpStatusCode.BadRequest, "Login without CSRF denied");
            using var httpClient = factory.CreateClient(new WebApplicationFactoryClientOptions
                { BaseAddress = new Uri("http://localhost"), AllowAutoRedirect = false });
            Status(await httpClient.PostAsJsonAsync("/auth/login", new { username = adminName, password }),
                HttpStatusCode.BadRequest, "HTTP login denied");
            Status(await anonymous.PostAsJsonAsync("/auth/register", new { username = adminName, password }),
                HttpStatusCode.NotFound, "No public registration");
            var schema = await anonymous.GetFromJsonAsync<JsonElement>("/openapi/v1.json");
            Check(schema.GetProperty("paths").TryGetProperty("/api/admin/fleet/vehicles", out _), "Fleet appears in OpenAPI");
            Status(await anonymous.GetAsync("/swagger/index.html"), HttpStatusCode.OK, "Swagger UI served");

            step = "administrator login and catalog creation";
            using var admin = Client(factory);
            var login = await LoginAsync(admin, adminName, password);
            Status(login, HttpStatusCode.NoContent, "Administrator login");
            var cookie = login.Headers.GetValues("Set-Cookie").Single(v => v.StartsWith("__Host-SangRental.Admin="));
            Check(cookie.Contains("secure", StringComparison.OrdinalIgnoreCase)
                && cookie.Contains("httponly", StringComparison.OrdinalIgnoreCase)
                && cookie.Contains("samesite=strict", StringComparison.OrdinalIgnoreCase), "Secure HttpOnly Strict cookie");
            var copiedCookie = cookie.Split(';')[0];
            Status(await admin.GetAsync("/auth/session"), HttpStatusCode.OK, "Authenticated session");

            if (brandDeleteOnly)
            {
                step = "brand DELETE API";
                var id = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "Delete Only " + suffix });
                string version;
                await using (var brandDb = new SangRentalDbContext(options))
                    version = Convert.ToBase64String((await brandDb.Set<VehicleBrand>().SingleAsync(x => x.Id == id)).RowVersion);
                var path = $"/api/admin/catalog/brands/{id}";
                Status(await anonymous.DeleteAsync(path), HttpStatusCode.Unauthorized, "Anonymous delete denied");
                using var denied = Client(factory);
                Status(await LoginAsync(denied, staffName, password), HttpStatusCode.NoContent, "Staff login");
                Status(await SendAsync(denied, HttpMethod.Delete, path, null, version), HttpStatusCode.Forbidden, "Staff delete denied");
                Status(await admin.SendAsync(new HttpRequestMessage(HttpMethod.Delete, path)), HttpStatusCode.BadRequest, "CSRF required");
                Status(await SendAsync(admin, HttpMethod.Delete, path, null), HttpStatusCode.PreconditionRequired, "Version required");
                Status(await SendAsync(admin, HttpMethod.Delete, path, null, Convert.ToBase64String(new byte[8])), HttpStatusCode.PreconditionFailed, "Stale version rejected");
                Status(await SendAsync(admin, HttpMethod.Delete, path, null, version), HttpStatusCode.NoContent, "Delete succeeds");
                await using (var verify = new SangRentalDbContext(options))
                {
                    Check(!await verify.Set<VehicleBrand>().AnyAsync(x => x.Id == id), "Brand removed");
                    Check(await verify.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "VehicleBrand" && x.EntityId == id && x.ActionCode == "Deleted"), "Deletion audited");
                }
                Status(await SendAsync(admin, HttpMethod.Delete, path, null, version), HttpStatusCode.NotFound, "Replay rejected");
                var deleteCategory = await CreateAsync(admin, "/api/admin/catalog/categories", new { vehicleFamilyCode = "Motorcycle", nameVi = "Delete category " + suffix, isActive = true });
                var used = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "Used Brand " + suffix });
                var visibilityModel = await CreateAsync(admin, "/api/admin/catalog/models", new { categoryId = deleteCategory, brandId = used, code = "delete-model-" + suffix, commercialName = "Delete test", isActive = true });
                await using (var db = new SangRentalDbContext(options))
                    version = Convert.ToBase64String((await db.Set<VehicleBrand>().SingleAsync(x => x.Id == used)).RowVersion);
                Status(await SendAsync(admin, HttpMethod.Delete, $"/api/admin/catalog/brands/{used}", null, version), HttpStatusCode.Conflict, "Brand in use rejected");
                var raceBrand = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "Race Brand " + suffix });
                await using (var db = new SangRentalDbContext(options))
                    version = Convert.ToBase64String((await db.Set<VehicleBrand>().SingleAsync(x => x.Id == raceBrand)).RowVersion);
                var brandRacePath = $"/api/admin/catalog/brands/{raceBrand}";
                var race = await Task.WhenAll(SendAsync(admin, HttpMethod.Delete, brandRacePath, null, version), SendAsync(admin, HttpMethod.Delete, brandRacePath, null, version));
                Check(race.Count(x => x.StatusCode == HttpStatusCode.NoContent) == 1 && race.Count(x => x.StatusCode == HttpStatusCode.NotFound) == 1, "Concurrent deletion succeeds exactly once");
                await using (var verify = new SangRentalDbContext(options))
                    Check(await verify.Set<CatalogFleetAuditEvent>().CountAsync(x => x.EntityType == "VehicleBrand" && x.EntityId == raceBrand && x.ActionCode == "Deleted") == 1, "Concurrent deletion records one audit");
#if LEGACY_BLAZOR
                await using var brandAdminFactory = new WebApplicationFactory<AdminEntryPoint>().WithWebHostBuilder(builder =>
                {
                    builder.UseContentRoot(Path.GetFullPath("admin/SangRental.Admin"));
                    builder.UseEnvironment("Development");
                    ConfigureTestServices(builder, connection.ConnectionString);
                });
                using var brandAdmin = brandAdminFactory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
                brandAdmin.DefaultRequestHeaders.Add("Cookie", copiedCookie);
                var adminBrand = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "Admin Delete " + suffix });
                var brandCatalogHtml = await brandAdmin.GetStringAsync("/catalog");
                var brandToken = Regex.Match(brandCatalogHtml, "name=\"__RequestVerificationToken\"[^>]*value=\"([^\"]+)\"");
                Check(brandToken.Success, "Admin catalog has CSRF token");
                await using (var db = new SangRentalDbContext(options))
                    version = Convert.ToBase64String((await db.Set<VehicleBrand>().SingleAsync(x => x.Id == adminBrand)).RowVersion);
                using var adminDelete = new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/catalog/brands/{adminBrand}");
                adminDelete.Headers.Add("If-Match", '"' + version + '"');
                adminDelete.Headers.Add("X-CSRF-TOKEN", WebUtility.HtmlDecode(brandToken.Groups[1].Value));
                Status(await brandAdmin.SendAsync(adminDelete), HttpStatusCode.NoContent, "Admin host deletes with form CSRF");
                var selectedCatalogHtml = await brandAdmin.GetStringAsync($"/catalog?selected={visibilityModel}");
                Check(Regex.IsMatch(selectedCatalogHtml, "<a[^>]*data-enhance-nav=\"false\"[^>]*href=\"/catalog/publication[?]modelId=" + visibilityModel + "\""), "Catalog review link forces a full page load");
                var publicationHtml = await brandAdmin.GetStringAsync($"/catalog/publication?modelId={visibilityModel}");
                Check(publicationHtml.Contains("data-rich-text=\"true\"") && publicationHtml.Contains("rich-text.js"), "Publication supplies rich text editor resources");
                string visibilityVersion;
                await using (var db = new SangRentalDbContext(options))
                    visibilityVersion = Convert.ToBase64String((await db.Set<VehicleModel>().SingleAsync(x => x.Id == visibilityModel)).RowVersion);
                Status(await SubmitSsrAsync(brandAdmin, "/catalog/publication", $"visibility-{visibilityModel}-feature", new Dictionary<string, string> { ["Submitted.Version"] = visibilityVersion }), HttpStatusCode.Redirect, "Feature model via Admin form");
                await using (var db = new SangRentalDbContext(options))
                    Check((await db.Set<VehicleModel>().SingleAsync(x => x.Id == visibilityModel)).IsFeatured, "Feature model is saved");
#endif
                Console.WriteLine($"PASS: {checks} identity and brand DELETE integration checks.");
                return;
            }

#if LEGACY_BLAZOR
            step = "Blazor form and shared cookie";
            await using var adminFactory = new WebApplicationFactory<AdminEntryPoint>().WithWebHostBuilder(builder =>
            {
                builder.UseContentRoot(Path.GetFullPath("admin/SangRental.Admin"));
                builder.UseEnvironment("Development");
                ConfigureTestServices(builder, connection.ConnectionString);
            });
            using var blazor = adminFactory.CreateClient(new WebApplicationFactoryClientOptions
                { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
            Status(await blazor.GetAsync("/"), HttpStatusCode.Redirect, "Blazor dashboard requires login");
            Status(await blazor.GetAsync("/catalog"), HttpStatusCode.Redirect, "Catalog SSR requires login");
            var loginHtml = await blazor.GetStringAsync("/account/login");
            Check(loginHtml.Contains("autocomplete=\"current-password\""), "SSR login form rendered");
            var formToken = Regex.Match(loginHtml, "name=\"__RequestVerificationToken\"[^>]*value=\"([^\"]+)\"");
            Check(formToken.Success, "Login form has antiforgery token");
            Status(await blazor.PostAsync("/auth/login", new FormUrlEncodedContent(new Dictionary<string, string>
                { ["username"] = adminName, ["password"] = password })), HttpStatusCode.BadRequest, "Blazor CSRF enforced");
            var formLogin = await blazor.PostAsync("/auth/login", new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["username"] = adminName, ["password"] = password,
                ["__RequestVerificationToken"] = WebUtility.HtmlDecode(formToken.Groups[1].Value)
            }));
            Status(formLogin, HttpStatusCode.Redirect, "Blazor form login");
            Status(await blazor.GetAsync("/auth/session"), HttpStatusCode.NoContent, "Blazor session authorized");
            step = "catalog SSR forms";
            var catalogHtml = await blazor.GetStringAsync("/catalog");
            Check(catalogHtml.Contains("create-category") && catalogHtml.Contains("create-brand") && catalogHtml.Contains("create-model"), "Catalog has three SSR forms");
            Status(await blazor.PostAsync("/catalog", new FormUrlEncodedContent(new Dictionary<string, string>
                { ["_handler"] = "create-brand", ["Draft.Code"] = "csrf-denied-" + suffix, ["Draft.Name"] = "Denied" })),
                HttpStatusCode.BadRequest, "Catalog SSR mutation requires CSRF");
            var catalogToken = Regex.Match(catalogHtml, "name=\"__RequestVerificationToken\"[^>]*value=\"([^\"]+)\"");
            Check(catalogToken.Success, "Catalog SSR has CSRF token");
            async Task<HttpResponseMessage> SubmitCatalogAsync(string handler, string code, string name, string? categoryId = null, string? brandId = null, string? family = null)
            {
                var values = new Dictionary<string, string> { ["_handler"] = handler, ["Draft.Code"] = code, ["Draft.Name"] = name,
                    ["__RequestVerificationToken"] = WebUtility.HtmlDecode(catalogToken.Groups[1].Value) };
                if (categoryId is not null) values["Draft.CategoryId"] = categoryId;
                if (brandId is not null) values["Draft.BrandId"] = brandId;
                if (family is not null) values["Draft.Family"] = family;
                return await blazor.PostAsync("/catalog", new FormUrlEncodedContent(values));
            }
            var invalidForm = await SubmitCatalogAsync("create-brand", "UPPER CASE", "!!!");
            Status(invalidForm, HttpStatusCode.OK, "Catalog validation re-renders form");
            Check(WebUtility.HtmlDecode(await invalidForm.Content.ReadAsStringAsync()).Contains("Tên hãng phải tạo được mã hợp lệ"), "Catalog validation is inline");
            var ssrCode = "ssr-" + suffix;
            var ssrCreate = await SubmitCatalogAsync("create-brand", ssrCode, "ssr brand " + suffix);
            Status(ssrCreate, HttpStatusCode.Redirect, "Catalog SSR brand creation");
            Status(await SubmitCatalogAsync("create-brand", ssrCode, "SSR BRAND " + suffix), HttpStatusCode.OK, "Catalog SSR duplicate re-renders inline");
            await using (var ssrDb = new SangRentalDbContext(options))
            {
                var createdBrand = await ssrDb.Set<VehicleBrand>().SingleAsync(x => x.Code == "ssr-brand-" + suffix);
                Check(createdBrand.DisplayName == "Ssr brand " + suffix, "Brand name capitalizes first letter");
                Check(await ssrDb.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "VehicleBrand" && x.EntityId == createdBrand.Id
                    && x.ActorReference == createdUsers[0].ToString()), "SSR mutation has authenticated audit actor");
                Status(await SubmitCatalogAsync("create-category", ssrCode, "SSR Category " + suffix, family: "Motorcycle"), HttpStatusCode.Redirect, "Catalog SSR category creation");
                var ssrCategory = await ssrDb.Set<VehicleCategory>().SingleAsync(x => x.Code == "ssr-category-" + suffix);
                Status(await SubmitCatalogAsync("create-model", ssrCode, "SSR Model", ssrCategory.Id.ToString(), createdBrand.Id.ToString()), HttpStatusCode.Redirect, "Catalog SSR model creation");
                Check(await ssrDb.Set<VehicleModel>().AnyAsync(x => x.Code == ssrCode && x.Status == "Paused"), "SSR model remains unpublished");
                Status(await SubmitCatalogAsync("create-model", "missing-" + suffix, "Missing parent", Guid.NewGuid().ToString(), createdBrand.Id.ToString()), HttpStatusCode.OK, "Missing parent re-renders form");
                Check(!await ssrDb.Set<VehicleModel>().AnyAsync(x => x.Code == "missing-" + suffix), "Invalid parent does not create model");
            }
            var createdPage = await blazor.GetStringAsync("/catalog");
            Check(createdPage.Contains(ssrCode), "Catalog displays persisted SSR records");
            using var sharedApiClient = Client(factory);
            sharedApiClient.DefaultRequestHeaders.Add("Cookie", formLogin.Headers.GetValues("Set-Cookie")
                .Single(v => v.StartsWith("__Host-SangRental.Admin=")).Split(';')[0]);
            Status(await sharedApiClient.GetAsync("/api/admin/fleet/vehicles"), HttpStatusCode.OK, "Blazor cookie accepted by API");
            using var sharedAdminClient = adminFactory.CreateClient(new WebApplicationFactoryClientOptions
                { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
            sharedAdminClient.DefaultRequestHeaders.Add("Cookie", copiedCookie);
            Status(await sharedAdminClient.GetAsync("/auth/session"), HttpStatusCode.NoContent, "API cookie accepted by Blazor");
#endif
            step = "administrator login and catalog creation";
            var category = await CreateAsync(admin, "/api/admin/catalog/categories", new { vehicleFamilyCode = "Motorcycle", nameVi = "Loại kiểm thử " + suffix, isActive = true });
            await using (var categoryDb = new SangRentalDbContext(options))
            {
                var saved = await categoryDb.Set<VehicleCategory>().SingleAsync(x => x.Id == category);
                Check(saved.Code == "loai-kiem-thu-" + suffix, "Category code generated by backend");
                Check(await categoryDb.Set<VehicleCategoryTranslation>().AnyAsync(x => x.VehicleCategoryId == category && x.Locale == "vi" && x.Slug == saved.Code), "Category slug matches generated code");
            }
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/catalog/categories", new { code = "client-override", vehicleFamilyCode = "Motorcycle", nameVi = "LOAI KIEM THU " + suffix }), HttpStatusCode.Conflict, "Duplicate generated category code rejected");
            var brand = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "Integration Test " + suffix });
            await using (var brandDb = new SangRentalDbContext(options))
                Check(await brandDb.Set<VehicleBrand>().AnyAsync(x => x.Id == brand && x.Code == "integration-test-" + suffix), "Brand code generated by backend");
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/catalog/brands", new { displayName = "integration test " + suffix }),
                HttpStatusCode.Conflict, "Brand name is unique ignoring case");
            var deleteBrand = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "Delete Brand " + suffix });
            string deleteVersion;
            await using (var deleteDb = new SangRentalDbContext(options))
                deleteVersion = Convert.ToBase64String((await deleteDb.Set<VehicleBrand>().SingleAsync(x => x.Id == deleteBrand)).RowVersion);
            var deletePath = $"/api/admin/catalog/brands/{deleteBrand}";
            Status(await SendAsync(admin, HttpMethod.Delete, deletePath, null), HttpStatusCode.PreconditionRequired, "Brand delete requires version");
            Status(await SendAsync(admin, HttpMethod.Delete, deletePath, null, Convert.ToBase64String(new byte[8])), HttpStatusCode.PreconditionFailed, "Brand delete rejects stale version");
            Status(await admin.SendAsync(new HttpRequestMessage(HttpMethod.Delete, deletePath)), HttpStatusCode.BadRequest, "Brand delete requires CSRF");
            Status(await SendAsync(admin, HttpMethod.Delete, deletePath, null, deleteVersion), HttpStatusCode.NoContent, "Brand delete succeeds");
            await using (var deletedDb = new SangRentalDbContext(options))
            {
                Check(!await deletedDb.Set<VehicleBrand>().AnyAsync(x => x.Id == deleteBrand), "Brand deleted from database");
                Check(await deletedDb.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "VehicleBrand" && x.EntityId == deleteBrand && x.ActionCode == "Deleted"), "Brand delete audited");
            }
            Status(await SendAsync(admin, HttpMethod.Delete, deletePath, null, deleteVersion), HttpStatusCode.NotFound, "Brand delete replay does not delete again");
            var retiredBrandId = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "Restore Brand " + suffix });
            await using (var retiredDb = new SangRentalDbContext(options))
            {
                var retiredBrand = await retiredDb.Set<VehicleBrand>().SingleAsync(x => x.Id == retiredBrandId);
                retiredBrand.LifecycleStatus = "Retired";
                retiredBrand.RetiredAtUtc = DateTime.UtcNow;
                retiredBrand.RetirementReason = "Integration test";
                await retiredDb.SaveChangesAsync();
            }
            var restoredBrandId = await CreateAsync(admin, "/api/admin/catalog/brands", new { displayName = "restore brand " + suffix });
            Check(restoredBrandId == retiredBrandId, "Creating a retired brand restores its existing ID");
            await using (var restoredDb = new SangRentalDbContext(options))
            {
                var restoredBrand = await restoredDb.Set<VehicleBrand>().SingleAsync(x => x.Id == retiredBrandId);
                Check(restoredBrand.LifecycleStatus == "Active" && restoredBrand.RetiredAtUtc is null && restoredBrand.RetirementReason is null,
                    "Restored brand is active and retirement metadata is cleared");
                Check(await restoredDb.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "VehicleBrand" && x.EntityId == retiredBrandId && x.ActionCode == "Restored"),
                    "Restoring a brand records an audit event");
            }
            var model = await CreateAsync(admin, "/api/admin/catalog/models", new { categoryId = category, brandId = brand, code = "test-" + suffix, commercialName = "Integration Test", isActive = true });
            string usedBrandVersion;
            await using (var usedBrandDb = new SangRentalDbContext(options))
                usedBrandVersion = Convert.ToBase64String((await usedBrandDb.Set<VehicleBrand>().SingleAsync(x => x.Id == brand)).RowVersion);
            Status(await SendAsync(admin, HttpMethod.Delete, $"/api/admin/catalog/brands/{brand}", null, usedBrandVersion), HttpStatusCode.Conflict, "Brand linked to model cannot be deleted");
#if !LEGACY_BLAZOR
            HttpClient blazor = null!;
#endif
            step = "fleet lifecycle API and SSR";
            await VerifyLifecycleAsync(admin, anonymous, blazor, options, model, suffix, createdUsers[0]);
            step = "vehicle profile and registration history";
            await VerifyProfileRegistrationAsync(admin, blazor, options, model, suffix, createdUsers[0]);
            step = "catalog media upload/cache/SSR";
            await VerifyCatalogMediaAsync(admin, anonymous, blazor, factory.Services, options, model, suffix);
#if LEGACY_BLAZOR
            step = "fleet SSR workflows";
            using var fleetAnonymous = adminFactory.CreateClient(new WebApplicationFactoryClientOptions
                { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
            Status(await fleetAnonymous.GetAsync("/fleet"), HttpStatusCode.Redirect, "Fleet SSR requires login");
            Status(await blazor.PostAsync("/fleet", new FormUrlEncodedContent(new Dictionary<string, string>
                { ["_handler"] = "fleet-vehicle", ["Input.AssetCode"] = "DENIED-" + suffix })), HttpStatusCode.BadRequest, "Fleet SSR requires CSRF");
            var invalidVehicle = await SubmitSsrAsync(blazor, "/fleet", "fleet-vehicle", new() { ["Input.AssetCode"] = "Invalid" });
            Status(invalidVehicle, HttpStatusCode.OK, "Fleet invalid input re-renders");
            Check(WebUtility.HtmlDecode(await invalidVehicle.Content.ReadAsStringAsync()).Contains("ID mẫu xe phải lớn hơn 0."), "Fleet model validation inline");
            var draftCreate = await SubmitSsrAsync(blazor, "/fleet", "fleet-vehicle", new()
                { ["Input.ModelId"] = model.ToString(), ["Input.AssetCode"] = "SSR-DRAFT-" + suffix });
            Status(draftCreate, HttpStatusCode.Redirect, "SSR draft vehicle creation");
            var readyCreate = await SubmitSsrAsync(blazor, "/fleet", "fleet-vehicle", new()
                { ["Input.ModelId"] = model.ToString(), ["Input.AssetCode"] = "SSR-READY-" + suffix, ["Input.ConfirmInitialInspection"] = "true" });
            Status(readyCreate, HttpStatusCode.Redirect, "SSR inspected Ready vehicle creation");
            var readyPath = readyCreate.Headers.Location!.ToString();
            var readyId = Guid.Parse(readyPath.Split('/').Last());
            Check(!(await blazor.GetStringAsync(draftCreate.Headers.Location!.ToString())).Contains("fleet-schedule"), "Draft vehicle has no schedule form");
            var invalidInterval = await SubmitSsrAsync(blazor, readyPath, "fleet-schedule", new()
                { ["Input.StartLocal"] = "2026-11-11T10:00", ["Input.EndLocal"] = "2026-11-11T09:00", ["Input.Reason"] = "Invalid interval" });
            Check(WebUtility.HtmlDecode(await invalidInterval.Content.ReadAsStringAsync()).Contains("Giờ kết thúc phải sau giờ bắt đầu."), "SSR reversed interval rejected inline");
            await using (var uiDb = new SangRentalDbContext(options))
            {
                Check(await uiDb.Set<PhysicalVehicle>().AnyAsync(x => x.AssetCode == "SSR-DRAFT-" + suffix && x.RecordLifecycle == "Draft" && x.OperationalStatus == "PendingInspection"), "SSR unchecked readiness stays draft");
                Check(await uiDb.Set<VehicleInspection>().AnyAsync(x => x.PhysicalVehicleId == readyId && x.InspectionTypeCode == "InitialReadiness"), "SSR Ready has inspection evidence");
            }
            var duplicateVehicle = await SubmitSsrAsync(blazor, "/fleet", "fleet-vehicle", new()
                { ["Input.ModelId"] = model.ToString(), ["Input.AssetCode"] = "SSR-READY-" + suffix });
            Check(WebUtility.HtmlDecode(await duplicateVehicle.Content.ReadAsStringAsync()).Contains("Mã tài sản đã tồn tại."), "Duplicate asset is inline");
            var vietnamNow = DateTime.UtcNow.AddHours(7).AddMinutes(-1).ToString("yyyy-MM-ddTHH:mm");
            var schedule = await SubmitSsrAsync(blazor, readyPath, "fleet-schedule", new()
                { ["Input.StartLocal"] = vietnamNow, ["Input.Reason"] = "SSR maintenance" });
            Status(schedule, HttpStatusCode.Redirect, "SSR maintenance scheduled");
            var maintenancePath = schedule.Headers.Location!.ToString();
            var uiEpisodeId = Guid.Parse(maintenancePath.Split('/').Last());
            var overlapForm = await SubmitSsrAsync(blazor, readyPath, "fleet-schedule", new()
                { ["Input.StartLocal"] = vietnamNow, ["Input.Reason"] = "SSR overlap" });
            Check(WebUtility.HtmlDecode(await overlapForm.Content.ReadAsStringAsync()).Contains("Lịch bảo trì trùng"), "SSR maintenance overlap blocked inline");
            await using (var uiDb = new SangRentalDbContext(options))
            {
                var uiEpisode = await uiDb.Set<MaintenanceEpisode>().AsNoTracking().SingleAsync(x => x.Id == uiEpisodeId);
                Check(Math.Abs((uiEpisode.ScheduledStartUtc - DateTime.UtcNow).TotalMinutes) < 3, "Vietnam local input converts to UTC");
                var earlyComplete = await SubmitSsrAsync(blazor, maintenancePath, "fleet-complete", new()
                    { ["Input.RowVersion"] = Convert.ToBase64String(uiEpisode.RowVersion), ["Input.ConfirmReview"] = "true" });
                Check(WebUtility.HtmlDecode(await earlyComplete.Content.ReadAsStringAsync()).Contains("Checklist chưa đầy đủ"), "SSR release requires complete checklist");
                Status(await SubmitSsrAsync(blazor, maintenancePath, "fleet-add-task", new() { ["Input.Title"] = "SSR inspection" }), HttpStatusCode.Redirect, "SSR checklist item added");
                var uiTask = await uiDb.Set<MaintenanceChecklistItem>().AsNoTracking().SingleAsync(x => x.MaintenanceEpisodeId == uiEpisodeId);
                var version = Convert.ToBase64String(uiTask.RowVersion);
                var malformedVersion = await SubmitSsrAsync(blazor, maintenancePath, $"fleet-task-{uiTask.Id}", new()
                    { ["Input.Status"] = "Completed", ["Input.RowVersion"] = "not-base64" });
                Check(WebUtility.HtmlDecode(await malformedVersion.Content.ReadAsStringAsync()).Contains("Thiếu phiên bản dữ liệu"), "SSR malformed version rejected inline");
                var noVersion = await SubmitSsrAsync(blazor, maintenancePath, $"fleet-task-{uiTask.Id}", new() { ["Input.Status"] = "Completed" });
                Check(WebUtility.HtmlDecode(await noVersion.Content.ReadAsStringAsync()).Contains("Thiếu phiên bản dữ liệu"), "SSR checklist needs version");
                var skipWithoutReason = await SubmitSsrAsync(blazor, maintenancePath, $"fleet-task-{uiTask.Id}", new()
                    { ["Input.Status"] = "Skipped", ["Input.RowVersion"] = version });
                Check(WebUtility.HtmlDecode(await skipWithoutReason.Content.ReadAsStringAsync()).Contains("Vui lòng nhập lý do bỏ qua."), "SSR skipped item needs reason");
                Status(await SubmitSsrAsync(blazor, maintenancePath, $"fleet-task-{uiTask.Id}", new()
                    { ["Input.Status"] = "Completed", ["Input.Note"] = "Passed", ["Input.RowVersion"] = version }), HttpStatusCode.Redirect, "SSR task completed");
                var stale = await SubmitSsrAsync(blazor, maintenancePath, $"fleet-task-{uiTask.Id}", new()
                    { ["Input.Status"] = "Skipped", ["Input.SkipReason"] = "Stale request", ["Input.RowVersion"] = version });
                Check(WebUtility.HtmlDecode(await stale.Content.ReadAsStringAsync()).Contains("Dữ liệu đã thay đổi."), "SSR stale task version rejected");
                var confirmMissing = await SubmitSsrAsync(blazor, maintenancePath, "fleet-complete", new() { ["Input.RowVersion"] = Convert.ToBase64String(uiEpisode.RowVersion) });
                Check(WebUtility.HtmlDecode(await confirmMissing.Content.ReadAsStringAsync()).Contains("Cần xác nhận kiểm tra xe"), "SSR release requires explicit inspection confirmation");
                Status(await SubmitSsrAsync(blazor, maintenancePath, "fleet-complete", new()
                    { ["Input.RowVersion"] = Convert.ToBase64String(uiEpisode.RowVersion), ["Input.ConfirmReview"] = "true" }), HttpStatusCode.Redirect, "SSR maintenance release");
                Check(await uiDb.Set<PhysicalVehicle>().AnyAsync(x => x.Id == readyId && x.OperationalStatus == "Ready"), "SSR release persisted Ready");
                Check(await uiDb.Set<MaintenanceEpisode>().AnyAsync(x => x.Id == uiEpisodeId && x.StatusCode == "Completed" && x.ReleaseInspectionId != null), "SSR release persisted inspection and end state");
            }
            Check(!(await blazor.GetStringAsync(maintenancePath)).Contains("fleet-complete"), "Completed maintenance has no release form");
#endif
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/catalog/brands", new { code = "client-override", displayName = "Integratíon Test " + suffix }),
                HttpStatusCode.Conflict, "Duplicate business key rejected");
            Status(await SendAsync(admin, HttpMethod.Post, "/api/admin/catalog/brands", new { displayName = "!!!" }),
                HttpStatusCode.BadRequest, "Invalid canonical code rejected");
            var vehicle = await CreateAsync(admin, "/api/admin/fleet/vehicles", new { modelId = model, assetCode = "TEST-" + suffix, confirmInitialInspection = true });
            await using (var db = new SangRentalDbContext(options))
            {
                Check(await db.Set<VehicleInspection>().AnyAsync(i => i.PhysicalVehicleId == vehicle && i.ResultCode == "Passed"), "Ready inspection persisted");
                var actor = await db.Set<CatalogFleetAuditEvent>().Where(a => a.EntityType == "PhysicalVehicle" && a.EntityId == vehicle)
                    .Select(a => a.ActorReference).FirstAsync();
                Check(actor == createdUsers[0].ToString(), "Trusted actor persisted");
            }
            step = "maintenance HTTP concurrency";
            var start = DateTime.UtcNow.AddMinutes(-1);
            var episode = await CreateAsync(admin, $"/api/admin/fleet/vehicles/{vehicle}/maintenance", new { scheduledStartUtc = start, reason = "Integration Test" });
            Status(await SendAsync(admin, HttpMethod.Post, $"/api/admin/fleet/vehicles/{vehicle}/maintenance", new { scheduledStartUtc = start, reason = "Overlap" }),
                HttpStatusCode.Conflict, "Maintenance overlap rejected");
            var task = await CreateAsync(admin, $"/api/admin/fleet/maintenance/{episode}/tasks", new { customTitleVi = "Kiểm tra thử" });
            var taskRows = await admin.GetFromJsonAsync<List<MaintenanceTaskSummary>>($"/api/admin/fleet/maintenance/{episode}/tasks");
            var oldVersion = taskRows!.Single(x => x.Id == task).RowVersion;
            Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/fleet/tasks/{task}", new { status = "Completed" }),
                HttpStatusCode.PreconditionRequired, "If-Match required");
            Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/fleet/tasks/{task}", new { status = "Completed" }, oldVersion),
                HttpStatusCode.NoContent, "Checklist update with correct version");
            Status(await SendAsync(admin, HttpMethod.Put, $"/api/admin/fleet/tasks/{task}", new { status = "Skipped" }, oldVersion),
                HttpStatusCode.PreconditionFailed, "Stale version denied");
            var episodes = await admin.GetFromJsonAsync<List<MaintenanceSummary>>($"/api/admin/fleet/vehicles/{vehicle}/maintenance");
            var episodeVersion = episodes!.Single(x => x.Id == episode).RowVersion;
            Status(await SendAsync(admin, HttpMethod.Post, $"/api/admin/fleet/maintenance/{episode}/complete", null, episodeVersion),
                HttpStatusCode.NoContent, "Maintenance completed");
            Status(await SendAsync(admin, HttpMethod.Post, $"/api/admin/fleet/maintenance/{episode}/complete", null, episodeVersion),
                HttpStatusCode.Conflict, "Duplicate completion rejected");

            step = "concurrent maintenance requests";
            var raceVehicle = await CreateAsync(admin, "/api/admin/fleet/vehicles", new
                { modelId = model, assetCode = "RACE-" + suffix, confirmInitialInspection = true });
            var racePath = $"/api/admin/fleet/vehicles/{raceVehicle}/maintenance";
            var concurrent = await Task.WhenAll(
                SendAsync(admin, HttpMethod.Post, racePath, new { scheduledStartUtc = start, reason = "Race A" }),
                SendAsync(admin, HttpMethod.Post, racePath, new { scheduledStartUtc = start, reason = "Race B" }));
            Check(concurrent.Count(r => r.StatusCode == HttpStatusCode.Created) == 1
                && concurrent.Count(r => r.StatusCode == HttpStatusCode.Conflict) == 1, "Only one concurrent maintenance create succeeds");
            var raceEpisode = (await concurrent.Single(r => r.StatusCode == HttpStatusCode.Created)
                .Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
            var raceTask = await CreateAsync(admin, $"/api/admin/fleet/maintenance/{raceEpisode}/tasks", new { customTitleVi = "Race task" });
            var raceTasks = await admin.GetFromJsonAsync<List<MaintenanceTaskSummary>>($"/api/admin/fleet/maintenance/{raceEpisode}/tasks");
            var raceVersion = raceTasks!.Single(x => x.Id == raceTask).RowVersion;
            var taskRace = await Task.WhenAll(
                SendAsync(admin, HttpMethod.Put, $"/api/admin/fleet/tasks/{raceTask}", new { status = "Completed" }, raceVersion),
                SendAsync(admin, HttpMethod.Put, $"/api/admin/fleet/tasks/{raceTask}", new { status = "Completed" }, raceVersion));
            Check(taskRace.Count(r => r.StatusCode == HttpStatusCode.NoContent) == 1
                && taskRace.Count(r => r.StatusCode == HttpStatusCode.PreconditionFailed) == 1, "Only one concurrent checklist update succeeds");
            var raceEpisodes = await admin.GetFromJsonAsync<List<MaintenanceSummary>>(racePath);
            var raceEpisodeVersion = raceEpisodes!.Single(x => x.Id == raceEpisode).RowVersion;
            var completeRace = await Task.WhenAll(
                SendAsync(admin, HttpMethod.Post, $"/api/admin/fleet/maintenance/{raceEpisode}/complete", null, raceEpisodeVersion),
                SendAsync(admin, HttpMethod.Post, $"/api/admin/fleet/maintenance/{raceEpisode}/complete", null, raceEpisodeVersion));
            Check(completeRace.Count(r => r.StatusCode == HttpStatusCode.NoContent) == 1
                && completeRace.Count(r => r.StatusCode == HttpStatusCode.Conflict) == 1, "Only one concurrent maintenance release succeeds");
            var overdueVehicle = await CreateAsync(admin, "/api/admin/fleet/vehicles", new
                { modelId = model, assetCode = "OVERDUE-" + suffix, confirmInitialInspection = true });
            var overduePath = $"/api/admin/fleet/vehicles/{overdueVehicle}/maintenance";
            await CreateAsync(admin, overduePath, new { scheduledStartUtc = DateTime.UtcNow.AddHours(-3),
                scheduledEndUtc = DateTime.UtcNow.AddHours(-2), reason = "Unreleased overdue maintenance" });
            Status(await SendAsync(admin, HttpMethod.Post, overduePath, new { scheduledStartUtc = DateTime.UtcNow, reason = "Must remain blocked" }),
                HttpStatusCode.Conflict, "Overdue unreleased maintenance still blocks new interval");
            await using (var db = new SangRentalDbContext(options))
            {
                var history = await db.Set<VehicleInspection>().FirstAsync(i => i.PhysicalVehicleId == vehicle);
                history.Findings = "Tampered";
                await ExpectAsync<InvalidOperationException>(() => db.SaveChangesAsync());
            }

            step = "role and permission revocation";
            using var staff = Client(factory);
            Status(await LoginAsync(staff, staffName, password), HttpStatusCode.NoContent, "Staff can authenticate");
            Status(await SendAsync(staff, HttpMethod.Post, $"/api/admin/catalog/models/{model}/images", null), HttpStatusCode.Forbidden, "Staff cannot upload catalog images");
            Status(await staff.GetAsync($"/api/admin/catalog/models/{model}/images"), HttpStatusCode.Forbidden, "Staff cannot list catalog images");
            foreach (var action in new[] { "activate", "retire", "restore" })
                Status(await SendAsync(staff, HttpMethod.Post, $"/api/admin/fleet/vehicles/{vehicle}/{action}",
                    new { reason = "Denied", confirmInspection = true }, Convert.ToBase64String(new byte[8])),
                    HttpStatusCode.Forbidden, "Staff cannot " + action);
            Status(await SendAsync(staff, HttpMethod.Put, $"/api/admin/fleet/vehicles/{vehicle}/profile",
                new { modelId = model, reason = "Denied" }, Convert.ToBase64String(new byte[8])), HttpStatusCode.Forbidden, "Staff cannot edit profile");
            Status(await SendAsync(staff, HttpMethod.Post, $"/api/admin/fleet/vehicles/{vehicle}/registrations",
                new { jurisdictionCode = "VN", plate = "DENIED", reason = "Denied" }, Convert.ToBase64String(new byte[8])), HttpStatusCode.Forbidden, "Staff cannot change plate");
            Status(await staff.GetAsync("/api/admin/fleet/vehicles"), HttpStatusCode.Forbidden, "Staff cannot read fleet");
#if LEGACY_BLAZOR
            using var staffBlazor = adminFactory.CreateClient(new WebApplicationFactoryClientOptions
                { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
            using var staffCookieClient = Client(factory);
            var staffLogin = await LoginAsync(staffCookieClient, staffName, password);
            staffBlazor.DefaultRequestHeaders.Add("Cookie", staffLogin.Headers.GetValues("Set-Cookie")
                .Single(v => v.StartsWith("__Host-SangRental.Admin=")).Split(';')[0]);
            Status(await staffBlazor.GetAsync("/catalog"), HttpStatusCode.Redirect, "Staff cannot access Catalog SSR");
            Status(await staffBlazor.GetAsync("/fleet"), HttpStatusCode.Redirect, "Staff cannot access Fleet SSR");
            Status(await staffBlazor.GetAsync(maintenancePath), HttpStatusCode.Redirect, "Staff cannot access maintenance SSR");
#endif
            Status(await SendAsync(staff, HttpMethod.Post, "/api/admin/catalog/brands", new { code = "denied-" + suffix, displayName = "Denied" }),
                HttpStatusCode.Forbidden, "Staff cannot mutate catalog");
            Status(await SendAsync(staff, HttpMethod.Delete, $"/api/admin/catalog/brands/{brand}", null, usedBrandVersion), HttpStatusCode.Forbidden, "Staff cannot delete brands");
            using var manager = Client(factory);
            Status(await LoginAsync(manager, managerName, password), HttpStatusCode.NoContent, "Manager can authenticate");
            Status(await manager.GetAsync("/api/admin/fleet/vehicles"), HttpStatusCode.Forbidden, "Manager requires explicit permission");
            using (var scope = factory.Services.CreateScope())
            {
                var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
                var user = (await users.FindByNameAsync(managerName))!;
                Success(await users.AddClaimAsync(user, new Claim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageFleet)));
            }
            Status(await manager.GetAsync("/api/admin/fleet/vehicles"), HttpStatusCode.OK, "Permission changes read from database");
            Status(await SendAsync(manager, HttpMethod.Post, $"/api/admin/catalog/models/{model}/images", null), HttpStatusCode.Forbidden, "Fleet permission cannot upload catalog images");
            foreach (var action in new[] { "activate", "retire", "restore", "registrations" })
                Status(await SendAsync(manager, HttpMethod.Post, $"/api/admin/fleet/vehicles/{vehicle}/{action}",
                    new { reason = "Manager denied", confirmInspection = true, jurisdictionCode = "VN", plate = "DENIED" }, Convert.ToBase64String(new byte[8])),
                    HttpStatusCode.Forbidden, "Fleet permission does not grant Admin action " + action);
            Status(await SendAsync(manager, HttpMethod.Put, $"/api/admin/fleet/vehicles/{vehicle}/profile",
                new { modelId = model, reason = "Manager denied" }, Convert.ToBase64String(new byte[8])), HttpStatusCode.Forbidden, "Manager cannot edit profile");
            using (var scope = factory.Services.CreateScope())
            {
                var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
                var user = (await users.FindByNameAsync(managerName))!;
                Success(await users.RemoveClaimAsync(user, new Claim(AdminIdentityServices.PermissionClaim, AdminIdentityServices.ManageFleet)));
            }
            Status(await manager.GetAsync("/api/admin/fleet/vehicles"), HttpStatusCode.Forbidden, "Revoked permission effective immediately");
            using var copied = Client(factory);
            copied.DefaultRequestHeaders.Add("Cookie", copiedCookie);
            Status(await copied.GetAsync("/auth/session"), HttpStatusCode.OK, "Copied cookie initially valid");
            Status(await SendAsync(admin, HttpMethod.Post, "/auth/logout", null), HttpStatusCode.NoContent, "Logout revokes sessions");
            Status(await copied.GetAsync("/auth/session"), HttpStatusCode.Unauthorized, "Copied cookie rejected after logout");
#if LEGACY_BLAZOR
            Status(await blazor.GetAsync("/auth/session"), HttpStatusCode.Unauthorized, "API logout also revokes Blazor session");
#endif
            using (var scope = factory.Services.CreateScope())
            {
                var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
                var user = (await users.FindByNameAsync(staffName))!;
                user.IsActive = false;
                Success(await users.UpdateAsync(user));
            }
            Status(await staff.GetAsync("/auth/session"), HttpStatusCode.Unauthorized, "Disabled user loses session");

            step = "lockout and rate limit";
            await using var lockoutFactory = CreateFactory(connection.ConnectionString);
            using var lockedClient = Client(lockoutFactory);
            for (var i = 0; i < 5; i++)
                Status(await LoginAsync(lockedClient, managerName, "Wrong!9" + Guid.NewGuid()), HttpStatusCode.Unauthorized, "Wrong password rejected");
            Status(await LoginAsync(lockedClient, managerName, password), HttpStatusCode.Unauthorized, "Locked account cannot sign in");
            for (var i = 0; i < 4; i++) await LoginAsync(lockedClient, "", "");
            Status(await LoginAsync(lockedClient, "", ""), HttpStatusCode.TooManyRequests, "Login endpoint rate limited");
            step = "verify database boundaries";
            var development = new SqlConnectionStringBuilder(connection.ConnectionString) { InitialCatalog = "SangRentalDb" };
            await using (var developmentConnection = new SqlConnection(development.ConnectionString))
            {
                await developmentConnection.OpenAsync();
                await using var command = developmentConnection.CreateCommand();
                command.CommandText = "SELECT COUNT(*) FROM sys.tables WHERE SCHEMA_NAME(schema_id) = 'sangrental'; " +
                    "SELECT COUNT(*) FROM sys.tables WHERE SCHEMA_NAME(schema_id) = 'identity'; " +
                    "SELECT COUNT(*) FROM dbo.__EFMigrationsHistory;";
                await using var reader = await command.ExecuteReaderAsync();
                await reader.ReadAsync();
                Check(reader.GetInt32(0) == 16, "Development still has 16 catalog tables");
                await reader.NextResultAsync(); await reader.ReadAsync();
                Check(reader.GetInt32(0) == 0, "Identity migration was not applied to Development");
                await reader.NextResultAsync(); await reader.ReadAsync();
                Check(reader.GetInt32(0) == 2, "Development still has only the two approved migrations");
            }
            Console.WriteLine($"PASS: {checks} Identity/API SQL integration checks on SangRentalAdminNextTest_20261206 only.");
        }
        finally
        {
            // Keep test records/audit for inspection; disable generated accounts and revoke their sessions.
            using var scope = factory.Services.CreateScope();
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            foreach (var id in createdUsers)
            {
                var user = await users.FindByIdAsync(id.ToString());
                if (user is null) continue;
                user.IsActive = false;
                Success(await users.UpdateAsync(user));
                Success(await users.UpdateSecurityStampAsync(user));
            }
        }
    }

    private static WebApplicationFactory<ApiEntryPoint> CreateFactory(string connection) =>
        new WebApplicationFactory<ApiEntryPoint>().WithWebHostBuilder(builder =>
        {
            builder.UseContentRoot(Path.GetFullPath("backend/SangRental.Api"));
            builder.UseEnvironment("Development");
            ConfigureTestServices(builder, connection);
        });
    private static void ConfigureTestServices(IWebHostBuilder builder, string connection)
    {
        builder.UseSetting("Logging:LogLevel:Default", "None");
        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<SangRentalDbContext>>();
            services.AddDbContext<SangRentalDbContext>(options => options.UseSqlServer(connection));
            var protection = services.AddDataProtection().PersistKeysToFileSystem(TestKeys);
            if (OperatingSystem.IsWindows()) protection.ProtectKeysWithDpapi();
        });
    }
    private static HttpClient Client(WebApplicationFactory<ApiEntryPoint> factory) => factory.CreateClient(
        new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
    private static async Task<HttpResponseMessage> SubmitSsrAsync(HttpClient client, string path, string handler, Dictionary<string, string> values)
    {
        var html = await client.GetStringAsync(path);
        var token = Regex.Match(html, "name=\"__RequestVerificationToken\"[^>]*value=\"([^\"]+)\"");
        if (!token.Success) throw new CheckFailedException("SSR form lacks antiforgery token");
        values["__RequestVerificationToken"] = WebUtility.HtmlDecode(token.Groups[1].Value);
        values["_handler"] = handler;
        return await client.PostAsync(path, new FormUrlEncodedContent(values));
    }
    private static async Task<HttpResponseMessage> LoginAsync(HttpClient client, string username, string password) =>
        await SendAsync(client, HttpMethod.Post, "/auth/login", new { username, password });
    private static async Task<HttpResponseMessage> SendAsync(HttpClient client, HttpMethod method, string path, object? body, string? version = null)
    {
        var csrf = await client.GetFromJsonAsync<JsonElement>("/auth/csrf");
        using var request = new HttpRequestMessage(method, path);
        request.Headers.Add("X-CSRF-TOKEN", csrf.GetProperty("requestToken").GetString());
        if (version is not null) request.Headers.Add("If-Match", '"' + version + '"');
        if (body is not null) request.Content = JsonContent.Create(body);
        return await client.SendAsync(request);
    }
    private static async Task<Guid> CreateAsync(HttpClient client, string path, object body)
    {
        using var response = await SendAsync(client, HttpMethod.Post, path, body);
        Status(response, HttpStatusCode.Created, "Created " + path);
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
    }
    private static async Task<Guid> CreateUserAsync(UserManager<AdminUser> users, string name, string password, string role)
    {
        var user = new AdminUser { Id = Guid.NewGuid(), UserName = name, IsActive = true };
        Success(await users.CreateAsync(user, password));
        Success(await users.AddToRoleAsync(user, role));
        return user.Id;
    }
    private static void Success(IdentityResult result) { if (!result.Succeeded) throw new InvalidOperationException("Identity setup failed."); }
    private static void Check(bool value, string message) { if (!value) throw new CheckFailedException(message); checks++; }
    private static void Status(HttpResponseMessage response, HttpStatusCode status, string message) =>
        Check(response.StatusCode == status, message + ": unexpected HTTP status " + (int)response.StatusCode);
    private static async Task ExpectAsync<T>(Func<Task> action) where T : Exception
    {
        try { await action(); }
        catch (T) { checks++; return; }
        throw new InvalidOperationException("Expected rejection did not occur.");
    }
}

internal sealed class CheckFailedException(string message) : Exception(message);

