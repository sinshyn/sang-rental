using System.Linq.Expressions;

namespace SangRental.Domain.Pricing;

public static class VoucherScope
{
    /// <summary>Restricts a public quote to visible, enabled vouchers for its model and category.</summary>
    public static Expression<Func<Voucher, bool>> VisibleFor(Guid modelId, Guid categoryId) => voucher =>
        !voucher.IsDeleted && voucher.IsEnabled && voucher.IsVisible
        && (voucher.VehicleModelId == null || voucher.VehicleModelId == modelId)
        && (voucher.VehicleCategoryId == null || voucher.VehicleCategoryId == categoryId);
}
