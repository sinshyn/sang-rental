using SangRental.Domain.CatalogFleet;

foreach (var original in new[] { CatalogStatus.Active, CatalogStatus.Paused, CatalogStatus.Discontinued })
{
    var paused = CatalogStatus.ChangeForCategory(CatalogStatus.Active, CatalogStatus.Paused, original, null);
    Check(paused == (CatalogStatus.Paused, original), "Lưu trạng thái khi tạm dừng");
    var discontinued = CatalogStatus.ChangeForCategory(CatalogStatus.Paused, CatalogStatus.Discontinued, paused.Status, paused.BeforeCategoryInactive);
    Check(discontinued == (CatalogStatus.Discontinued, original), "Giữ trạng thái gốc khi ngưng hoạt động");
    var restored = CatalogStatus.ChangeForCategory(CatalogStatus.Discontinued, CatalogStatus.Active, discontinued.Status, discontinued.BeforeCategoryInactive);
    Check(restored == (original, null), "Khôi phục trạng thái gốc");

    var inactive = CatalogStatus.ChangeForCategory(CatalogStatus.Active, CatalogStatus.Discontinued, original, null);
    var switched = CatalogStatus.ChangeForCategory(CatalogStatus.Discontinued, CatalogStatus.Paused, inactive.Status, inactive.BeforeCategoryInactive);
    Check(CatalogStatus.ChangeForCategory(CatalogStatus.Paused, CatalogStatus.Active, switched.Status, switched.BeforeCategoryInactive) == (original, null),
        "Khôi phục sau khi ngưng rồi tạm dừng");
}

try
{
    CatalogStatus.ChangeForCategory(CatalogStatus.Paused, CatalogStatus.Active, CatalogStatus.Paused, null);
    throw new Exception("Phải từ chối khôi phục khi thiếu trạng thái gốc.");
}
catch (InvalidOperationException) { }

try
{
    CatalogStatus.ChangeForCategory(CatalogStatus.Active, "Invalid", CatalogStatus.Active, null);
    throw new Exception("Phải từ chối trạng thái không hợp lệ.");
}
catch (ArgumentException) { }

var batch = new[]
{
    new ModelStatusChange(1, CatalogStatus.Active, null),
    new ModelStatusChange(2, CatalogStatus.Discontinued, null)
};
var pausedBatch = CatalogStatus.ChangeModelsForCategory(CatalogStatus.Active, CatalogStatus.Paused, batch);
Check(pausedBatch[0] == new ModelStatusChange(1, CatalogStatus.Paused, CatalogStatus.Active), "Lưu trạng thái mẫu đang hoạt động");
Check(pausedBatch[1] == new ModelStatusChange(2, CatalogStatus.Paused, CatalogStatus.Discontinued), "Lưu trạng thái mẫu ngưng hoạt động");
var restoredBatch = CatalogStatus.ChangeModelsForCategory(CatalogStatus.Paused, CatalogStatus.Active, pausedBatch);
Check(restoredBatch.SequenceEqual(batch), "Khôi phục trạng thái riêng của từng mẫu");

try
{
    CatalogStatus.ChangeModelsForCategory("Invalid", CatalogStatus.Active, Array.Empty<ModelStatusChange>());
    throw new Exception("Phải từ chối trạng thái phân loại không hợp lệ ngay cả khi không có mẫu xe.");
}
catch (ArgumentException) { }

Console.WriteLine("Catalog status transition checks passed.");

static void Check(bool condition, string name)
{
    if (!condition) throw new Exception(name);
}
