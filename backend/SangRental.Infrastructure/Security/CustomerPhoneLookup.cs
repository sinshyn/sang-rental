using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Infrastructure.Security;

// Existing encrypted profiles cannot be backfilled by a SQL migration alone.
public static class CustomerPhoneLookup
{
    public static async Task<bool> ExistsAsync(CustomerIdentityDbContext db, IDataProtectionProvider protection, string normalized, Guid? except, CancellationToken ct)
    {
        if (await db.Users.AsNoTracking().AnyAsync(x => x.Id != except && x.NormalizedPhone == normalized, ct)) return true;
        var legacy = db.Users.AsNoTracking().Where(x => x.Id != except && x.NormalizedPhone == null && (x.PhoneNumber != null || x.ProtectedProfile != null))
            .Select(x => new { x.PhoneNumber, x.ProtectedProfile }).AsAsyncEnumerable();
        var protector = protection.CreateProtector("SangRental.CustomerProfile.v1");
        await foreach (var user in legacy.WithCancellation(ct))
        {
            if (CustomerPhone.TryNormalize(user.PhoneNumber, out var number) && number == normalized) return true;
            if (user.ProtectedProfile is null) continue;
            using var json = JsonDocument.Parse(protector.Unprotect(user.ProtectedProfile));
            if (json.RootElement.TryGetProperty("Phone", out var phone) && phone.ValueKind == JsonValueKind.String && CustomerPhone.TryNormalize(phone.GetString(), out number) && number == normalized) return true;
        }
        return false;
    }
}
