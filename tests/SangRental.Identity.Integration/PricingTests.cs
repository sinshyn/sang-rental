#if LEGACY_BLAZOR
extern alias AdminHost;
#endif
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using System.Net;
using SangRental.Infrastructure.Security;
#if LEGACY_BLAZOR
using AdminEntryPoint = AdminHost::Program;
#endif
using SangRental.Application.CatalogFleet;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Infrastructure.Persistence;

internal static partial class IdentityIntegrationRunner
{
    private static async Task VerifyVoucherSelectionAsync()
    {
        var vouchers = new[]
        {
            new Voucher { Code = "7NGAY", GroupName = "Thời gian", EligibilityKind = "Duration", DiscountPercent = 10, MinimumChargeableDays = 7, IsEnabled = true, IsVisible = true },
            new Voucher { Code = "15NGAY", GroupName = "Thời gian", EligibilityKind = "Duration", DiscountPercent = 20, MinimumChargeableDays = 15, IsEnabled = true, IsVisible = true },
            new Voucher { Code = "KHACHCU", GroupName = "Khách cũ", EligibilityKind = "ReturningCustomer", DiscountPercent = 10, IsEnabled = true, IsVisible = true },
            new Voucher { Code = "PAYONLINE", GroupName = "Online", EligibilityKind = "OnlinePayment", DiscountPercent = 5, IsEnabled = true, IsVisible = true }
        };
        var guest = VoucherSelection.Evaluate(vouchers, 6.5m, false, false, []);
        Check(guest.Options.Single(x => x.Code == "7NGAY").UnavailableReason == "minimum_days", "6.5 days cannot use 7-day voucher");
        Check(guest.Options.Single(x => x.Code == "7NGAY").RemainingChargeableDays == .5m, "Remaining chargeable days use decimal arithmetic");
        var fractional = VoucherSelection.Evaluate(vouchers, 6.9m, false, false, []);
        Check(fractional.Options.Single(x => x.Code == "7NGAY").RemainingChargeableDays == .1m, "Fractional remaining days have no floating-point error");
        var fineFraction = VoucherSelection.Evaluate(vouchers, 6.505m, false, false, []);
        Check(fineFraction.Options.Single(x => x.Code == "7NGAY").RemainingChargeableDays == .495m, "Configured fractional percentages preserve remaining days");
        Check(guest.Options.Single(x => x.Code == "KHACHCU").UnavailableReason == "customer_unverified", "Customer voucher requires server verification");
        Check(guest.Options.Single(x => x.Code == "PAYONLINE").UnavailableReason == "online_required", "Online voucher requires online selection");
        await ExpectAsync<VoucherSelectionException>(() => Task.Run(() => VoucherSelection.Evaluate(vouchers, 6.5m, false, true, ["7NGAY"])));
        await ExpectAsync<VoucherSelectionException>(() => Task.Run(() => VoucherSelection.Evaluate(vouchers, 7m, false, true, ["KHACHCU"])));
        await ExpectAsync<VoucherSelectionException>(() => Task.Run(() => VoucherSelection.Evaluate(vouchers, 15m, true, true, ["7NGAY", "15NGAY"])));
        var sameKindDifferentGroup = new Voucher { Code = "3NGAY", GroupName = "Giảm giá 3 ngày", EligibilityKind = "Duration", DiscountPercent = 5, MinimumChargeableDays = 3, IsEnabled = true, IsVisible = true };
        await ExpectAsync<VoucherSelectionException>(() => Task.Run(() => VoucherSelection.Evaluate(vouchers.Append(sameKindDifferentGroup), 15m, true, true, ["3NGAY", "7NGAY"])));
        await ExpectAsync<VoucherSelectionException>(() => Task.Run(() => VoucherSelection.Evaluate(vouchers, 7m, true, true, ["7NGAY", "7ngay"])));
        await ExpectAsync<VoucherSelectionException>(() => Task.Run(() => VoucherSelection.Evaluate(vouchers, 7m, true, true, ["KHONGTONTAI"])));
        var verifiedExample = VoucherSelection.Evaluate(vouchers, 7m, true, true, ["7NGAY", "KHACHCU", "PAYONLINE"]);
        var rental = 150000m * 7m;
        var discount = VoucherDiscount.Calculate(rental, verifiedExample.SelectedPercentages);
        Check(discount == 262500m && rental - discount == 787500m, "Verified three-group example totals 787500 VND");
        var exactlySeven = VoucherSelection.Evaluate(vouchers, 7m, false, false, ["7NGAY"]);
        Check(exactlySeven.Options.Single(x => x.Code == "7NGAY").Eligible, "Seven chargeable days is eligible");
        var limited = new Voucher { Code = "LIMITED", GroupName = "Limited", EligibilityKind = "Duration", IsEnabled = true, IsVisible = true, UsageLimit = 2 };
        Check(VoucherSelection.Evaluate([limited], 1, false, false, [], new Dictionary<Guid, int> { [limited.Id] = 1 }).Options[0].Eligible, "Voucher below usage limit is eligible");
        Check(VoucherSelection.Evaluate([limited], 1, false, false, [], new Dictionary<Guid, int> { [limited.Id] = 2 }).Options[0].UnavailableReason == "usage_limit", "Voucher at usage limit is unavailable");
        Check(!VoucherSelection.Evaluate([limited], 1, false, false, []).Options[0].Eligible, "Limited voucher fails closed without usage counts");
        await ExpectAsync<VoucherSelectionException>(() => Task.Run(() => VoucherSelection.Evaluate([limited], 1, false, false, ["LIMITED"], new Dictionary<Guid, int> { [limited.Id] = 2 })));
        limited.UsageLimit = null;
        Check(VoucherSelection.Evaluate([limited], 1, false, false, ["LIMITED"], new Dictionary<Guid, int> { [limited.Id] = 100 }).Options[0].Eligible, "Unlimited voucher remains eligible");
        var unknown = new Voucher { Code = "FUTURE", GroupName = "Other", EligibilityKind = "Unknown", IsEnabled = true, IsVisible = true };
        Check(!VoucherSelection.Evaluate([unknown], 7m, true, true, []).Options[0].Eligible, "Unknown eligibility fails closed");
        var inactive = new Voucher { Code = "DISABLED", GroupName = "Other", EligibilityKind = "Duration", IsEnabled = false, IsVisible = true };
        var hidden = new Voucher { Code = "HIDDEN", GroupName = "Other", EligibilityKind = "Duration", IsEnabled = true, IsVisible = false };
        Check(VoucherSelection.Evaluate([inactive, hidden], 7m, true, true, []).Options.Count == 0, "Disabled and hidden vouchers are not selectable");
        await ExpectAsync<VoucherSelectionException>(() => Task.Run(() => VoucherSelection.Evaluate([inactive], 7m, true, true, ["DISABLED"])));
        var modelA = Guid.CreateVersion7(); var modelB = Guid.CreateVersion7();
        var categoryA = Guid.CreateVersion7(); var categoryB = Guid.CreateVersion7();
        var scope = VoucherScope.VisibleFor(modelA, categoryA).Compile();
        var deleted = new Voucher { Code = "DELETED", GroupName = "Other", IsEnabled = true, IsVisible = true, IsDeleted = true };
        Check(!scope(deleted) && VoucherSelection.Evaluate([deleted], 7m, true, true, []).Options.Count == 0, "Deleted vouchers cannot be exposed or selected");
        var global = new Voucher { IsEnabled = true, IsVisible = true };
        var sameModel = new Voucher { IsEnabled = true, IsVisible = true, VehicleModelId = modelA };
        var otherModel = new Voucher { IsEnabled = true, IsVisible = true, VehicleModelId = modelB };
        var sameCategory = new Voucher { IsEnabled = true, IsVisible = true, VehicleCategoryId = categoryA };
        var otherCategory = new Voucher { IsEnabled = true, IsVisible = true, VehicleCategoryId = categoryB };
        Check(scope(global) && scope(sameModel) && scope(sameCategory), "Global, matching model and matching category vouchers are in scope");
        Check(!scope(otherModel) && !scope(otherCategory) && !scope(inactive) && !scope(hidden), "Other scopes, disabled and hidden vouchers are excluded");
        Console.WriteLine($"PASS: {checks} voucher selection checks (no SQL).");
    }

