using Microsoft.AspNetCore.Identity;

namespace SangRental.Infrastructure.Security;

// Customer identities are deliberately stored separately from administrative users.
public sealed class CustomerUser : IdentityUser<Guid>
{
    public CustomerUser() => Id = Guid.CreateVersion7();
}
