using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyPagePermissionSqlAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource is not ("localhost,1436" or "127.0.0.1,1436" or "tcp:127.0.0.1,1436")) throw new InvalidOperationException("Unexpected database host");
        connection.DataSource = "tcp:127.0.0.1,1436"; connection.InitialCatalog = "sangtest";
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using (var check = new SangRentalDbContext(options))
        {
            await check.Database.OpenConnectionAsync();
            if (check.Database.GetDbConnection().Database != "sangtest" || (await check.Database.GetPendingMigrationsAsync()).Any())
                throw new InvalidOperationException("Unexpected database or pending migrations");
        }
        var suffix = Guid.NewGuid().ToString("N")[..12];
        var categoryName = "permcat" + suffix; var brandName = "permbrand" + suffix;
        var modelCode = "permmodel" + suffix; var assetCode = "permvehicle" + suffix;
        var voucherCode = ("perm" + suffix).ToUpperInvariant();
        Guid categoryId = Guid.Empty, brandId = Guid.Empty, modelId = Guid.Empty, vehicleId = Guid.Empty;
        await using var baseApp = CreateFactory(connection.ConnectionString);
        await using var app = baseApp.WithWebHostBuilder(builder => builder.ConfigureServices(services =>
            services.AddAuthentication(o => { o.DefaultAuthenticateScheme = "SqlPage"; o.DefaultChallengeScheme = "SqlPage"; })
                .AddScheme<AuthenticationSchemeOptions, PageGuardHandler>("SqlPage", _ => { })));
        HttpClient Page(string role, string permission)
        {
            var client = Client(app); client.DefaultRequestHeaders.Add("X-Test-Role", role);
            client.DefaultRequestHeaders.Add("X-Test-Permission", permission); return client;
        }
        using var categories = Page("Staff", AdminIdentityServices.ManageCategories);
        using var categoriesManager = Page("Manager", AdminIdentityServices.ManageCategories);
        using var brands = Page("Manager", AdminIdentityServices.ManageBrands);
        using var models = Page("Staff", AdminIdentityServices.ManageModels);
        using var fleet = Page("Manager", AdminIdentityServices.ManageFleetPage);
        using var vouchers = Page("Staff", AdminIdentityServices.ManageVouchers);
        using var vouchersManager = Page("Manager", AdminIdentityServices.ManageVouchers);
        try
        {
            categoryId = await CreateAsync(categories, "/api/admin/catalog/categories", new { vehicleFamilyCode = "Motorcycle", nameVi = categoryName, isActive = true });
            brandId = await CreateAsync(brands, "/api/admin/catalog/brands", new { displayName = brandName });
            using (var denied = await SendAsync(categories, HttpMethod.Post, "/api/admin/catalog/brands", new { displayName = "forbidden" + suffix }))
                Check(denied.StatusCode == HttpStatusCode.Forbidden, "Category grant cannot create brand");
            modelId = await CreateAsync(models, "/api/admin/catalog/models", new { categoryId, brandId, code = modelCode, commercialName = modelCode, isActive = true });
            vehicleId = await CreateAsync(fleet, "/api/admin/fleet/vehicles", new { modelId, assetCode, vin = (string?)null, confirmInitialInspection = false });
            await using (var db = new SangRentalDbContext(options))
            {
                var modelVersion = Convert.ToBase64String((await db.Set<VehicleModel>().AsNoTracking().SingleAsync(x => x.Id == modelId)).RowVersion);
                var vehicleVersion = Convert.ToBase64String((await db.Set<PhysicalVehicle>().AsNoTracking().SingleAsync(x => x.Id == vehicleId)).RowVersion);
                using var price = await SendAsync(models, HttpMethod.Put, $"/api/admin/catalog/management/models/{modelId}/price", new { rate = "123456" }, modelVersion);
                Check(price.StatusCode == HttpStatusCode.NoContent, "Granted staff can change synthetic model price");
                using var profile = await SendAsync(fleet, HttpMethod.Put, $"/api/admin/fleet/vehicles/{vehicleId}/profile", new { modelId, colorName = "Synthetic", manufacturingYear = 2025, vin = (string?)null, reason = "Synthetic test" }, vehicleVersion);
                Check(profile.StatusCode == HttpStatusCode.NoContent, "Granted manager can update synthetic vehicle profile");
                using var staleProfile = await SendAsync(fleet, HttpMethod.Put, $"/api/admin/fleet/vehicles/{vehicleId}/profile", new { modelId, colorName = "Stale", manufacturingYear = 2025, vin = (string?)null, reason = "Synthetic test" }, vehicleVersion);
                Check(staleProfile.StatusCode is HttpStatusCode.Conflict or HttpStatusCode.PreconditionFailed, "Stale vehicle profile update rejected");
            }
            using (var denied = await SendAsync(fleet, HttpMethod.Put, $"/api/admin/catalog/management/models/{modelId}/price", new { rate = "1" }))
                Check(denied.StatusCode == HttpStatusCode.Forbidden, "Fleet grant cannot change model pricing");

            byte[] version;
            await using (var db = new SangRentalDbContext(options)) version = (await db.Set<VehicleCategory>().AsNoTracking().SingleAsync(x => x.Id == categoryId)).RowVersion;
            var encoded = Convert.ToBase64String(version);
            var changes = await Task.WhenAll(
                SendAsync(categories, HttpMethod.Put, $"/api/admin/catalog/categories/{categoryId}/status", new { status = "Paused" }, encoded),
                SendAsync(categoriesManager, HttpMethod.Put, $"/api/admin/catalog/categories/{categoryId}/status", new { status = "Discontinued" }, encoded));
            Check(changes.Count(x => x.StatusCode == HttpStatusCode.NoContent) == 1 && changes.Count(x => x.StatusCode is HttpStatusCode.Conflict or HttpStatusCode.PreconditionFailed) == 1,
                "Staff and manager concurrent category changes enforce row version");
            foreach (var response in changes) response.Dispose();

            var voucher = new { code = voucherCode, groupName = "Synthetic permission test", kind = "Duration", percent = "5", minimumDays = "1", categoryId = (Guid?)null, modelId = (Guid?)null, enabled = true, visible = true, usageLimit = (int?)null };
            var duplicate = await Task.WhenAll(SendAsync(vouchers, HttpMethod.Post, "/api/admin/catalog/management/vouchers", voucher), SendAsync(vouchersManager, HttpMethod.Post, "/api/admin/catalog/management/vouchers", voucher));
            Check(duplicate.Count(x => x.StatusCode == HttpStatusCode.NoContent) == 1 && duplicate.Count(x => x.StatusCode == HttpStatusCode.Conflict) == 1, "Concurrent duplicate voucher creation creates one record");
            foreach (var response in duplicate) response.Dispose();
            await using var verify = new SangRentalDbContext(options);
            Check(await verify.Set<Voucher>().CountAsync(x => x.Code == voucherCode) == 1, "One synthetic voucher exists");
            Check(await verify.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityId == categoryId && x.EntityType == "VehicleCategory"), "Category mutation recorded audit");
            Check(await verify.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityId == vehicleId && x.EntityType == "PhysicalVehicle"), "Vehicle creation recorded audit");
            Console.WriteLine("PASS SQL page permissions for catalog, fleet, voucher, isolation and concurrency.");
        }
        finally
        {
            await using var db = new SangRentalDbContext(options);
            var categoryIds = await db.Set<VehicleCategoryTranslation>().Where(x => x.Locale == "vi" && x.Name == categoryName).Select(x => x.VehicleCategoryId).ToListAsync();
            var brandIds = await db.Set<VehicleBrand>().Where(x => x.DisplayName == brandName).Select(x => x.Id).ToListAsync();
            var modelIds = await db.Set<VehicleModel>().Where(x => x.Code == modelCode).Select(x => x.Id).ToListAsync();
            var vehicleIds = await db.Set<PhysicalVehicle>().Where(x => x.AssetCode == assetCode).Select(x => x.Id).ToListAsync();
            var voucherIds = await db.Set<Voucher>().Where(x => x.Code == voucherCode).Select(x => x.Id).ToListAsync();
            var ids = categoryIds.Concat(brandIds).Concat(modelIds).Concat(vehicleIds).Concat(voucherIds).Distinct().ToArray();
            await db.Set<CatalogFleetAuditEvent>().Where(x => ids.Contains(x.EntityId)).ExecuteDeleteAsync();
            await db.Set<Voucher>().Where(x => voucherIds.Contains(x.Id)).ExecuteDeleteAsync();
            await db.Set<PhysicalVehicle>().Where(x => vehicleIds.Contains(x.Id)).ExecuteDeleteAsync();
            await db.Set<ModelDailyPrice>().Where(x => modelIds.Contains(x.VehicleModelId)).ExecuteDeleteAsync();
            await db.Set<VehicleModel>().Where(x => modelIds.Contains(x.Id)).ExecuteDeleteAsync();
            await db.Set<VehicleCategoryTranslation>().Where(x => categoryIds.Contains(x.VehicleCategoryId)).ExecuteDeleteAsync();
            await db.Set<VehicleCategory>().Where(x => categoryIds.Contains(x.Id)).ExecuteDeleteAsync();
            await db.Set<VehicleBrand>().Where(x => brandIds.Contains(x.Id)).ExecuteDeleteAsync();
            Check(!await db.Set<VehicleModel>().AnyAsync(x => x.Code == modelCode) && !await db.Set<Voucher>().AnyAsync(x => x.Code == voucherCode)
                && !await db.Set<VehicleCategoryTranslation>().AnyAsync(x => x.Name == categoryName) && !await db.Set<VehicleBrand>().AnyAsync(x => x.DisplayName == brandName)
                && !await db.Set<PhysicalVehicle>().AnyAsync(x => x.AssetCode == assetCode), "Synthetic page fixtures removed");
            Console.WriteLine("PASS synthetic page fixture cleanup.");
        }
    }
}
