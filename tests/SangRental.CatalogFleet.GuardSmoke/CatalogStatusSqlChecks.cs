using Microsoft.EntityFrameworkCore;
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Persistence;
using SangRental.Infrastructure.Security;

internal static class CatalogStatusSqlChecks
{
    public static async Task RunAsync(string connectionString)
    {
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connectionString).Options;
        await using var db = new SangRentalDbContext(options);
        if (db.Database.GetDbConnection().Database != LocalTestDatabaseConfiguration.DatabaseName || (await db.Database.GetPendingMigrationsAsync()).Any())
            throw new InvalidOperationException("Use an up-to-date SangRentalAdminNextTest_20261206 only.");
        var suffix = Guid.NewGuid().ToString("N")[..12];
        var actor = new TestActor(new CatalogFleetActor("status-test", true, true, true, true));
        var service = new CatalogFleetCommandService(db, actor, TimeProvider.System);
        var category = new VehicleCategory { Code = "status-" + suffix, VehicleFamilyCode = "Motorcycle", Status = CatalogStatus.Active, CreatedByReference = "status-test" };
        var brand = new VehicleBrand { Code = "status-" + suffix, DisplayName = "Test", CreatedByReference = "status-test" };
        db.AddRange(category, brand);
        await db.SaveChangesAsync();
        var first = new VehicleModel { VehicleCategoryId = category.Id, VehicleBrandId = brand.Id, Code = "first-" + suffix, CommercialName = "First", Status = CatalogStatus.Active, CreatedByReference = "status-test" };
        var second = new VehicleModel { VehicleCategoryId = category.Id, VehicleBrandId = brand.Id, Code = "second-" + suffix, CommercialName = "Second", Status = CatalogStatus.Discontinued, CreatedByReference = "status-test" };
        db.AddRange(first, second);
        await db.SaveChangesAsync();
        var staleVersion = category.RowVersion.ToArray();
        await service.ChangeCategoryStatusAsync(category.Id, CatalogStatus.Paused, category.RowVersion);
        Check(first.Status == CatalogStatus.Paused && second.Status == CatalogStatus.Paused, "cascade paused");
        Check(first.StatusBeforeCategoryInactive == CatalogStatus.Active && second.StatusBeforeCategoryInactive == CatalogStatus.Discontinued, "snapshot");
        try { await service.ChangeModelStatusAsync(first.Id, CatalogStatus.Active, first.RowVersion); throw new Exception("inactive parent accepted"); }
        catch (CatalogFleetRuleException e) when (e.Code == "catalog.parent_unavailable") { }
        try { await service.ChangeCategoryStatusAsync(category.Id, CatalogStatus.Active, staleVersion); throw new Exception("stale version accepted"); }
        catch (DbUpdateConcurrencyException) { }
        await service.ChangeCategoryStatusAsync(category.Id, CatalogStatus.Discontinued, category.RowVersion);
        await service.ChangeCategoryStatusAsync(category.Id, CatalogStatus.Active, category.RowVersion);
        Check(first.Status == CatalogStatus.Active && second.Status == CatalogStatus.Discontinued, "restore original statuses");
        Check(first.StatusBeforeCategoryInactive is null && second.StatusBeforeCategoryInactive is null, "clear snapshots");
        Check(await db.Set<CatalogFleetAuditEvent>().CountAsync(x => x.ActionCode == "StatusChanged" && (x.EntityId == category.Id && x.EntityType == "VehicleCategory" || x.EntityType == "VehicleModel" && (x.EntityId == first.Id || x.EntityId == second.Id))) == 9, "audit changes");
        var denied = new CatalogFleetCommandService(db, new TestActor(new CatalogFleetActor("staff", false, false, false, false)), TimeProvider.System);
        try { await denied.ChangeCategoryStatusAsync(category.Id, CatalogStatus.Paused, category.RowVersion); throw new Exception("unauthorized accepted"); }
        catch (UnauthorizedAccessException) { }
        Console.WriteLine("Checking creation statuses.");
        var setup = new CatalogFleetSetupService(db, actor, TimeProvider.System);
        var pausedId = await setup.CreateCategoryAsync(new("Motorcycle", "Paused category " + suffix), default);
        var activeId = await setup.CreateCategoryAsync(new("Motorcycle", "Active category " + suffix, true), default);
        Check((await db.Set<VehicleCategory>().SingleAsync(x => x.Id == pausedId)).Status == CatalogStatus.Paused, "unchecked category");
        Check((await db.Set<VehicleCategory>().SingleAsync(x => x.Id == activeId)).Status == CatalogStatus.Active, "checked category");
        var pausedModel = await setup.CreateModelAsync(new(category.Id, brand.Id, "third-" + suffix, "Third"), default);
        var activeModel = await setup.CreateModelAsync(new(category.Id, brand.Id, "fourth-" + suffix, "Fourth", true), default);
        Check((await db.Set<VehicleModel>().SingleAsync(x => x.Id == pausedModel)).Status == CatalogStatus.Paused, "unchecked model");
        Check((await db.Set<VehicleModel>().SingleAsync(x => x.Id == activeModel)).Status == CatalogStatus.Active, "checked model");

