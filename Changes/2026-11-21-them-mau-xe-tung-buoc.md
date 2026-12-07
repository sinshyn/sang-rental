# Giao diện thêm mẫu xe từng bước — 21/11/2026

## Mục đích

Giúp quản trị viên tạo mẫu xe nháp, tải/duyệt ảnh và chuyển đến kiểm duyệt, công bố mà không phải tự nhập mã mẫu.

## File thay đổi

- Thêm `admin/SangRental.Admin/Components/Pages/CatalogNew.razor`.
- Sửa `Catalog.razor`, `CatalogCreate.razor`, `CatalogImages.razor`, `CatalogPublication.razor` và `admin/SangRental.Admin/wwwroot/app.css`.
- Sửa `docs/PROGRESS_LOG.md`, `docs/TASK_BOARD.md`; thêm file này.

Không xóa file, không thêm package hay migration.

## Trước / sau và luồng liên quan

- Trang mẫu xe có nút thêm, bảng tên/trạng thái; trang thêm hiển thị ba bước. Form chọn danh mục và hãng theo tên, tự tạo mã nội bộ, lưu nháp bằng service hiện có và chuyển đến trang ảnh.
- Trang ảnh hiển thị bước 2 và đường dẫn đến biểu mẫu công bố bước 3. Ảnh vẫn cần nguồn, quyền sử dụng và duyệt; danh mục cần công bố trước mẫu. Các thao tác vẫn dùng quyền, CSRF và quy tắc backend hiện hành.
- Việc chọn mẫu cần danh mục và hãng đang hoạt động. Nếu thiếu, giao diện hướng đến phần tạo danh mục/hãng. Không tạo giá, không tự công bố hay thêm xe vật lý.
- Trang công bố lấy đối tượng được chọn trực tiếp theo ID thay vì giới hạn trong 100 bản ghi đầu tiên.

## Cách test

Build Admin output riêng PASS; 17 kiểm tra JS hiện có PASS. `dotnet run --project tests/SangRental.Identity.Integration --no-build --no-restore` FAIL tại migrate SangRentalTestDb với `InvalidOperationException` trong sandbox, không in credentials/SQL; chưa có bằng chứng kiểm thử SQL/browser cho luồng mới.

Trên test DB có Identity: đăng nhập Admin, mở `/catalog/new`; nếu thiếu tạo danh mục và hãng, rồi chọn chúng, nhập tên mẫu và lưu nháp. Tải ảnh thử, cung cấp nguồn/quyền và duyệt. Công bố danh mục, sau đó công bố mẫu; thử chọn trang chủ, tạm ẩn, hiện lại và kiểm tra website. Kiểm thử validation, quyền/CSRF, stale rowversion và mobile. Chỉ dùng dữ liệu thử; không coi lỗi SQL trên là test thành công.

## Rollback

Hoàn nguyên riêng các đoạn thay đổi ở các file trên và xóa file `CatalogNew.razor` nếu không dùng; giữ các thay đổi sẵn có trong workspace. Không rollback hay xóa dữ liệu database tự động. Các mẫu nháp đã tạo cần được xem xét riêng.
