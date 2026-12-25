namespace SangRental.Domain.CatalogFleet;

/// <summary>Rules for recording actual receipt and completing the vehicle return inspection.</summary>
public static class VehicleReturnMilestones
{
    public const string Active = "Active";
    public const string ReturnInspection = "ReturnInspection";
    public const string UsageCompleted = "UsageCompleted";

    public static string RecordReceipt(string status, DateTimeOffset receivedAt, DateTimeOffset now)
    {
        if (status != Active || receivedAt == default || receivedAt > now)
            throw new InvalidOperationException("Invalid vehicle return receipt.");
        return ReturnInspection;
    }

    public static string CompleteInspection(string status, bool inspectionCompleted,
        bool evidencePresent, bool bothPartiesConfirmed, bool exceptionResolved)
    {
        if (status != ReturnInspection || !inspectionCompleted || !evidencePresent
            || (!bothPartiesConfirmed && !exceptionResolved))
            throw new InvalidOperationException("Return inspection is incomplete.");
        return UsageCompleted;
    }
}
