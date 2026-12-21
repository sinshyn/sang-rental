using Microsoft.EntityFrameworkCore;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;

namespace SangRental.Infrastructure.Persistence;

internal static class PricingModelConfiguration
{
    public static void Configure(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ModelDailyPrice>(e =>
        {
            e.ToTable("ModelDailyPrices", t =>
            {
                t.HasCheckConstraint("CK_ModelDailyPrices_Rate", "[DailyRate] > 0");
                t.HasCheckConstraint("CK_ModelDailyPrices_Interval", "[EffectiveToUtc] IS NULL OR [EffectiveToUtc] > [EffectiveFromUtc]");
            });
            e.HasKey(x => x.Id);
            e.Property(x => x.DailyRate).HasPrecision(19, 2);
            e.Property(x => x.CreatedByReference).HasMaxLength(128).IsRequired();
            e.Property(x => x.RowVersion).IsRowVersion();
            e.HasOne<VehicleModel>().WithMany().HasForeignKey(x => x.VehicleModelId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.VehicleModelId).IsUnique().HasFilter("[EffectiveToUtc] IS NULL");
            e.HasIndex(x => new { x.VehicleModelId, x.EffectiveFromUtc }).IsUnique();
        });
        modelBuilder.Entity<Voucher>(e =>
        {
            e.ToTable("Vouchers", t =>
            {
                t.HasCheckConstraint("CK_Vouchers_Percent", "[DiscountPercent] >= 0 AND [DiscountPercent] <= 100");
                t.HasCheckConstraint("CK_Vouchers_MinimumDays", "[MinimumChargeableDays] >= 0");
                t.HasCheckConstraint("CK_Vouchers_UsageLimit", "[UsageLimit] IS NULL OR [UsageLimit] > 0");
                t.HasCheckConstraint("CK_Vouchers_Scope", "[VehicleCategoryId] IS NULL OR [VehicleModelId] IS NULL");
                t.HasCheckConstraint("CK_Vouchers_Eligibility", "[EligibilityKind] IN ('Duration', 'ReturningCustomer', 'OnlinePayment')");
            });
            e.HasKey(x => x.Id);
            e.Property(x => x.Code).HasMaxLength(64).IsUnicode(false).IsRequired();
            e.Property(x => x.GroupName).HasMaxLength(100).IsRequired();
            e.Property(x => x.EligibilityKind).HasMaxLength(24).IsUnicode(false).IsRequired();
            e.Property(x => x.DiscountPercent).HasPrecision(5, 2);
            e.Property(x => x.MinimumChargeableDays).HasPrecision(9, 2);
            e.Property(x => x.CreatedByReference).HasMaxLength(128).IsRequired();
            e.Property(x => x.UpdatedByReference).HasMaxLength(128);
            e.Property(x => x.RowVersion).IsRowVersion();
            e.HasIndex(x => x.Code).IsUnique();
            e.HasOne<VehicleCategory>().WithMany().HasForeignKey(x => x.VehicleCategoryId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<VehicleModel>().WithMany().HasForeignKey(x => x.VehicleModelId).OnDelete(DeleteBehavior.Restrict);
        });
        modelBuilder.Entity<VoucherUsage>(e =>
        {
            e.ToTable("VoucherUsages");
            e.HasKey(x => x.Id);
            e.HasIndex(x => new { x.VoucherId, x.BookingId }).IsUnique();
            e.HasOne<Voucher>().WithMany().HasForeignKey(x => x.VoucherId).OnDelete(DeleteBehavior.Restrict);
        });
        modelBuilder.Entity<ModelSurchargePolicy>(e =>
        {
            e.ToTable("ModelSurchargePolicies", t =>
            {
                t.HasCheckConstraint("CK_ModelSurchargePolicies_Thresholds", "[FirstThresholdMinutes] > 0 AND [SecondThresholdMinutes] > [FirstThresholdMinutes] AND [SecondThresholdMinutes] < 1440");
                t.HasCheckConstraint("CK_ModelSurchargePolicies_Percent", "[FirstPercent] >= 0 AND [SecondPercent] >= [FirstPercent] AND [SecondPercent] <= 100");
            });
            e.HasKey(x => x.VehicleModelId);
            e.Property(x => x.VehicleModelId).ValueGeneratedNever();
            e.HasOne<VehicleModel>().WithOne().HasForeignKey<ModelSurchargePolicy>(x => x.VehicleModelId).OnDelete(DeleteBehavior.Restrict);
            e.Property(x => x.FirstPercent).HasPrecision(5, 2);
            e.Property(x => x.SecondPercent).HasPrecision(5, 2);
            e.Property(x => x.UpdatedByReference).HasMaxLength(128).IsRequired();
            e.Property(x => x.RowVersion).IsRowVersion();
        });
        modelBuilder.Entity<RentalSurchargePolicy>(e =>
        {
            e.ToTable("RentalSurchargePolicies", t =>
            {
                t.HasCheckConstraint("CK_RentalSurchargePolicies_Singleton", "[SingletonKey] = 1");
                t.HasCheckConstraint("CK_RentalSurchargePolicies_Thresholds", "[FirstThresholdMinutes] > 0 AND [SecondThresholdMinutes] > [FirstThresholdMinutes] AND [SecondThresholdMinutes] < 1440");
                t.HasCheckConstraint("CK_RentalSurchargePolicies_Percent", "[FirstPercent] >= 0 AND [SecondPercent] >= [FirstPercent] AND [SecondPercent] <= 100");
            });
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.HasIndex(x => x.SingletonKey).IsUnique();
            e.Property(x => x.FirstPercent).HasPrecision(5, 2);
            e.Property(x => x.SecondPercent).HasPrecision(5, 2);
            e.Property(x => x.UpdatedByReference).HasMaxLength(128).IsRequired();
            e.Property(x => x.RowVersion).IsRowVersion();
        });
    }
}