    private static async Task VerifyPricingGuardsAsync()
    {
        var options = new DbContextOptionsBuilder<SangRentalDbContext>()
            .UseSqlServer("Server=127.0.0.1,1436;Database=SangRentalAdminNextTest_20261206;Integrated Security=true;TrustServerCertificate=true").Options;
        var actor = new PricingActor(new CatalogFleetActor("denied", false, false, false, false));
        await using (var db = new SangRentalDbContext(options))
        {
            var id = new VehicleModel().Id;
            Check(id != Guid.Empty && id.ToString("D")[14] == '7', "New model IDs use UUID version 7");
            foreach (var entity in db.Model.GetEntityTypes())
            {
                var key = entity.FindPrimaryKey();
                if (key?.Properties.Count == 1 && key.Properties[0].Name == "Id" && key.Properties[0].ClrType == typeof(Guid))
                    Check(key.Properties[0].ValueGenerated == Microsoft.EntityFrameworkCore.Metadata.ValueGenerated.Never, "GUID key is application generated: " + entity.Name);
                Check(key?.Properties.All(x => x.ClrType != typeof(long)) != false, "No long primary key: " + entity.Name);
            }
            var commands = new CatalogFleetCommandService(db, actor, TimeProvider.System);
            await ExpectAsync<UnauthorizedAccessException>(() => commands.SetDailyPriceAsync(Guid.CreateVersion7(), 150000, new byte[8]));
            await ExpectAsync<UnauthorizedAccessException>(() => commands.SaveVoucherAsync(null, "TEST", "Group", "Duration", 10, 7, null, null, true, true, null));
            await ExpectAsync<UnauthorizedAccessException>(() => commands.DeleteVoucherAsync(Guid.CreateVersion7(), new byte[8]));
            await ExpectAsync<UnauthorizedAccessException>(() => commands.SetSurchargePolicyAsync(120, 50, 360, 100, null));
            await ExpectAsync<UnauthorizedAccessException>(() => commands.SetModelSurchargePolicyAsync(Guid.CreateVersion7(), 120, 50, 360, 100, new byte[8]));
            var setup = new CatalogFleetSetupService(db, actor, TimeProvider.System);
            await ExpectAsync<UnauthorizedAccessException>(() => setup.CreateModelDraftWithPriceAsync(new(Guid.CreateVersion7(), Guid.CreateVersion7(), "model-test", "Test", true), 150000, null, null, false, null, null, null, null, default));
            var policyEntity = db.Model.FindEntityType(typeof(ModelSurchargePolicy))!;
            Check(policyEntity.FindPrimaryKey()!.Properties.Single().Name == nameof(ModelSurchargePolicy.VehicleModelId), "Policy belongs to one model");
            var usageEntity = db.Model.FindEntityType(typeof(VoucherUsage))!;
            Check(usageEntity.GetIndexes().Any(index => index.IsUnique && index.Properties.Select(property => property.Name).SequenceEqual([nameof(VoucherUsage.VoucherId), nameof(VoucherUsage.BookingId)])), "A booking can use a voucher only once");
            var permitted = new CatalogFleetCommandService(db, new PricingActor(new CatalogFleetActor("allowed", true, true, true, true)), TimeProvider.System);
            await ExpectAsync<CatalogFleetRuleException>(() => permitted.SaveVoucherAsync(null, "LIMIT", "Group", "Duration", 10, 0, null, null, true, true, null, usageLimit: 0));
            await ExpectAsync<CatalogFleetRuleException>(() => permitted.SaveVoucherAsync(null, "LIMIT", "Group", "Duration", 10, 0, null, null, true, true, null, usageLimit: -1));
            await ExpectAsync<CatalogFleetRuleException>(() => permitted.SetModelSurchargePolicyAsync(Guid.CreateVersion7(), 120, null, 360, 100, new byte[8]));
            await ExpectAsync<CatalogFleetRuleException>(() => permitted.SetModelSurchargePolicyAsync(Guid.CreateVersion7(), 360, 50, 120, 100, new byte[8]));
            await ExpectAsync<CatalogFleetRuleException>(() => permitted.SetModelSurchargePolicyAsync(Guid.CreateVersion7(), 120, 50.123m, 360, 100, new byte[8]));
            var sql = db.Set<Voucher>().Where(VoucherScope.VisibleFor(Guid.CreateVersion7(), Guid.CreateVersion7())).ToQueryString();
            Check(sql.Contains("VehicleModelId", StringComparison.Ordinal) && sql.Contains("VehicleCategoryId", StringComparison.Ordinal)
                && sql.Contains("IsEnabled", StringComparison.Ordinal) && sql.Contains("IsVisible", StringComparison.Ordinal) && sql.Contains("IsDeleted", StringComparison.Ordinal),
                "Voucher scope translates to SQL with all filters");
        }
        await using (var db = new SangRentalDbContext(options))
        {
            var usage = new VoucherUsage { VoucherId = Guid.CreateVersion7(), BookingId = Guid.CreateVersion7(), ConfirmedAtUtc = DateTime.UtcNow };
            db.Attach(usage);
            db.Remove(usage);
            await ExpectAsync<InvalidOperationException>(() => db.SaveChangesAsync());
        }
        foreach (var operation in new[] { "rate", "delete", "closed" })
        {
            await using var db = new SangRentalDbContext(options);
            var price = new ModelDailyPrice { Id = Guid.CreateVersion7(), VehicleModelId = Guid.CreateVersion7(), DailyRate = 100000, EffectiveFromUtc = new DateTime(2026, 1, 1), CreatedByReference = "test", RowVersion = new byte[8], EffectiveToUtc = operation == "closed" ? new DateTime(2026, 1, 2) : null };
            db.Attach(price);
            if (operation == "rate") price.DailyRate = 1;
            else if (operation == "delete") db.Remove(price);
            else price.EffectiveToUtc = new DateTime(2026, 1, 3);
            await ExpectAsync<InvalidOperationException>(() => db.SaveChangesAsync());
        }
        Console.WriteLine($"PASS: {checks} pricing guard checks (no SQL).");
    }

