using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using SangRental.Infrastructure.Security;
using SangRental.Domain.CatalogFleet;
using SangRental.Domain.Pricing;
using SangRental.Domain.Notifications;
namespace SangRental.Infrastructure.Persistence;
public sealed class SangRentalDbContext(DbContextOptions<SangRentalDbContext> options)
    : IdentityDbContext<AdminUser, IdentityRole<Guid>, Guid>(options)
{
    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        ProtectHistory();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        ProtectHistory();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    private void ProtectHistory()
    {
        ChangeTracker.DetectChanges();
        foreach (var entry in ChangeTracker.Entries<ModelDailyPrice>())
        {
            if (entry.State == EntityState.Deleted || entry.State == EntityState.Modified
                && (entry.OriginalValues.GetValue<DateTime?>(nameof(ModelDailyPrice.EffectiveToUtc)) is not null
                    || entry.Entity.EffectiveToUtc is null || entry.Entity.EffectiveToUtc <= entry.Entity.EffectiveFromUtc
                    || entry.Property(x => x.VehicleModelId).IsModified || entry.Property(x => x.DailyRate).IsModified
                    || entry.Property(x => x.EffectiveFromUtc).IsModified || entry.Property(x => x.CreatedByReference).IsModified
                    || entry.Property(x => x.RowVersion).IsModified))
                throw new InvalidOperationException("Price history can only close a current interval.");
        }
        if (ChangeTracker.Entries().Any(entry => entry.State is EntityState.Modified or EntityState.Deleted
            && entry.Entity is CatalogFleetAuditEvent or VehicleInspection or VehicleOperationalStatusHistory or AdminSecurityEvent or VoucherUsage or Booking or SePayTransaction or PaymentReconciliationEvent or HandoverRecord or CompanySigningAsset))
            throw new InvalidOperationException("History records are append-only through this context.");
        foreach (var entry in ChangeTracker.Entries<VehicleRegistration>())
        {
            if (entry.State == EntityState.Deleted || entry.State == EntityState.Modified
                && (entry.OriginalValues.GetValue<DateTime?>(nameof(VehicleRegistration.ValidToUtc)) is not null
                    || entry.Entity.ValidToUtc is null || entry.Entity.ValidToUtc <= entry.Entity.ValidFromUtc
                    || entry.Entity.ClosedAtUtc is null || string.IsNullOrWhiteSpace(entry.Entity.ClosedByReference)
                    || string.IsNullOrWhiteSpace(entry.Entity.ClosureReason)
                    || entry.Property(x => x.PhysicalVehicleId).IsModified
                    || entry.Property(x => x.RegistrationJurisdictionCode).IsModified
                    || entry.Property(x => x.PlateDisplay).IsModified
                    || entry.Property(x => x.NormalizedPlate).IsModified
                    || entry.Property(x => x.ValidFromUtc).IsModified
                    || entry.Property(x => x.CreatedAtUtc).IsModified
                    || entry.Property(x => x.CreatedByReference).IsModified))
                throw new InvalidOperationException("Registration history can only close a current interval; identity and closed records are immutable.");
        }
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.HasDefaultSchema("sangrental");
        modelBuilder.HasSequence<long>("CustomerAlbumDisplayOrder", "sangrental");
        modelBuilder.Entity<CustomerAlbumPhoto>(e =>
        {
            e.ToTable("CustomerAlbumPhotos");
            e.HasKey(x => x.Id);
            e.Property(x => x.StorageKey).HasMaxLength(500).IsRequired();
            e.Property(x => x.MediaType).HasMaxLength(100).IsRequired();
            e.Property(x => x.Caption).HasMaxLength(200).IsRequired();
            e.Property(x => x.CreatedByReference).HasMaxLength(200).IsRequired();
            e.Property(x => x.DisplayOrder).HasDefaultValueSql("NEXT VALUE FOR [sangrental].[CustomerAlbumDisplayOrder]").ValueGeneratedOnAdd();
            e.Property(x => x.RowVersion).IsRowVersion();
            e.HasIndex(x => new { x.IsPublished, x.CreatedAtUtc });
        });
        modelBuilder.Entity<CustomerReview>(e =>
        {
            e.Property(x => x.AvatarStorageKey).HasMaxLength(500);
            e.Property(x => x.AvatarMediaType).HasMaxLength(100);
            e.ToTable("CustomerReviews", t => t.HasCheckConstraint("CK_CustomerReviews_Rating", "[Rating] BETWEEN 1 AND 5"));
            e.HasKey(x => x.Id);
            e.Property(x => x.CustomerName).HasMaxLength(120).IsRequired();
            e.Property(x => x.Content).HasMaxLength(2000).IsRequired();
            e.Property(x => x.Source).HasMaxLength(500).IsRequired();
            e.Property(x => x.CreatedByReference).HasMaxLength(200).IsRequired();
            e.Property(x => x.RowVersion).IsRowVersion();
            e.HasIndex(x => new { x.IsPublished, x.CreatedAtUtc });
        });
        modelBuilder.Entity<NotificationOutbox>(e =>
        {
            e.ToTable("NotificationOutbox", t =>
            {
                t.HasCheckConstraint("CK_NotificationOutbox_Status", "[Status] IN ('Pending','Sending','Accepted','Rejected','Unknown')");
                t.HasCheckConstraint("CK_NotificationOutbox_Attempts", "[Attempts] >= 0");
                t.HasCheckConstraint("CK_NotificationOutbox_Lease", "([Status] = 'Sending' AND [LeaseId] IS NOT NULL AND [LeaseUntilUtc] IS NOT NULL) OR ([Status] <> 'Sending' AND [LeaseId] IS NULL AND [LeaseUntilUtc] IS NULL)");
            });
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.EncryptedPayload).IsRequired();
            e.Property(x => x.Status).HasMaxLength(16).IsUnicode(false).IsRequired();
            e.Property(x => x.ProviderMessageId).HasMaxLength(500);
            e.Property(x => x.RowVersion).IsRowVersion();
            e.HasIndex(x => new { x.Status, x.NextAttemptAtUtc });
        });
        modelBuilder.Entity<AdminUser>().ToTable("Users", "identity");
        modelBuilder.Entity<IdentityRole<Guid>>().ToTable("Roles", "identity");
        modelBuilder.Entity<IdentityUserRole<Guid>>().ToTable("UserRoles", "identity");
        modelBuilder.Entity<IdentityUserClaim<Guid>>().ToTable("UserClaims", "identity");
        modelBuilder.Entity<IdentityUserLogin<Guid>>(e =>
        {
            e.ToTable("UserLogins", "identity");
            e.Property(x => x.LoginProvider).HasMaxLength(128);
            e.Property(x => x.ProviderKey).HasMaxLength(128);
        });
        modelBuilder.Entity<IdentityUserToken<Guid>>(e =>
        {
            e.ToTable("UserTokens", "identity");
            e.Property(x => x.LoginProvider).HasMaxLength(128);
            e.Property(x => x.Name).HasMaxLength(128);
        });
        modelBuilder.Entity<IdentityRoleClaim<Guid>>().ToTable("RoleClaims", "identity");
        modelBuilder.Entity<AdminSecurityEvent>(e =>
        {
            e.ToTable("SecurityEvents", "identity");
            e.HasKey(x => x.Id);
            e.Property(x => x.ActionCode).HasMaxLength(64).IsRequired();
            e.Property(x => x.OccurredAtUtc).HasDefaultValueSql("SYSUTCDATETIME()");
            e.HasIndex(x => new { x.UserId, x.OccurredAtUtc });
        });
        CatalogFleetModelConfiguration.Configure(modelBuilder);
        PricingModelConfiguration.Configure(modelBuilder);
        modelBuilder.Entity<BookingHold>(e =>
        {
            e.ToTable("BookingHolds", t =>
            {
                t.HasCheckConstraint("CK_BookingHolds_Interval", "[PickupUtc] < [ReturnUtc] AND [ReservedStartUtc] <= [PickupUtc] AND [ReturnUtc] <= [ReservedEndUtc] AND [CreatedAtUtc] < [ExpiresAtUtc]");
                t.HasCheckConstraint("CK_BookingHolds_Status", "[Status] IN ('Held','Confirmed','Cancelled')");
            });
            e.HasKey(x => x.Id);
            e.Property(x => x.Status).HasMaxLength(16).IsRequired();
            e.HasOne<VehicleModel>().WithMany().HasForeignKey(x => x.VehicleModelId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<PhysicalVehicle>().WithMany().HasForeignKey(x => x.PhysicalVehicleId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.PhysicalVehicleId, x.ReservedStartUtc, x.ReservedEndUtc });
        });
        modelBuilder.Entity<Booking>(e =>
        {
            e.HasIndex(x => x.CustomerId);
            e.ToTable("Bookings", t =>
            {
                t.HasCheckConstraint("CK_Bookings_Amounts", "[DailyRate] > 0 AND [ChargeableDays] > 0 AND [RentalAmount] >= 0 AND [DiscountAmount] >= 0 AND [DiscountAmount] <= [RentalAmount] AND [DeliveryFee] >= 0 AND [TotalAmount] = [RentalAmount] - [DiscountAmount] + [DeliveryFee] AND [DueNow] > 0 AND [DueAtPickup] >= 0 AND [DueNow] + [DueAtPickup] = [TotalAmount]");
                t.HasCheckConstraint("CK_Bookings_PaymentChoice", "[PaymentChoice] IN ('Full','Advance')");
            });
            e.HasKey(x => x.Id);
            e.HasOne<BookingHold>().WithOne().HasForeignKey<Booking>(x => x.HoldId).OnDelete(DeleteBehavior.Restrict);
            e.Property(x => x.RequestFingerprint).HasColumnType("binary(32)").IsRequired();
            e.Property(x => x.PaymentReference).HasMaxLength(32).IsUnicode(false).IsRequired();
            e.HasIndex(x => x.PaymentReference).IsUnique();
            e.Property(x => x.CustomerName).HasMaxLength(150).IsRequired();
            e.Property(x => x.Phone).HasMaxLength(30).IsRequired();
            e.Property(x => x.Email).HasMaxLength(254);
            e.Property(x => x.CustomerNote).HasMaxLength(1000);
            e.Property(x => x.VatCompanyName).HasMaxLength(200);
            e.Property(x => x.VatTaxCode).HasMaxLength(50);
            e.Property(x => x.VatEmail).HasMaxLength(254);
            e.Property(x => x.VatAddress).HasMaxLength(500);
            e.Property(x => x.ProtectedIdentityNumber).HasColumnType("varbinary(max)");
            e.Property(x => x.PickupLocation).HasMaxLength(500).IsRequired();
            e.Property(x => x.ReturnLocation).HasMaxLength(500).IsRequired();
            e.Property(x => x.PaymentChoice).HasMaxLength(16).IsRequired();
            e.Property(x => x.ChargeableDays).HasPrecision(10, 4);
            foreach (var name in new[] { nameof(Booking.DailyRate), nameof(Booking.RentalAmount), nameof(Booking.DiscountAmount), nameof(Booking.DeliveryFee), nameof(Booking.TotalAmount), nameof(Booking.DueNow), nameof(Booking.DueAtPickup) })
                e.Property<decimal>(name).HasPrecision(18, 2);
        });
        modelBuilder.Entity<CompanySigningAsset>(e =>
        {
            e.ToTable("CompanySigningAssets");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.SignatureStorageKey).HasMaxLength(256).IsUnicode(false).IsRequired();
            e.Property(x => x.SealStorageKey).HasMaxLength(256).IsUnicode(false).IsRequired();
            e.Property(x => x.SignatureHash).HasColumnType("binary(32)").IsRequired();
            e.Property(x => x.SealHash).HasColumnType("binary(32)").IsRequired();
            e.Property(x => x.CreatedByReference).HasMaxLength(256).IsRequired();
            e.HasIndex(x => x.CreatedAtUtc);
        });
        modelBuilder.Entity<HandoverRecord>(e =>
        {
            e.ToTable("HandoverRecords");
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.CustomerSignatureStorageKey).HasMaxLength(256).IsUnicode(false).IsRequired();
            e.Property(x => x.CustomerSignatureHash).HasColumnType("binary(32)").IsRequired();
            e.Property(x => x.ReceiptSnapshotHash).HasColumnType("binary(32)").IsRequired();
            e.Property(x => x.ProtectedReceiptSnapshot).IsRequired();
            e.Property(x => x.CreatedByReference).HasMaxLength(256).IsRequired();
            e.HasOne<Booking>().WithOne().HasForeignKey<HandoverRecord>(x => x.BookingId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<CompanySigningAsset>().WithMany().HasForeignKey(x => x.CompanySigningAssetId).OnDelete(DeleteBehavior.Restrict);
        });
        modelBuilder.Entity<BookingDocument>(e =>
        {
            e.ToTable("BookingDocuments", t =>
            {
                t.HasCheckConstraint("CK_BookingDocuments_Kind", "[Kind] IN ('IdentityDocument','DrivingLicense')");
                t.HasCheckConstraint("CK_BookingDocuments_DeleteDates", "[DeletedAtUtc] IS NULL OR ([DeleteAfterUtc] IS NOT NULL AND [DeletedAtUtc] >= [DeleteAfterUtc])");
            });
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.Kind).HasMaxLength(20).IsUnicode(false).IsRequired();
            e.Property(x => x.StorageKey).HasMaxLength(256).IsUnicode(false).IsRequired();
            e.Property(x => x.MediaType).HasMaxLength(64).IsUnicode(false).IsRequired();
            e.Property(x => x.ContentHash).HasColumnType("binary(32)").IsRequired();
            e.Property(x => x.RowVersion).IsRowVersion();
            e.HasOne<Booking>().WithMany().HasForeignKey(x => x.BookingId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.BookingId, x.Kind }).IsUnique();
            e.HasIndex(x => x.StorageKey).IsUnique();
            e.HasIndex(x => x.DeleteAfterUtc).HasFilter("[DeletedAtUtc] IS NULL AND [DeleteAfterUtc] IS NOT NULL");
        });
        modelBuilder.Entity<SePayTransaction>(e =>
        {
            e.ToTable("SePayTransactions", t =>
            {
                t.HasCheckConstraint("CK_SePayTransactions_Amount", "[Amount] > 0");
                t.HasCheckConstraint("CK_SePayTransactions_Disposition", "[Disposition] IN ('Confirmed','Reconcile')");
            });
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.Amount).HasPrecision(18, 2);
            e.Property(x => x.Disposition).HasMaxLength(16).IsRequired();
            e.Property(x => x.ReconciliationReason).HasMaxLength(64).IsUnicode(false);
            e.HasOne<Booking>().WithMany().HasForeignKey(x => x.BookingId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.BookingId, "IX_SePayTransactions_OneConfirmedPerBooking")
                .HasFilter("[Disposition] = N'Confirmed' AND [BookingId] IS NOT NULL").IsUnique();
        });
        modelBuilder.Entity<PaymentReconciliationEvent>(e =>
        {
            e.ToTable("PaymentReconciliationEvents", t =>
            {
                t.HasCheckConstraint("CK_PaymentReconciliationEvents_Status", "[Status] IN ('InProgress','Handled','Reopened')");
                t.HasCheckConstraint("CK_PaymentReconciliationEvents_Sequence", "[Sequence] > 0");
            });
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.Status).HasMaxLength(16).IsUnicode(false).IsRequired();
            e.Property(x => x.Note).HasMaxLength(1000).IsRequired();
            e.Property(x => x.ActorReference).HasMaxLength(128).IsRequired();
            e.HasIndex(x => new { x.TransactionId, x.Sequence }).IsUnique();
            e.HasOne<SePayTransaction>().WithMany().HasForeignKey(x => x.TransactionId).OnDelete(DeleteBehavior.Restrict);
        });
        modelBuilder.Entity<BookingLocationSettings>(e =>
        {
            e.ToTable("BookingLocationSettings", t => t.HasCheckConstraint("CK_BookingLocationSettings_Singleton", "[Id] = 1"));
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.LocationsJson).HasMaxLength(25000).IsRequired();
            e.Property(x => x.RowVersion).IsRowVersion();
        });
        modelBuilder.Entity<DeliveryFeeSettings>(e =>
        {
            e.ToTable("DeliveryFeeSettings", t => t.HasCheckConstraint("CK_DeliveryFeeSettings_Singleton", "[Id] = 1"));
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.BandsJson).HasMaxLength(4096).IsRequired();
            e.Property(x => x.RowVersion).IsRowVersion();
        });
        modelBuilder.Entity<Inquiry>(e =>
        {
            e.ToTable("Inquiries");
            e.HasKey(x => x.Id);
            e.Property(x => x.CustomerName).HasMaxLength(150).IsRequired();
            e.Property(x => x.Phone).HasMaxLength(30).IsRequired();
            e.Property(x => x.VehicleInterest).HasMaxLength(200).IsRequired();
            e.Property(x => x.PickupLocation).HasMaxLength(500).IsRequired();
            e.Property(x => x.Note).HasMaxLength(1000).IsRequired();
            e.HasIndex(x => new { x.CreatedAtUtc, x.Id });
        });
        modelBuilder.Entity<SystemSettings>(e =>
        {
            e.ToTable("SystemSettings", t => t.HasCheckConstraint("CK_SystemSettings_Singleton", "[Id] = 1"));
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.Property(x => x.CompanyName).HasMaxLength(200);
            e.Property(x => x.TaxCode).HasMaxLength(50);
            e.Property(x => x.LogoUrl).HasMaxLength(2048);
            e.Property(x => x.FaviconUrl).HasMaxLength(2048);
            e.Property(x => x.FacebookUrl).HasMaxLength(2048);
            e.Property(x => x.YoutubeUrl).HasMaxLength(2048);
            e.Property(x => x.InstagramUrl).HasMaxLength(2048);
            e.Property(x => x.Hotline).HasMaxLength(50);
            e.Property(x => x.ZaloUrl).HasMaxLength(2048);
            e.Property(x => x.Email).HasMaxLength(254);
            e.Property(x => x.OpeningHours).HasMaxLength(500);
            e.Property(x => x.Address).HasMaxLength(500);
            e.Property(x => x.DisplayAddress).HasMaxLength(500);
            e.Property(x => x.OfferOneImageUrl).HasMaxLength(2048);
            e.Property(x => x.OfferTwoImageUrl).HasMaxLength(2048);
            e.Property(x => x.OfferOneTag).HasMaxLength(200);
            e.Property(x => x.OfferOneTitle).HasMaxLength(200);
            e.Property(x => x.OfferOneDescription).HasMaxLength(500);
            e.Property(x => x.OfferTwoTag).HasMaxLength(200);
            e.Property(x => x.OfferTwoTitle).HasMaxLength(200);
            e.Property(x => x.OfferTwoDescription).HasMaxLength(500);
            e.Property(x => x.OfferOnePercent).HasPrecision(5, 2);
            e.Property(x => x.OfferTwoPercent).HasPrecision(5, 2);
            e.Property(x => x.RowVersion).IsRowVersion();
        });
        modelBuilder.Entity<Article>(e =>
        {
            e.ToTable("Articles", t => t.HasCheckConstraint("CK_Articles_DisplayOrder", "[DisplayOrder] > 0"));
            e.HasKey(x => x.Id);
            e.Property(x => x.Title).HasMaxLength(200).IsRequired();
            e.Property(x => x.Content).HasMaxLength(50000).IsRequired();
            e.Property(x => x.Slug).HasMaxLength(220).IsUnicode(false);
            e.HasIndex(x => x.Slug).IsUnique().HasFilter("[Slug] IS NOT NULL");
            e.Property(x => x.Topic).HasMaxLength(200);
            e.Property(x => x.Summary).HasMaxLength(1000);
            e.Property(x => x.SeoTitle).HasMaxLength(200);
            e.Property(x => x.SeoDescription).HasMaxLength(300);
            e.HasOne<ArticleMedia>().WithMany().HasForeignKey(x => x.CoverMediaId).OnDelete(DeleteBehavior.Restrict);
            e.Property(x => x.CreatedByReference).HasMaxLength(128).IsRequired();
            e.Property(x => x.RowVersion).IsRowVersion();
            e.HasIndex(x => x.DisplayOrder);
        });
        foreach (var entity in modelBuilder.Model.GetEntityTypes())
        {
            var key = entity.FindPrimaryKey();
            if (key?.Properties.Count == 1 && key.Properties[0].ClrType == typeof(Guid) && key.Properties[0].Name == "Id")
                modelBuilder.Entity(entity.ClrType).Property("Id").ValueGeneratedNever();
        }
    }
}