        Console.WriteLine("Checking public visibility.");
        db.Add(new VehicleCategoryTranslation { VehicleCategoryId = category.Id, Locale = "vi", Name = "Category", Slug = "category-" + suffix, TranslationStatus = "Reviewed" });
        db.Add(new VehicleModelTranslation { VehicleModelId = first.Id, Locale = "vi", DisplayName = "First", Slug = "first-" + suffix, TranslationStatus = "Reviewed" });
        db.Add(new VehicleModelImage { VehicleModelId = first.Id, StorageKey = "test/image.jpg", ContentHash = new byte[32], MediaType = "image/jpeg", Width = 1, Height = 1, IsVisible = true, CreatedByReference = "status-test" });
        await db.SaveChangesAsync();
        var publicCatalog = new PublicCatalogQueryService(db);
        Console.WriteLine("Checking active visibility.");
        Check(await publicCatalog.GetModelAsync(first.Code, default) is not null, "active reviewed model visible");
        var query = new PublicCatalogQuery(null, category.Code, null, null);
        Check((await publicCatalog.GetModelsAsync(query, default)).Items.Any(x => x.Code == first.Code), "active model listed");
        Check(!(await publicCatalog.GetModelsAsync(query, default, featuredOnly: true)).Items.Any(x => x.Code == first.Code), "unfeatured model not on home");
        first.IsFeatured = true;
        await db.SaveChangesAsync();
        Check((await publicCatalog.GetModelsAsync(query, default, featuredOnly: true)).Items.Any(x => x.Code == first.Code), "featured active model on home");
        Console.WriteLine("Checking paused visibility.");
        await service.ChangeModelStatusAsync(first.Id, CatalogStatus.Paused, first.RowVersion);
        Check(await publicCatalog.GetModelAsync(first.Code, default) is null, "paused model hidden");
        Check(!(await publicCatalog.GetModelsAsync(query, default, featuredOnly: true)).Items.Any(x => x.Code == first.Code), "paused model hidden from home");
        await service.ChangeModelStatusAsync(first.Id, CatalogStatus.Active, first.RowVersion);
        await service.ChangeCategoryStatusAsync(category.Id, CatalogStatus.Discontinued, category.RowVersion);
        Check(await publicCatalog.GetModelAsync(first.Code, default) is null, "discontinued category hidden");
        await service.ChangeCategoryStatusAsync(category.Id, CatalogStatus.Active, category.RowVersion);
        Check(await publicCatalog.GetModelAsync(first.Code, default) is not null, "restored model visible");
        var sharedVersion = category.RowVersion.ToArray();
        async Task<bool> ConcurrentChange(string nextStatus)
        {
            await using var otherDb = new SangRentalDbContext(options);
            var otherService = new CatalogFleetCommandService(otherDb, actor, TimeProvider.System);
            try { await otherService.ChangeCategoryStatusAsync(category.Id, nextStatus, sharedVersion); return true; }
            catch (DbUpdateConcurrencyException) { return false; }
        }
        var concurrent = await Task.WhenAll(ConcurrentChange(CatalogStatus.Paused), ConcurrentChange(CatalogStatus.Discontinued));
        Check(concurrent.Count(x => x) == 1, "concurrent writes reject stale version");
        await using var verify = new SangRentalDbContext(options);
        var savedCategory = await verify.Set<VehicleCategory>().SingleAsync(x => x.Id == category.Id);
        var savedModels = await verify.Set<VehicleModel>().Where(x => x.VehicleCategoryId == category.Id).ToListAsync();
        Check(savedModels.All(x => x.Status == savedCategory.Status && x.StatusBeforeCategoryInactive != null), "concurrent cascade remains consistent");
        Console.WriteLine("PASS: isolated SQL status cascade, restore, audit, concurrency, authorization, creation and public visibility checks. Fixtures retained in SangRentalAdminNextTest_20261206 for inspection.");
    }

    private static void Check(bool value, string name) { if (!value) throw new Exception(name); }
    private sealed class TestActor(CatalogFleetActor actor) : ICatalogFleetActorSource
    {
        public CatalogFleetActor GetRequiredActor() => actor;
    }
}