    private static async Task VerifyPricingSqlAsync()
    {
        var config = new ConfigurationBuilder().AddUserSecrets("SangRental-Api-development").AddEnvironmentVariables().Build();
        var connection = new SqlConnectionStringBuilder(config.GetConnectionString("SangRental"));
        if (connection.DataSource == "localhost,1436") connection.DataSource = "tcp:127.0.0.1,1436";
        if (connection.DataSource is not ("tcp:127.0.0.1,1436" or "127.0.0.1,1436")) throw new InvalidOperationException("Test endpoint is not local.");
        connection.InitialCatalog = LocalTestDatabaseConfiguration.DatabaseName;
        var options = new DbContextOptionsBuilder<SangRentalDbContext>().UseSqlServer(connection.ConnectionString).Options;
        await using (var check = new SangRentalDbContext(options))
            if ((await check.Database.GetPendingMigrationsAsync()).Any()) throw new InvalidOperationException("Pending test migration; no migration is applied by this test.");
        var token = Guid.NewGuid().ToString("N")[..12];
        var actor = new PricingActor(new CatalogFleetActor("pricing-test", true, true, true, true));
        var denied = new PricingActor(new CatalogFleetActor("pricing-denied", false, false, false, false));
        Guid modelId;
        byte[] modelVersion;
        await using (var db = new SangRentalDbContext(options))
        {
            var category = new VehicleCategory { Code = "pc-" + token, VehicleFamilyCode = "Motorcycle", Status = CatalogStatus.Active, CreatedByReference = "pricing-test" };
            var brand = new VehicleBrand { Code = "pb-" + token, DisplayName = "Pricing " + token, CreatedByReference = "pricing-test" };
            db.AddRange(category, brand);
            await db.SaveChangesAsync();
            var model = new VehicleModel { Code = "pm-" + token, CommercialName = "Pricing test", VehicleCategoryId = category.Id, VehicleBrandId = brand.Id, Status = CatalogStatus.Active, CreatedByReference = "pricing-test" };
            db.Add(model); await db.SaveChangesAsync(); modelId = model.Id; modelVersion = model.RowVersion;
        }
        step = "pricing authorization";
        await using (var db = new SangRentalDbContext(options))
        {
            var unauthorized = new CatalogFleetCommandService(db, denied, TimeProvider.System);
            await ExpectAsync<UnauthorizedAccessException>(() => unauthorized.SetDailyPriceAsync(modelId, 100000m, modelVersion));
            await ExpectAsync<UnauthorizedAccessException>(() => unauthorized.SaveVoucherAsync(null, "DENIED", "test", "Duration", 10, 7, null, null, true, true, null));
            Check(!await db.Set<ModelDailyPrice>().AnyAsync(x => x.VehicleModelId == modelId), "Unauthorized price not saved");
        }
        step = "combined draft idempotency";
        Guid categoryId, brandId;
        await using (var db = new SangRentalDbContext(options))
        {
            var source = await db.Set<VehicleModel>().SingleAsync(x => x.Id == modelId);
            categoryId = source.VehicleCategoryId; brandId = source.VehicleBrandId;
        }
        async Task<(Guid Id, bool Existing)> CreateCombinedDraftAsync()
        {
            await using var db = new SangRentalDbContext(options);
            return await new CatalogFleetSetupService(db, actor, TimeProvider.System).CreateModelDraftWithPriceAsync(
                new(categoryId, brandId, "draft-" + token, "Combined draft", true), 123000m, "Summary", "Description", true,
                120, 50m, 360, 100m, default);
        }
        var draftAttempts = await Task.WhenAll(CreateCombinedDraftAsync(), CreateCombinedDraftAsync());
        Check(draftAttempts[0].Id == draftAttempts[1].Id && draftAttempts.Count(x => !x.Existing) == 1, "Concurrent duplicate form creates one draft");
        await using (var db = new SangRentalDbContext(options))
        {
            var draftId = draftAttempts[0].Id;
            Check(await db.Set<ModelDailyPrice>().CountAsync(x => x.VehicleModelId == draftId) == 1, "Draft has one initial price");
            Check(await db.Set<ModelSurchargePolicy>().AnyAsync(x => x.VehicleModelId == draftId), "Draft keeps its own policy");
            Check(await db.Set<VehicleModelTranslation>().AnyAsync(x => x.VehicleModelId == draftId && x.TranslationStatus == "Draft"), "Incomplete draft remains unpublished");
        }
        step = "price versions";
        await using (var db = new SangRentalDbContext(options))
            await new CatalogFleetCommandService(db, actor, TimeProvider.System).SetDailyPriceAsync(modelId, 100000m, modelVersion);
        await using (var db = new SangRentalDbContext(options))
        {
            var updatedVersion = (await db.Set<VehicleModel>().SingleAsync(x => x.Id == modelId)).RowVersion;
            var commands = new CatalogFleetCommandService(db, actor, TimeProvider.System);
            await ExpectAsync<DbUpdateConcurrencyException>(() => commands.SetDailyPriceAsync(modelId, 120000m, modelVersion));
            await commands.SetDailyPriceAsync(modelId, 150000m, updatedVersion);
        }
        await using (var db = new SangRentalDbContext(options))
        {
            var history = await db.Set<ModelDailyPrice>().Where(x => x.VehicleModelId == modelId).OrderBy(x => x.EffectiveFromUtc).ToListAsync();
            Check(history.Count == 2 && history[0].DailyRate == 100000m && history[1].DailyRate == 150000m, "Price history preserved");
            Check(history[0].EffectiveToUtc == history[1].EffectiveFromUtc && history[1].EffectiveToUtc is null, "Price intervals meet without overlap");
            var lookup = new ModelPriceQueryService(db);
            var before = await lookup.GetAtAsync(modelId, new DateTimeOffset(DateTime.SpecifyKind(history[1].EffectiveFromUtc.AddTicks(-1), DateTimeKind.Utc)));
            var atChange = await lookup.GetAtAsync(modelId, new DateTimeOffset(DateTime.SpecifyKind(history[1].EffectiveFromUtc, DateTimeKind.Utc)));
            Check(before?.DailyRate == 100000m && atChange?.DailyRate == 150000m, "Historical price lookup switches exactly at the effective time");
            history[0].DailyRate = 1;
            await ExpectAsync<InvalidOperationException>(() => db.SaveChangesAsync());
        }
        step = "voucher validation and audit";
        await using (var db = new SangRentalDbContext(options))
        {
            var commands = new CatalogFleetCommandService(db, actor, TimeProvider.System);
            await commands.SaveVoucherAsync(null, "PR" + token, "Nhiều ngày " + token, "Duration", 10m, 7m, null, modelId, true, true, null);
            var voucher = await db.Set<Voucher>().SingleAsync(x => x.Code == ("PR" + token).ToUpperInvariant());
            Check(voucher.VehicleModelId == modelId && voucher.DiscountPercent == 10m && voucher.MinimumChargeableDays == 7m, "Voucher persisted");
            await ExpectAsync<CatalogFleetRuleException>(() => commands.SaveVoucherAsync(null, "PR" + token, "Other", "Duration", 10, 0, null, null, true, true, null));
            await ExpectAsync<CatalogFleetRuleException>(() => commands.SaveVoucherAsync(null, "OTHER" + token, "Other", "Duration", 101, 0, null, null, true, true, null));
            Check(await db.Set<CatalogFleetAuditEvent>().AnyAsync(x => x.EntityType == "Voucher" && x.EntityId == voucher.Id), "Voucher audit recorded");
        }
        step = "price concurrent updates";
        step = "voucher update and surcharge policy";
        await using (var db = new SangRentalDbContext(options))
        await using (var transaction = await db.Database.BeginTransactionAsync())
        {
            var commands = new CatalogFleetCommandService(db, actor, TimeProvider.System);
            var voucher = await db.Set<Voucher>().SingleAsync(x => x.Code == ("PR" + token).ToUpperInvariant());
            var oldVersion = voucher.RowVersion.ToArray();
            await commands.SaveVoucherAsync(voucher.Id, voucher.Code, voucher.GroupName, "Duration", 12m, 8m, null, modelId, false, false, oldVersion);
            db.ChangeTracker.Clear();
            var updated = await db.Set<Voucher>().SingleAsync(x => x.Id == voucher.Id);
            Check(updated.DiscountPercent == 12m && updated.MinimumChargeableDays == 8m && !updated.IsEnabled && !updated.IsVisible, "Voucher edits and visibility persisted");
            await ExpectAsync<DbUpdateConcurrencyException>(() => commands.SaveVoucherAsync(updated.Id, updated.Code, updated.GroupName, "Duration", 13m, 8m, null, modelId, true, true, oldVersion));
            var policy = await db.Set<RentalSurchargePolicy>().SingleOrDefaultAsync();
            var policyVersion = policy?.RowVersion.ToArray();
            await commands.SetSurchargePolicyAsync(120, 50m, 360, 100m, policyVersion);
            db.ChangeTracker.Clear();
            var saved = await db.Set<RentalSurchargePolicy>().SingleAsync();
            Check(saved.FirstThresholdMinutes == 120 && saved.FirstPercent == 50m && saved.SecondThresholdMinutes == 360 && saved.SecondPercent == 100m, "Surcharge policy persisted");
            await ExpectAsync<CatalogFleetRuleException>(() => commands.SetSurchargePolicyAsync(360, 50m, 120, 100m, saved.RowVersion));
            var originalModelVersion = (await db.Set<VehicleModel>().SingleAsync(x => x.Id == modelId)).RowVersion.ToArray();
            await commands.SetModelSurchargePolicyAsync(modelId, 120, 50m, 360, 100m, originalModelVersion);
            db.ChangeTracker.Clear();
            var modelPolicy = await db.Set<ModelSurchargePolicy>().SingleAsync(x => x.VehicleModelId == modelId);
            Check(modelPolicy.FirstThresholdMinutes == 120 && modelPolicy.FirstPercent == 50m, "Per-model surcharge saved");
            var latestVersion = (await db.Set<VehicleModel>().SingleAsync(x => x.Id == modelId)).RowVersion.ToArray();
            await ExpectAsync<DbUpdateConcurrencyException>(() => commands.SetModelSurchargePolicyAsync(modelId, null, null, null, null, originalModelVersion));
            await ExpectAsync<CatalogFleetRuleException>(() => commands.SetModelSurchargePolicyAsync(modelId, 360, 50m, 120, 100m, latestVersion));
            Check(await new ModelPriceQueryService(db).CalculateLateReturnAsync(modelId, 100000m, TimeSpan.FromHours(3)) == 50000m, "Return uses model threshold and rental rate");
            await commands.SetModelSurchargePolicyAsync(modelId, null, null, null, null, latestVersion);
            db.ChangeTracker.Clear();
            Check(!await db.Set<ModelSurchargePolicy>().AnyAsync(x => x.VehicleModelId == modelId), "Default policy removes custom thresholds");
            Check(await new ModelPriceQueryService(db).CalculateLateReturnAsync(modelId, 100000m, TimeSpan.FromTicks(1)) == 100000m, "Default return uses rental rate and rounds any positive remainder up");
            await transaction.RollbackAsync();
        }
        step = "price concurrent updates";
        await using (var db = new SangRentalDbContext(options)) modelVersion = (await db.Set<VehicleModel>().SingleAsync(x => x.Id == modelId)).RowVersion;
        async Task<bool> ChangeAsync(decimal amount)
        {
            await using var db = new SangRentalDbContext(options);
            try { await new CatalogFleetCommandService(db, actor, TimeProvider.System).SetDailyPriceAsync(modelId, amount, modelVersion); return true; }
            catch (DbUpdateConcurrencyException) { return false; }
        }
        var outcomes = await Task.WhenAll(ChangeAsync(160000m), ChangeAsync(170000m));
        Check(outcomes.Count(x => x) == 1, "Concurrent price updates accept exactly one version");
        await using (var db = new SangRentalDbContext(options))
            Check(await db.Set<ModelDailyPrice>().CountAsync(x => x.VehicleModelId == modelId && x.EffectiveToUtc == null) == 1, "Only one active price");
        step = "public quote";
        await using (var db = new SangRentalDbContext(options))
        await using (var transaction = await db.Database.BeginTransactionAsync())
        {
            var model = await db.Set<VehicleModel>().SingleAsync(x => x.Id == modelId);
            db.Add(new VehicleCategoryTranslation { VehicleCategoryId = model.VehicleCategoryId, Locale = "vi", Name = "Test", Slug = "p-cat-" + token, TranslationStatus = "Reviewed" });
            db.Add(new VehicleModelTranslation { VehicleModelId = modelId, Locale = "vi", DisplayName = "Test", Slug = "p-model-" + token, TranslationStatus = "Reviewed" });
            db.Add(new VehicleModelImage { VehicleModelId = modelId, StorageKey = "test.webp", ContentHash = new byte[32], MediaType = "image/webp", Width = 1, Height = 1, IsVisible = true, CreatedByReference = "pricing-test" });
            db.Add(new ModelSurchargePolicy { VehicleModelId = modelId, FirstThresholdMinutes = 120, FirstPercent = 50, SecondThresholdMinutes = 360, SecondPercent = 100, UpdatedAtUtc = DateTime.UtcNow, UpdatedByReference = "pricing-test" });
            db.Add(new Voucher { Code = ("ONLINE" + token).ToUpperInvariant(), GroupName = "Online " + token, EligibilityKind = "OnlinePayment", DiscountPercent = 5, MinimumChargeableDays = 0, VehicleModelId = modelId, IsEnabled = true, IsVisible = true, CreatedAtUtc = DateTime.UtcNow, CreatedByReference = "pricing-test" });
            db.Add(new Voucher { Code = ("OLD" + token).ToUpperInvariant(), GroupName = "Returning " + token, EligibilityKind = "ReturningCustomer", DiscountPercent = 10, MinimumChargeableDays = 0, VehicleModelId = modelId, IsEnabled = true, IsVisible = true, CreatedAtUtc = DateTime.UtcNow, CreatedByReference = "pricing-test" });
            await db.SaveChangesAsync();
            var service = new PublicPricingQueryService(db, new PublicCatalogQueryService(db));
            var start = new DateTimeOffset(2026, 12, 1, 0, 0, 0, TimeSpan.Zero);
            var rate = await db.Set<ModelDailyPrice>().Where(x => x.VehicleModelId == modelId && x.EffectiveToUtc == null).Select(x => x.DailyRate).SingleAsync();
            var quote = await service.GetQuoteAsync(model.Code, start, start.AddDays(7), [("PR" + token).ToUpperInvariant(), ("ONLINE" + token).ToUpperInvariant()], "Online", CancellationToken.None);
            Check(quote is not null && quote.ChargeableDays == 7 && quote.TotalAmount == (rate * 7m * .85m).ToString("0.00", System.Globalization.CultureInfo.InvariantCulture), "Quote combines duration and online percentages on original rental amount");
            Check(quote!.Vouchers.Single(x => x.Code == ("OLD" + token).ToUpperInvariant()).UnavailableReason == "customer_unverified", "Returning customer requires verified history");
            var shorter = await service.GetQuoteAsync(model.Code, start, start.AddDays(6), [], "Other", CancellationToken.None);
            var weekly = shorter!.Vouchers.Single(x => x.Code == ("PR" + token).ToUpperInvariant());
            Check(weekly.RemainingChargeableDays == "1" && !weekly.Eligible, "Remaining voucher days are computed exactly on the server");
            await ExpectAsync<CatalogFleetRuleException>(() => service.GetQuoteAsync(model.Code, start, start.AddDays(6), [("PR" + token).ToUpperInvariant()], "Other", CancellationToken.None));
            await ExpectAsync<CatalogFleetRuleException>(() => service.GetQuoteAsync(model.Code, start, start.AddDays(7), [("OLD" + token).ToUpperInvariant()], "Other", CancellationToken.None));
            await transaction.RollbackAsync();
        }
#if LEGACY_BLAZOR
        await VerifyPricingSsrAsync(connection.ConnectionString, options, modelId, token);
#endif
        Console.WriteLine($"PASS: {checks} pricing checks. Test fixtures retained in SangRentalAdminNextTest_20261206.");
    }

#if LEGACY_BLAZOR
    private static async Task VerifyPricingSsrAsync(string connection, DbContextOptions<SangRentalDbContext> options, Guid modelId, string suffix)
    {
        step = "pricing SSR identity";
        await using var api = CreateFactory(connection);
        var password = "Sang!9a" + Guid.NewGuid().ToString("N");
        var adminName = "pricing-admin-" + suffix;
        var staffName = "pricing-staff-" + suffix;
        try
        {
            using (var scope = api.Services.CreateScope())
            {
                var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
                var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
                foreach (var name in new[] { "Admin", "Staff" })
                    if (!await roles.RoleExistsAsync(name)) Success(await roles.CreateAsync(new IdentityRole<Guid>(name) { Id = Guid.NewGuid() }));
                await CreateUserAsync(users, adminName, password, "Admin");
                await CreateUserAsync(users, staffName, password, "Staff");
            }
            using var adminLoginClient = Client(api);
            using var staffLoginClient = Client(api);
            var adminLogin = await LoginAsync(adminLoginClient, adminName, password);
            var staffLogin = await LoginAsync(staffLoginClient, staffName, password);
            Status(adminLogin, HttpStatusCode.NoContent, "Pricing admin logged in");
            Status(staffLogin, HttpStatusCode.NoContent, "Pricing staff logged in");
            await using var adminApp = new WebApplicationFactory<AdminEntryPoint>().WithWebHostBuilder(builder =>
            {
                builder.UseContentRoot(Path.GetFullPath("admin/SangRental.Admin"));
                builder.UseEnvironment("Development");
                ConfigureTestServices(builder, connection);
            });
            using var admin = adminApp.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
            using var staff = adminApp.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
            admin.DefaultRequestHeaders.Add("Cookie", adminLogin.Headers.GetValues("Set-Cookie").Single(x => x.StartsWith("__Host-SangRental.Admin=")).Split(';')[0]);
            staff.DefaultRequestHeaders.Add("Cookie", staffLogin.Headers.GetValues("Set-Cookie").Single(x => x.StartsWith("__Host-SangRental.Admin=")).Split(';')[0]);
            step = "pricing SSR authorization and CSRF";
            var staffPage = await staff.GetAsync($"/pricing?modelId={modelId}");
            Check(staffPage.StatusCode is HttpStatusCode.Forbidden or HttpStatusCode.Redirect, "Staff cannot access pricing page");
            var staffVoucher = await staff.GetAsync("/vouchers");
            Check(staffVoucher.StatusCode is HttpStatusCode.Forbidden or HttpStatusCode.Redirect, "Staff cannot access voucher page");
            var voucherPage = await admin.GetStringAsync("/vouchers");
            Check(voucherPage.Contains("VoucherInput.Code") && !voucherPage.Contains("PriceInput.Rate"), "Voucher page is separate from prices");
            var page = await admin.GetStringAsync($"/pricing?modelId={modelId}");
            Check(page.Contains("PriceInput.Rate") && page.Contains("PriceInput.Version"), "Pricing SSR form renders expected fields");
            byte[] version;
            await using (var db = new SangRentalDbContext(options)) version = (await db.Set<VehicleModel>().SingleAsync(x => x.Id == modelId)).RowVersion;
            var path = $"/pricing?modelId={modelId}";
            var noCsrf = await admin.PostAsync(path, new FormUrlEncodedContent(new Dictionary<string, string>
            {
                ["_handler"] = "pricing-price", ["PriceInput.Rate"] = "200000", ["PriceInput.Version"] = Convert.ToBase64String(version)
            }));
            Check(noCsrf.StatusCode == HttpStatusCode.BadRequest, "Missing CSRF token rejected");
            await using (var db = new SangRentalDbContext(options))
                Check(!await db.Set<ModelDailyPrice>().AnyAsync(x => x.VehicleModelId == modelId && x.DailyRate == 200000), "Rejected CSRF did not change price");
            step = "pricing SSR valid submission";
            var response = await SubmitSsrAsync(admin, path, "pricing-price", new Dictionary<string, string>
            {
                ["PriceInput.Rate"] = "200000", ["PriceInput.Version"] = Convert.ToBase64String(version)
            });
            Status(response, HttpStatusCode.Redirect, "Valid price form accepted");
            await using (var db = new SangRentalDbContext(options))
                Check((await db.Set<ModelDailyPrice>().SingleAsync(x => x.VehicleModelId == modelId && x.EffectiveToUtc == null)).DailyRate == 200000m, "SSR saved price");
            var stale = await SubmitSsrAsync(admin, path, "pricing-price", new Dictionary<string, string>
            {
                ["PriceInput.Rate"] = "210000", ["PriceInput.Version"] = Convert.ToBase64String(version)
            });
            Check(stale.StatusCode == HttpStatusCode.OK, "Stale form returns validation error");
            await using (var db = new SangRentalDbContext(options))
                Check(!await db.Set<ModelDailyPrice>().AnyAsync(x => x.VehicleModelId == modelId && x.DailyRate == 210000), "Stale SSR update does not write");
        }
        finally
        {
            using var scope = api.Services.CreateScope();
            var users = scope.ServiceProvider.GetRequiredService<UserManager<AdminUser>>();
            foreach (var name in new[] { adminName, staffName })
            {
                var user = await users.FindByNameAsync(name);
                if (user is null) continue;
                user.IsActive = false;
                Success(await users.UpdateAsync(user));
                Success(await users.UpdateSecurityStampAsync(user));
            }
        }
    }

#endif
    private sealed class PricingActor(CatalogFleetActor actor) : ICatalogFleetActorSource
    {
        public CatalogFleetActor GetRequiredActor() => actor;
    }
}
