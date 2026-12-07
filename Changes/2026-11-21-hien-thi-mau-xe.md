# Hiển thị và tạm ẩn mẫu xe — 21/11/2026

## Mục đích

Cho phép chọn mẫu công bố trên trang chủ; mẫu không chọn vẫn ở danh sách xe. Tạm ẩn loại mẫu khỏi catalog công khai; hiển thị lại chỉ đưa mẫu vào danh sách xe và bỏ lựa chọn trang chủ.

## File đã sửa hoặc thêm

- `backend/SangRental.Application/CatalogFleet/PublicCatalogContracts.cs`: thêm lựa chọn trang chủ vào yêu cầu công bố, mặc định false.
- `backend/SangRental.Infrastructure/Persistence/CatalogPublicationCommandService.cs`: chọn trang chủ khi công bố; thao tác ẩn, hiện lại và chọn/bỏ trang chủ với quyền, khóa, rowversion và audit.
- `backend/SangRental.Infrastructure/Persistence/PublicCatalogQueryService.cs`, `backend/SangRental.Api/PublicCatalogEndpoints.cs`: lọc mẫu được chọn trang chủ trước phân trang.
- `frontend/src/lib/catalog/api.ts`, `frontend/src/app/page.tsx`: lấy các trang mẫu đã chọn cho trang chủ, không tự chọn mẫu khác.
- `admin/SangRental.Admin/Components/Pages/CatalogPublication.razor`, `ModelVisibilityForm.razor` (mới): chọn trang chủ khi công bố và điều khiển hiển thị; giữ rowversion gửi từ biểu mẫu.
- `admin/SangRental.Admin/Components/Pages/Catalog.razor`, `CatalogCreate.razor`, `CatalogImages.razor`: hướng dẫn thứ tự và chuyển sang ảnh sau tạo mẫu nháp.
- `docs/PROGRESS_LOG.md`, `docs/TASK_BOARD.md`, `docs/DECISIONS.md` và file này: ghi nhận quyết định và trạng thái.

Không xóa file, không thêm package hoặc migration; sử dụng trạng thái Hidden và cột IsFeatured sẵn có.

## Trước và sau; luồng ảnh hưởng

Trước đây chưa có thao tác ẩn/hiện lại trong Admin và trang chủ chỉ lọc trang đầu. Sau thay đổi trạng thái công khai được kiểm tra trong transaction, thao tác hiện lại dùng guard công bố hiện có và xóa lựa chọn trang chủ. API catalog chỉ trả mẫu Published đủ điều kiện. Dữ liệu ảnh đã được cache trên thiết bị người dùng trước đó không thể thu hồi từ cache.

Form tạo mẫu chuyển sang trang ảnh sau khi lưu nháp; đây là hướng dẫn nối các trang hiện có, chưa phải wizard đầy đủ. Những chức năng giá, lịch và booking chưa được triển khai trong đợt này.

## Kiểm thử

Build Admin/API với output riêng thành công; frontend typecheck và hai kiểm tra catalog hiện có đạt. Cần kiểm tra bổ sung trên SangRentalTestDb và browser: công bố có/không chọn trang chủ, ẩn, truy cập danh sách/chi tiết, hiện lại, chọn trang chủ, kiểm tra điều kiện ảnh/danh mục, phân quyền, CSRF, phiên bản cũ và yêu cầu lặp. Chưa có bằng chứng các kiểm thử DB/browser đó trong phiên này.

`npm --prefix frontend run lint` không đạt vì ESLint quét thư mục `.next_old` do phiên người dùng để lại, gồm nhiều tệp build sinh tự động; kiểm tra giới hạn hai file frontend thay đổi bằng `npx --prefix frontend eslint frontend/src/app/page.tsx frontend/src/lib/catalog/api.ts --max-warnings=0` thoát 0, kèm cảnh báo cấu hình tìm thư mục pages do chạy từ root. Không xóa `.next_old`.

## Rollback

Khôi phục riêng các thay đổi được liệt kê, không ghi đè các thay đổi có sẵn trước đợt này. Không có schema để rollback; bản ghi đã đổi trạng thái cần được kiểm tra và điều chỉnh thông qua luồng quản trị sau khi đánh giá ảnh hưởng, không chạy SQL sửa hàng loạt.
