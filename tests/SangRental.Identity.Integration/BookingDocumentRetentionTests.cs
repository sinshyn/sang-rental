using SangRental.Domain.CatalogFleet;
using SangRental.Infrastructure.Security;
using Microsoft.AspNetCore.DataProtection;

internal static partial class IdentityIntegrationRunner
{
    private static void VerifyBookingDocumentRetention()
    {
        var receivedAt = new DateTimeOffset(2026, 12, 20, 10, 0, 0, TimeSpan.Zero);
        Check(VehicleReturnMilestones.RecordReceipt(VehicleReturnMilestones.Active, receivedAt, receivedAt) == VehicleReturnMilestones.ReturnInspection,
            "Actual receipt starts return inspection");
        Check(VehicleReturnMilestones.CompleteInspection(VehicleReturnMilestones.ReturnInspection, true, true, true, false) == VehicleReturnMilestones.UsageCompleted,
            "Inspected return with evidence and both confirmations completes usage");
        foreach (var action in new Action[] {
            () => VehicleReturnMilestones.RecordReceipt(VehicleReturnMilestones.Active, receivedAt.AddMinutes(1), receivedAt),
            () => VehicleReturnMilestones.RecordReceipt("Confirmed", receivedAt, receivedAt),
            () => VehicleReturnMilestones.CompleteInspection(VehicleReturnMilestones.ReturnInspection, false, true, true, false),
            () => VehicleReturnMilestones.CompleteInspection(VehicleReturnMilestones.ReturnInspection, true, false, true, false),
            () => VehicleReturnMilestones.CompleteInspection(VehicleReturnMilestones.ReturnInspection, true, true, false, false) })
        {
            var rejected = false;
            try { action(); } catch (InvalidOperationException) { rejected = true; }
            Check(rejected, "Invalid return milestone rejected");
        }
        var terminal = new DateTimeOffset(2026, 12, 21, 14, 30, 0, TimeSpan.FromHours(7));
        var expected = terminal.ToUniversalTime().AddDays(60);
        Check(BookingDocumentRetention.DeleteAfter(terminal, null, null) == expected, "Returned booking retention");
        Check(BookingDocumentRetention.DeleteAfter(null, terminal, null) == expected, "Cancelled booking retention");
        Check(BookingDocumentRetention.DeleteAfter(null, null, terminal) == expected, "Expired booking retention");
        Check(BookingDocumentRetention.DeleteAfter(null, null, null) is null, "No terminal event means no expiry");
        try
        {
            _ = BookingDocumentRetention.DeleteAfter(terminal, terminal, null);
            throw new InvalidOperationException("Conflicting terminal events were accepted.");
        }
        catch (InvalidOperationException e) when (e.Message == "A booking cannot have multiple terminal retention events.") { }
        var protection = new EphemeralDataProtectionProvider();
        var clock = new BookingTestClock(terminal);
        var service = new BookingDocumentUploadToken(protection, clock);
        var bookingId = Guid.NewGuid();
        var token = service.Issue(bookingId, terminal.AddMinutes(15));
        Check(service.IsValid(token, bookingId), "Document token accepted for its booking");
        Check(!service.IsValid(token, Guid.NewGuid()), "Document token rejected for another booking");
        Check(!service.IsValid(token + "x", bookingId), "Tampered document token rejected");
        Check(!new BookingDocumentUploadToken(protection, new BookingTestClock(terminal.AddMinutes(15))).IsValid(token, bookingId), "Expired document token rejected");
        Console.WriteLine("PASS booking document retention policy");
    }
}
