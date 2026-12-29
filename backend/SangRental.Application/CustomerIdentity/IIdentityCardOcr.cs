namespace SangRental.Application.CustomerIdentity;

public interface IIdentityCardOcr
{
    Task<IdentityCardFields> RecognizeAsync(byte[] image, CancellationToken ct);
}
