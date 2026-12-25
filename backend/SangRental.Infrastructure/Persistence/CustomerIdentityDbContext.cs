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
    }
}
