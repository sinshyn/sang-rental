namespace SangRental.Infrastructure.Media;

public sealed class MediaOptions
{
    public int PublicCacheSeconds { get; set; } = 300;
    public R2Options R2 { get; set; } = new();
    public bool Enabled { get; set; } = true;
    // Both API/Admin projects are two levels below the repository root in Development.
    public string RootPath { get; set; } = "../../artifacts/media";
    public long MaxUploadBytes { get; set; } = 10 * 1024 * 1024;
    public long MaxPixels { get; set; } = 20_000_000;
    public int MaxDimension { get; set; } = 10_000;
    public string ContentFormat { get; set; } = "webp";
    public int Quality { get; set; } = 82;
}

public sealed class R2Options
{
    public string Endpoint { get; set; } = "";
    public string Bucket { get; set; } = "";
    public string AccessKeyId { get; set; } = "";
    public string SecretAccessKey { get; set; } = "";
    public int TimeoutSeconds { get; set; } = 30;
}
