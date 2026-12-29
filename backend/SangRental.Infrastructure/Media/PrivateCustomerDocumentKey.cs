using SangRental.Application.Media;

namespace SangRental.Infrastructure.Media;

internal static class PrivateCustomerDocumentKey
{
    private static readonly string[] Extensions = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp"];

    public static string Reserve(MediaPurpose purpose, string extension, DateTimeOffset now)
    {
        if (purpose is not (MediaPurpose.IdentityDocument or MediaPurpose.DrivingLicense or MediaPurpose.CustomerAvatar) || !Extensions.Contains(extension, StringComparer.Ordinal))
            throw new MediaValidationException("media.invalid_storage_key");
        return $"private/{purpose}/{now:yyyy/MM/dd}/{Guid.CreateVersion7(now):N}{extension}";
    }

    public static void ValidateMedia(string key, PreparedMedia media)
    {
        if (media.Purpose is not (MediaPurpose.IdentityDocument or MediaPurpose.DrivingLicense or MediaPurpose.CustomerAvatar)
            || !Extensions.Contains(media.Extension, StringComparer.Ordinal)
            || !key.StartsWith($"private/{media.Purpose}/", StringComparison.Ordinal)
            || !key.EndsWith(media.Extension, StringComparison.Ordinal))
            throw new MediaValidationException("media.invalid_storage_key");
    }
}
