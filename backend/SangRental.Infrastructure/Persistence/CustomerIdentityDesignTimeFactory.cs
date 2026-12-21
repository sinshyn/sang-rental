using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace SangRental.Infrastructure.Persistence;

// Used only by EF tooling to generate migrations; it does not open a connection.
public sealed class CustomerIdentityDesignTimeFactory : IDesignTimeDbContextFactory<CustomerIdentityDbContext>
{
    public CustomerIdentityDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<CustomerIdentityDbContext>()
            .UseSqlServer("Server=localhost;Database=SangRentalDesignTime;Integrated Security=true;TrustServerCertificate=true")
            .Options;
        return new CustomerIdentityDbContext(options);
    }
}
