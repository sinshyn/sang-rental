# Thống nhất trạng thái catalog — yêu cầu đã xác nhận

Yêu cầu của chủ dự án: gộp `LifecycleStatus` và `PublicationStatus` thành một trường `Status` cho tất cả đối tượng hiện có cả hai trường (phân loại xe và mẫu xe). Giá trị là `Active` (Đang hoạt động), `Paused` (Tạm dừng), `Discontinued` (Ngưng hoạt động). Đổi các tên liên quan đến trạng thái cũ cho phù hợp.

Khi tạo mới, admin chọn đưa vào hoạt động/hiển thị: chọn thì `Active`, không chọn thì `Paused`. Admin có thể thay đổi trạng thái tại các nơi hiển thị trạng thái. `Active` cho phép đủ điều kiện xuất hiện trên trang chủ; `Paused` và `Discontinued` ẩn khỏi phần công khai. Cột Công bố của phân loại xe đổi thành Trạng thái.

Khi phân loại chuyển sang `Paused` hoặc `Discontinued`, các mẫu con chuyển cùng trạng thái. Khi phân loại trở lại `Active`, mỗi mẫu khôi phục trạng thái trước lần phân loại rời `Active` đầu tiên, kể cả khi phân loại đã chuyển qua nhiều trạng thái không hoạt động.

Chủ dự án cho phép bỏ dữ liệu thử nghiệm của phân loại xe, mẫu xe và dữ liệu phụ thuộc; không áp dụng cho toàn bộ database. Không tự chạy migration phá hủy dữ liệu. Việc triển khai phải giữ các quyền, kiểm tra nội dung, audit và concurrency phù hợp, và kiểm tra điều kiện hiển thị thực tế.

Trạng thái: đang triển khai; chưa nghiệm thu toàn bộ. Entity, cấu hình EF, API và các truy vấn catalog đã chuyển sang `Status`; đã thêm lệnh thay đổi trạng thái trong transaction và giao diện chọn trạng thái. Kiểm thử SQL riêng biệt đã kiểm tra chuyển/khôi phục, audit, từ chối quyền, cập nhật đồng thời, tạo mới và truy vấn công khai. Kiểm thử HTTP/SSR riêng biệt đạt 26 kiểm tra. Chưa thực thi migration phá hủy hoặc kiểm thử trực quan/accessibility trên trình duyệt.

Migration `UnifyCatalogStatus` xóa phân loại, mẫu xe và dữ liệu quan hệ phụ thuộc, sau đó thay schema; giữ hãng, người dùng và lịch sử audit. Chỉ áp dụng trên cơ sở dữ liệu đã được xác nhận toàn bộ dữ liệu trong phạm vi xóa là dữ liệu thử nghiệm. File ảnh trong lưu trữ ngoài database không được xóa. Không tự áp dụng migration. Migration không hỗ trợ tự động quay về schema cũ. SQL để rà soát: [STATUS_UNIFICATION_MIGRATION_REVIEW.sql](../archive/migrations/STATUS_UNIFICATION_MIGRATION_REVIEW.sql) — DESTRUCTIVE, REVIEW ONLY.
