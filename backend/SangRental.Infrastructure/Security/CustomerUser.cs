using Microsoft.AspNetCore.Identity;

namespace SangRental.Infrastructure.Security;

// Customer identities are deliberately stored separately from administrative users.
public sealed class CustomerUser : IdentityUser<Guid>
{
    public CustomerUser() => Id = Guid.CreateVersion7();
    public DateTime? CreatedAtUtc { get; set; }
    public bool IsActive { get; set; } = true;
    public byte[]? ProtectedProfile { get; set; }
    public string? NormalizedPhone { get; set; }
}
