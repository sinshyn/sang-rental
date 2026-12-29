using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using SangRental.Infrastructure.Security;

namespace SangRental.Infrastructure.Persistence;

// Separate Identity tables and context prevent customer accounts from acquiring admin roles.
public sealed class CustomerIdentityDbContext(DbContextOptions<CustomerIdentityDbContext> options)
    : IdentityUserContext<CustomerUser, Guid>(options)
{
    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.Entity<CustomerUser>(entity =>
        {
            entity.ToTable("Users", "customer_identity");
            entity.Property(user => user.IsActive).HasDefaultValue(true);
            entity.HasIndex(user => user.NormalizedEmail).IsUnique().HasFilter("[NormalizedEmail] IS NOT NULL");
            entity.Property(user => user.NormalizedPhone).HasMaxLength(15);
            entity.HasIndex(user => user.NormalizedPhone).IsUnique().HasFilter("[NormalizedPhone] IS NOT NULL");
        });
        builder.Entity<IdentityUserClaim<Guid>>().ToTable("UserClaims", "customer_identity");
        builder.Entity<IdentityUserLogin<Guid>>(entity =>
        {
            entity.ToTable("UserLogins", "customer_identity");
            entity.Property(login => login.LoginProvider).HasMaxLength(128);
            entity.Property(login => login.ProviderKey).HasMaxLength(128);
        });
        builder.Entity<IdentityUserToken<Guid>>(entity =>
        {
            entity.ToTable("UserTokens", "customer_identity");
            entity.Property(token => token.LoginProvider).HasMaxLength(128);
            entity.Property(token => token.Name).HasMaxLength(128);
        });
        builder.Entity<CustomerProfileDocument>(entity =>
        {
            entity.ToTable("ProfileDocuments", "customer_identity");
            entity.HasKey(document => document.Id);
            entity.Property(document => document.Kind).HasMaxLength(24).IsRequired();
            entity.Property(document => document.StorageKey).HasMaxLength(300).IsRequired();
            entity.Property(document => document.MediaType).HasMaxLength(100).IsRequired();
            entity.Property(document => document.State).HasMaxLength(16).IsRequired();
            entity.HasIndex(document => document.StorageKey).IsUnique();
            entity.HasIndex(document => new { document.CustomerId, document.Kind }).IsUnique().HasFilter("[State] = 'Active'");
            entity.HasIndex(document => document.State);
        });
    }
}
