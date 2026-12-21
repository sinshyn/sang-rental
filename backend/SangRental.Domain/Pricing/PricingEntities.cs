namespace SangRental.Domain.Pricing;

/// <summary>A price is immutable after creation except for closing its effective interval.</summary>
public sealed class ModelDailyPrice
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid VehicleModelId { get; set; }
    public decimal DailyRate { get; set; }
    public DateTime EffectiveFromUtc { get; set; }
    public DateTime? EffectiveToUtc { get; set; }
    public string CreatedByReference { get; set; } = null!;
    public byte[] RowVersion { get; set; } = null!;
}

/// <summary>Each voucher belongs to one group; at most one voucher in a group may be selected.</summary>
public sealed class Voucher
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public string Code { get; set; } = null!;
    public string GroupName { get; set; } = null!;
    public string EligibilityKind { get; set; } = "Duration";
    public decimal DiscountPercent { get; set; }
    public decimal MinimumChargeableDays { get; set; }
    public int? UsageLimit { get; set; }
    public Guid? VehicleCategoryId { get; set; }
    public Guid? VehicleModelId { get; set; }
    public bool IsEnabled { get; set; }
    public bool IsVisible { get; set; }
    public bool IsDeleted { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public string CreatedByReference { get; set; } = null!;
    public DateTime? UpdatedAtUtc { get; set; }
    public string? UpdatedByReference { get; set; }
    public byte[] RowVersion { get; set; } = null!;
}

/// <summary>A confirmed booking's use of a voucher. Records are retained with the voucher.</summary>
public sealed class VoucherUsage
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public Guid VoucherId { get; set; }
    public Guid BookingId { get; set; }
    public DateTime ConfirmedAtUtc { get; set; }
}

public sealed class RentalSurchargePolicy
{
    public Guid Id { get; set; } = Guid.CreateVersion7();
    public int SingletonKey { get; set; } = 1;
    public int FirstThresholdMinutes { get; set; }
    public decimal FirstPercent { get; set; }
    public int SecondThresholdMinutes { get; set; }
    public decimal SecondPercent { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    public string UpdatedByReference { get; set; } = null!;
    public byte[] RowVersion { get; set; } = null!;
}

/// <summary>Optional custom thresholds for a single model; absence means whole-day rounding.</summary>
public sealed class ModelSurchargePolicy
{
    public Guid VehicleModelId { get; set; }
    public int FirstThresholdMinutes { get; set; }
    public decimal FirstPercent { get; set; }
    public int SecondThresholdMinutes { get; set; }
    public decimal SecondPercent { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    public string UpdatedByReference { get; set; } = null!;
    public byte[] RowVersion { get; set; } = null!;
}
