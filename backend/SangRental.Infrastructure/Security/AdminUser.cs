using Microsoft.AspNetCore.Identity;

namespace SangRental.Infrastructure.Security;

public sealed class AdminUser : IdentityUser<Guid>
{
    public AdminUser() => Id = Guid.CreateVersion7();
    public bool IsActive { get; set; } = true;
}

public sealed class AdminSecurityEvent
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid? UserId { get; set; }
    public string ActionCode { get; set; } = null!;
    public DateTime OccurredAtUtc { get; set; }
}
