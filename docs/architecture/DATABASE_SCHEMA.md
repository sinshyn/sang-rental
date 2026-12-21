# Database schema hiện hành theo code

## Bổ sung giá và voucher — đang triển khai

Trong working tree có migration `20261205085125_PricingAndVouchers`: `ModelDailyPrices` lưu giá ngày theo mẫu và khoảng hiệu lực, index lọc bảo đảm tối đa một giá hiện hành; `Vouchers` lưu mã, nhóm, điều kiện, phần trăm, ngưỡng và phạm vi; `RentalSurchargePolicies` lưu cấu hình ngưỡng giờ lẻ. Migration Up chỉ tạo bảng và index, không tự điền giá mẫu hoặc voucher. **Chưa áp dụng và chưa kiểm thử migration này trên database**; không suy ra schema runtime đã có các bảng này. Snapshot giá booking và lịch sử khách hàng/thanh toán chưa có trong schema.

Nguồn đối chiếu: `CatalogFleetModelConfiguration.cs`, `SangRentalDbContextModelSnapshot.cs`, migration `UnifyCatalogStatus` và `ContentMedia`. Đây là schema trong working tree, không chứng minh schema database đang chạy khớp code. Chi tiết cột, FK, index và CHECK lấy từ các file EF trên; [ERD](DATABASE_ERD.md) chỉ là bản đọc nhanh.

## Schema trong code

- `sangrental`: `CatalogFleetAuditEvents`, `ContentMedia`, `MaintenanceChecklistItems`, `MaintenanceEpisodes`, `MaintenanceTaskTemplates`, `PhysicalVehicles`, `VehicleBrands`, `VehicleCategories`, `VehicleCategoryTranslations`, `VehicleInspections`, `VehicleModels`, `VehicleModelImages`, `VehicleModelImageTranslations`, `VehicleModelSpecifications`, `VehicleModelTranslations`, `VehicleOperationalStatusHistories`, `VehicleRegistrations`.
- `identity`: `Roles`, `RoleClaims`, `UserClaims`, `UserLogins`, `UserRoles`, `UserTokens`, `SecurityEvents`, `Users`.
- Category và model dùng `Status` Active/Paused/Discontinued; model có `StatusBeforeCategoryInactive`. Brand dùng lifecycle Active/Retired. Translation dùng locale vi/en/ko/zh-CN/ja/th, khóa theo chủ thể/locale, slug unique theo locale.
- Record có rowversion; các index duy nhất gồm code, biển hiện hành theo xe và theo jurisdiction/biển, ảnh chính theo model. VIN có index không unique. Ràng buộc overlap và các guard xuyên bảng cần xử lý transaction/application, không suy ra từ index.
- `ContentMedia` có GUID, storage key, media type, length, thời điểm/người tạo; CHECK yêu cầu đúng một chủ sở hữu category hoặc model, FK restrict. Migration `20261203152818_ContentMedia` có trong code; **NEED_REVIEW:** chưa có bằng chứng xác minh đã áp dụng database.
- Migrations `RemoveCatalogImageMetadata`, `RemoveImageApproval` và `UnifyCatalogStatus` thay đổi schema; migration cuối có DELETE hàng loạt. SQL được lưu [DESTRUCTIVE — REVIEW ONLY](../archive/migrations/STATUS_UNIFICATION_MIGRATION_REVIEW.sql), không thực thi từ tài liệu.

## Trạng thái database đã ghi nhận

Nhật ký 02/12/2026 ghi `SangRentalFreshTest_20261202` đã áp dụng 6 migration đến `UnifyCatalogStatus`, xác nhận bằng lịch sử migration. Nhật ký cũng ghi ba migration mới đã áp dụng nhầm vào `SangRentalDb`; số dữ liệu bị xóa không được xác minh. Đây là bằng chứng lịch sử, không phải kiểm tra database hiện tại; [nhật ký](../planning/PROGRESS_LOG.md). Không suy ra `ContentMedia` đã được áp dụng. Không kết nối hoặc thay đổi database trong lần chỉnh tài liệu này.

## Quyết định và mô hình tương lai

Q1–Q39 và các thay đổi thứ tự quyết định được bảo toàn trong [decision log](../decisions/PHASE_3_SCHEMA_DECISION_LOG.md), [proposal gốc](../archive/PHASE_3_CATALOG_FLEET_SCHEMA_PROPOSAL.md) và [review Q39](../archive/PHASE_3_FIRST_MIGRATION_REVIEW.md). Hành vi được phê duyệt không mặc nhiên phê duyệt mọi mapping vật lý trong proposal. Các câu hỏi [OPEN](../decisions/OPEN_QUESTIONS.md) và CR vẫn giữ nguyên.

Năm entity giá/discount/rental policy/buffer trong proposal là thiết kế lát sau, không nằm trong migration đầu; Booking, Payment, allocation, handover và các module tương lai không được suy là đã hiện thực. Xem bản gốc để tra data dictionary và các thiết kế chưa triển khai; không dùng revision bị thay thế làm schema chạy thực tế. Q25 đã sửa, Q26 cũ bị hủy; tuân thủ quyết định mới. **NEED_REVIEW:** đối chiếu từng hành vi đã duyệt với code khi triển khai module phụ thuộc.

## Bổ sung hồ sơ xe — 17/12/2026

Migration `20261217040450_PhysicalVehicleIntake` bổ sung số máy, hạn bảo hiểm, hạn đăng kiểm và ghi chú tùy chọn vào `PhysicalVehicles`, cùng bảng `PhysicalVehicleMedia` tham chiếu ảnh xe hoặc ảnh giấy đăng ký. Up chỉ thêm cột/bảng/index, Down có thao tác xóa và không được tự chạy. Đã áp Up trên database test `SangRentalAdminNextTest_20261206` theo phê duyệt; chưa xác minh hoặc áp dụng trên database khác. Tệp được lưu private và mã hóa bởi media storage; metadata không chứa nội dung tệp.
