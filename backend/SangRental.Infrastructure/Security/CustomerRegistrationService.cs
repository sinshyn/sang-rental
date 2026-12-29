using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using SangRental.Infrastructure.Notifications;
using SangRental.Infrastructure.Persistence;

namespace SangRental.Infrastructure.Security;

/// <summary>Creates the identity and encrypted notification in a single database transaction.</summary>
public sealed class CustomerRegistrationService(CustomerIdentityDbContext db, UserManager<CustomerUser> users,
    IDataProtectionProvider protection, TimeProvider clock)
{
    private readonly IDataProtector protector = protection.CreateProtector("SangRental.NotificationOutbox.v1");

    public async Task<IdentityResult> RegisterAsync(string username, string email, string password, string phone,
        CancellationToken ct)
    {
        if (!CustomerUsername.TryNormalize(username, out var normalizedUsername) || string.IsNullOrWhiteSpace(email)
            || email.Length > 254 || !new EmailAddressAttribute().IsValid(email) || string.IsNullOrEmpty(password)
            || password.Length > 256 || !CustomerPhone.TryNormalize(phone, out var normalizedPhone)) throw new ValidationException();

        if (await CustomerPhoneLookup.ExistsAsync(db, protection, normalizedPhone, null, ct))
            return IdentityResult.Failed(new IdentityError { Code = "DuplicatePhone" });

        if (await IsGoogleEmailAsync(email))
            return IdentityResult.Failed(new IdentityError { Code = "GoogleEmailDuplicate" });

        var user = new CustomerUser { UserName = normalizedUsername, Email = email.Trim(), PhoneNumber = phone.Trim(), NormalizedPhone = normalizedPhone, LockoutEnabled = true, CreatedAtUtc = clock.GetUtcNow().UtcDateTime };
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
        IdentityResult created;
        try { created = await users.CreateAsync(user, password); }
        catch (DbUpdateException exception) when (exception.InnerException is SqlException { Number: 2601 or 2627 })
        {
            // A concurrent registration can win the unique username/email constraint.
            await transaction.RollbackAsync(ct);
            await transaction.DisposeAsync();
            if (await db.Users.AsNoTracking().AnyAsync(x => x.NormalizedPhone == normalizedPhone, ct)) return IdentityResult.Failed(new IdentityError { Code = "DuplicatePhone" });
            if (await IsGoogleEmailAsync(email)) return IdentityResult.Failed(new IdentityError { Code = "GoogleEmailDuplicate" });
            return IdentityResult.Failed(new IdentityError { Code = "DuplicateUserName" });
        }
        if (!created.Succeeded)
        {
            await transaction.RollbackAsync(ct);
            await transaction.DisposeAsync();
            return await IsGoogleEmailAsync(email) ? IdentityResult.Failed(new IdentityError { Code = "GoogleEmailDuplicate" }) : created;
        }

        var message = new BrevoEmail(Guid.NewGuid(), user.Email!, "\u0110\u0103ng k\u00fd t\u00e0i kho\u1ea3n SangRental th\u00e0nh c\u00f4ng",
            $"B\u1ea1n \u0111\u00e3 \u0111\u0103ng k\u00fd t\u00e0i kho\u1ea3n SangRental th\u00e0nh c\u00f4ng.\nT\u00ean \u0111\u0103ng nh\u1eadp: {user.UserName}\nVui l\u00f2ng \u0111\u0103ng nh\u1eadp b\u1eb1ng t\u00ean \u0111\u0103ng nh\u1eadp v\u00e0 m\u1eadt kh\u1ea9u b\u1ea1n \u0111\u00e3 t\u1ea1o \u0111\u1ec3 nh\u1eadn nhi\u1ec1u quy\u1ec1n l\u1ee3i h\u01a1n.");
        var payload = protector.Protect(JsonSerializer.SerializeToUtf8Bytes(message));
        var now = clock.GetUtcNow().UtcDateTime;
        var status = "Pending";
        // Persist the notification and account atomically; the payload never contains the password.
        await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO [sangrental].[NotificationOutbox] ([Id], [EncryptedPayload], [Status], [Attempts], [CreatedAtUtc], [NextAttemptAtUtc]) VALUES ({message.MessageId}, {payload}, {status}, {0}, {now}, {now})", ct);
        await transaction.CommitAsync(ct);
        return IdentityResult.Success;
    }

    private async Task<bool> IsGoogleEmailAsync(string email)
    {
        var owner = await users.FindByEmailAsync(email.Trim());
        return owner is not null && (await users.GetLoginsAsync(owner)).Any(login => login.LoginProvider == "Google");
    }

    public async Task<bool> ConfirmEmailAsync(Guid userId, string encodedToken)
    {
        if (userId == Guid.Empty || string.IsNullOrEmpty(encodedToken) || encodedToken.Length > 8192) return false;
        byte[] tokenBytes;
        try { tokenBytes = WebEncoders.Base64UrlDecode(encodedToken); }
        catch (FormatException) { return false; }
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
        var user = await users.FindByIdAsync(userId.ToString("D"));
        if (user is null || user.EmailConfirmed) return false;
        var token = System.Text.Encoding.UTF8.GetString(tokenBytes);
        var result = await users.ConfirmEmailAsync(user, token);
        if (!result.Succeeded || !(await users.UpdateSecurityStampAsync(user)).Succeeded) return false;
        await transaction.CommitAsync();
        return true;
    }
}
