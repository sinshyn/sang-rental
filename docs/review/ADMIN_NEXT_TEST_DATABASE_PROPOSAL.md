# Phương án database test riêng cho Admin Next.js — 06/12/2026

Trạng thái: ĐÃ DUYỆT. Ngày 06/12/2026 đã tạo database mới, xác nhận trống, áp hai migration Up và xác minh migration history. Các bước tạo tài khoản và kiểm thử vẫn chưa thực hiện.

`SangRentalTestDb` trên SQL local `127.0.0.1,1436` báo chờ `20261205150036_InitialCreate` và `20261205173802_ModelSurchargePolicies`. Lịch sử migration cũ không tương thích bộ migration GUID hiện tại; không áp `InitialCreate` lên database đã có bảng. Script xem xét được sinh tại `%TEMP%/SangRental-AdminNext-test-schema.sql`. Migration đầu tạo schema và bảng; migration sau tạo bảng chính sách phụ thu mẫu và sao chép chính sách chung sang mẫu có sẵn (database mới sẽ chưa có mẫu). Phần Down xóa bảng, không chạy Down.

Đề xuất:

1. Kiểm tra lại endpoint SQL và bảo đảm tên `SangRentalAdminNextTest_20261206` chưa tồn tại; dừng nếu đã tồn tại. Tạo riêng database trống với tên này, không đụng các database hiện có.
2. Kiểm tra database vừa tạo trống và xác nhận lại tên/endpoint trước khi chỉ áp hai migration Up nói trên vào database mới; không chạy seed, Down hoặc lệnh xóa dữ liệu.
3. Cấu hình API và test runner bằng kết nối riêng được giới hạn vào đúng database mới; không in hoặc lưu mật khẩu trong repository. Điều chỉnh allowlist test runner cần thiết trước khi sử dụng, và kiểm tra runner không tự chạy migration hay thao tác trên database khác.
4. Tạo tài khoản test riêng theo quy trình ứng dụng, không sửa tài khoản hiện có. Kiểm thử cookie, CSRF, quyền, audit và CRUD trên dữ liệu do test tạo; chỉ dọn bản ghi do test tạo nếu nghiệp vụ cho phép, giữ audit/lịch sử.
5. Kiểm tra lại migration history và schema, ghi kết quả thực tế; giữ database test để đối chiếu, không tự xóa. Không đổi database phát triển hoặc production.

Người dùng đã duyệt phương án này. Không tự xóa database hoặc thay đổi database khác.
