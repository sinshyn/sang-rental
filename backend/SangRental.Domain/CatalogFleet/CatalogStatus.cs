namespace SangRental.Domain.CatalogFleet;

/// <summary>Trạng thái sử dụng thống nhất cho phân loại và mẫu xe.</summary>
public static class CatalogStatus
{
    public const string Active = "Active";
    public const string Paused = "Paused";
    public const string Discontinued = "Discontinued";

    public static bool IsValid(string? status) => status is Active or Paused or Discontinued;

    public static IReadOnlyList<ModelStatusChange> ChangeModelsForCategory(
        string categoryBefore, string categoryAfter, IEnumerable<ModelStatusChange> models)
    {
        ArgumentNullException.ThrowIfNull(models);
        if (!IsValid(categoryBefore) || !IsValid(categoryAfter))
            throw new ArgumentException("Invalid catalog status.");
        // Calculate the entire batch before callers mutate tracked entities.
        // An invalid snapshot must not leave a partially changed category.
        return models.Select(model =>
        {
            var changed = ChangeForCategory(categoryBefore, categoryAfter,
                model.Status, model.BeforeCategoryInactive);
            return model with { Status = changed.Status, BeforeCategoryInactive = changed.BeforeCategoryInactive };
        }).ToArray();
    }

    /// <summary>
    /// Giữ trạng thái ban đầu trong toàn bộ thời gian phân loại không hoạt động.
    /// Caller lưu kết quả cùng trạng thái phân loại trong một transaction.
    /// </summary>
    public static (string Status, string? BeforeCategoryInactive) ChangeForCategory(
        string categoryBefore, string categoryAfter, string modelStatus, string? beforeCategoryInactive)
    {
        if (!IsValid(categoryBefore) || !IsValid(categoryAfter) || !IsValid(modelStatus)
            || (beforeCategoryInactive is not null && !IsValid(beforeCategoryInactive)))
            throw new ArgumentException("Invalid catalog status.");

        if (categoryBefore == categoryAfter)
            return (modelStatus, beforeCategoryInactive);

        if (categoryBefore == Active && categoryAfter != Active)
        {
            if (beforeCategoryInactive is not null)
                throw new InvalidOperationException("Unexpected saved model status for an active category.");
            return (categoryAfter, modelStatus);
        }

        if (categoryBefore != Active && categoryAfter == Active)
        {
            if (beforeCategoryInactive is null)
                throw new InvalidOperationException("The model's previous status is missing.");
            return (beforeCategoryInactive, null);
        }

        if (beforeCategoryInactive is null)
            throw new InvalidOperationException("The model's previous status is missing.");
        return (categoryAfter, beforeCategoryInactive);
    }
}

public sealed record ModelStatusChange(Guid ModelId, string Status, string? BeforeCategoryInactive);
