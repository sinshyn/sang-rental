# Bảo mật và dữ liệu cá nhân

## Nền tảng hiện có

Upload ảnh catalog: Admin/HTTPS/CSRF; giới hạn request/file/pixels, kiểm codec và đuôi, không tin MIME/tên file. Preview private no-store; công khai phụ thuộc trạng thái hiển thị và gate xuất bản mẫu/danh mục/hãng; không còn duyệt từng ảnh. Thay đổi yêu cầu rowversion/audit/lock theo mẫu. Tài liệu riêng tư được mã hóa Data Protection, không có route public; module tương lai phải tự kiểm quyền/audit trước khi đọc. Chưa xử lý dữ liệu khách thật/retention/antivirus; OPEN-07 vẫn mở. Không nhận purpose tùy ý từ client. **NEED_REVIEW:** kiểm tra cấu hình cache thực tế trước vận hành.

Lifecycle/profile/registration chỉ Admin, HTTPS/cookie/CSRF và kiểm version; actor, trạng thái, biển chuẩn hóa và thời điểm do server xác định. GET Fleet no-store. Inspection/audit append-only; registration chỉ đóng interval hiện hành qua DbContext. Chuẩn hóa biển không xác nhận tính hợp lệ pháp lý; quyền SQL ít quyền vẫn là gate hạ tầng.


- Không secret/dữ liệu khách; connection string từ user-secrets/environment, ví dụ để trống.
- Identity SQL + cookie đã được duyệt và triển khai lát đầu. Không default admin/đăng ký công khai. HttpOnly/Secure Always/Strict, TTL 30 phút, không sliding/remember-me; kiểm security stamp/active/lockout và tái tạo quyền từ DB mỗi request; logout thu hồi mọi phiên. Blazor circuit revalidate mỗi phút, mutation vẫn phải kiểm quyền backend.
- API/Admin mutation có antiforgery; login có rate limit 10 request/phút/IP và Identity lockout sau 5 lần sai trong 15 phút. HTTP chỉ xem thông tin yêu cầu HTTPS, không đăng nhập. Manager cần permission cụ thể; không có API tự cấp quyền.
- Admin đầu tiên bằng CLI nhập ẩn, khóa transaction chống bootstrap đồng thời; không tạo tài khoản startup. Chế độ cấp thêm Admin chỉ allowlist DB test local. Chưa MFA/recovery hoặc UI quản lý user/quyền.
- Audit/inspection/status/security events append-only qua DbContext; chưa thay thế quyền SQL append-only ngoài EF.
- API ProblemDetails; không sensitive-data logging; health không lộ exception SQL; OpenAPI Development only.
- Lockfiles, không vô hiệu hóa NuGet audit; pin Pkcs sửa dependency transitive.
- Frontend noindex, không thu thập thông tin hoặc tải Google scripts/fonts/ảnh ngoài.

## Trước module thật/production



Không hỏi lại provider/store/provisioning đã duyệt. Còn MFA/recovery, UI quản lý user/quyền, Data Protection shared key ring bảo vệ/lưu bền, SQL login ít quyền và kiểm tra reverse proxy trước production. Windows KeyDirectory dùng DPAPI, không tắt để vượt lỗi môi trường. Smoke có key directory riêng trong artifacts và không kết nối SQL; không dùng smoke để chứng minh phiên production an toàn.


Giấy tờ phải private storage, mã hóa, signed short-lived access và audit. Không log CCCD/GPLX/passport/OTP/token/API key/raw webhook. Retention OPEN-07 chưa chốt; không tự đặt ngày.

Payment cần provider verification + amount/reference/account + idempotency, không dựa ảnh/redirect. OPEN-01/05/07 và CR-01…04 chặn chức năng liên quan trước go-live.

Host .NET runtime 10.0.7; package 10.0.13. Chủ hạ tầng cần cập nhật runtime được hỗ trợ trước deployment. Phiên này không sửa cài đặt hệ thống.

Bằng chứng lịch sử và các trạng thái trước đây: [bản gốc](../archive/SECURITY_PRIVACY.md), [nhật ký](../planning/PROGRESS_LOG.md). Trạng thái schema: [DATABASE_SCHEMA](DATABASE_SCHEMA.md).
