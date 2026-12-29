using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;

namespace SangRental.Infrastructure.Persistence;

/// <summary>Protects the immutable server-generated receipt attached to a handover.</summary>
public sealed class HandoverReceiptProtection(IDataProtectionProvider provider)
{
    private readonly IDataProtector protector = provider.CreateProtector("SangRental.HandoverReceipt.v1");

    public (byte[] ProtectedBytes, byte[] Hash) Protect<T>(Guid bookingId, T snapshot)
    {
        if (bookingId == Guid.Empty) throw new ArgumentException("Booking is required.", nameof(bookingId));
        var bytes = JsonSerializer.SerializeToUtf8Bytes(snapshot);
        return (protector.CreateProtector(bookingId.ToString("N")).Protect(bytes), SHA256.HashData(bytes));
    }

    public byte[] Unprotect(Guid bookingId, byte[] protectedBytes, byte[] expectedHash)
    {
        if (bookingId == Guid.Empty) throw new ArgumentException("Booking is required.", nameof(bookingId));
        var bytes = protector.CreateProtector(bookingId.ToString("N")).Unprotect(protectedBytes);
        if (!CryptographicOperations.FixedTimeEquals(SHA256.HashData(bytes), expectedHash))
            throw new CryptographicException("Handover receipt integrity check failed.");
        return bytes;
    }
}
