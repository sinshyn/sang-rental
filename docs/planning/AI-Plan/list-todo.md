# SANGRENTAL — IMPLEMENTATION ROADMAP

Status: PLANNING / NOT IMPLEMENTATION APPROVAL

## 1. Mục tiêu và nguyên tắc

Ưu tiên hoàn thiện luồng nghiệp vụ chính:

**Xem xe → Báo giá → Đặt xe → Thanh toán → Quản trị đơn → Bàn giao → Trả xe.**

Bảy nhóm chức năng đã được yêu cầu hoãn tiếp tục thực hiện sau luồng chính. Danh sách cụ thể của bảy nhóm này không có trong nội dung được cung cấp ở đây; agent phải đối chiếu tài liệu quyết định gốc, không tự suy đoán.

- Thứ tự dưới đây bao gồm các phụ thuộc backend.
- Có thể dựng giao diện trước, nhưng chỉ đánh dấu hoàn thành khi tích hợp và xử lý đúng với backend thật.
- Không tự ý thay đổi quy tắc nghiệp vụ, thứ tự phụ thuộc hoặc coi các vấn đề còn OPEN là đã phê duyệt.
- Trước khi thực thi, agent phải kiểm tra trạng thái repository, tài liệu và những phụ thuộc đã hoàn thành.
- Mỗi mục cần có kiểm thử và bằng chứng nghiệm thu; không đánh dấu DONE chỉ dựa vào giao diện mẫu hoặc dữ liệu giả.

## 2. Danh sách công việc theo thứ tự ưu tiên

### P01 — Landing, danh sách/lọc xe máy và ô tô, chi tiết mẫu xe
- Giao diện theo Stitch, responsive.
- Hiển thị ảnh xe và thông tin đã duyệt.
- Hai nút **Liên hệ** và **Đặt ngay**.
- Kết nối dữ liệu catalog thật.
- Hoàn thành khi trang hiển thị dữ liệu backend thực và hoạt động trên các kích thước màn hình cần hỗ trợ.

### P02 — Quản trị giá, khuyến mãi, chính sách và vùng giao nhận
- Thiết lập giá, đơn vị thuê, phí giao nhận, giảm giá, tỷ lệ trả trước và buffer.
- Chốt quy tắc tính tiền và làm tròn **trước khi** triển khai bộ máy giá.
- Không tự đặt quy tắc làm tròn khi chưa có quyết định.

### P03 — Bảng giá, ưu đãi và báo giá cho khách
- Khách chọn mẫu xe, thời gian, địa điểm.
- Backend tính tiền thuê, giảm giá, phụ phí, số tiền trả trước và số tiền còn lại.
- Kết quả phải dựa trên cấu hình giá đã được duyệt ở P02.

### P04 — Lịch xe và phân bổ trong quản trị
- Kiểm tra khả dụng theo mẫu xe.
- Loại xe đang bảo trì hoặc bị khóa.
- Chống trùng lịch và vượt sức chứa.
- Đây là nền tảng bắt buộc trước khi triển khai đặt xe thực.

### P05 — Liên hệ/inquiry và màn hình tiếp nhận inquiry
- Khách gửi yêu cầu tư vấn.
- Quản trị xem và xử lý inquiry.
- **Inquiry không giữ xe và không thu tiền.**

### P06 — Đặt xe/checkout
- Nhập thông tin khách.
- Chọn ngày giờ và địa điểm.
- Xác nhận điều khoản.
- Tạo hold **15 phút**.
- Lưu snapshot báo giá tại thời điểm đặt.
- Phụ thuộc logic báo giá và kiểm tra khả dụng đã được xác minh.

### P07 — Thanh toán cho khách; đối soát và duyệt tiền mặt trong quản trị
- Tích hợp sandbox trước.
- Kiểm tra webhook, số tiền và tham chiếu giao dịch.
- Chống ghi nhận giao dịch trùng lặp.
- **Chỉ xác nhận booking khi tiền đã được xác minh và phân bổ xe thành công.**
- Không đánh dấu thanh toán thành công chỉ vì client báo thành công.

### P08 — Danh sách và chi tiết booking trong quản trị
- Xem khách, lịch thuê, tiền và xe được gán.
- Theo dõi hold và hết hạn hold.
- Xử lý hủy trước bàn giao và giải phóng xe.
- **Xây cùng P06–P07** để kiểm thử toàn bộ luồng đặt và thanh toán; số thứ tự P08 không có nghĩa phải đợi P07 xong mới bắt đầu màn hình quản trị đơn.

### P09 — Email nghiệp vụ và outbox
- Gửi thông tin đặt xe, thanh toán và hướng dẫn nhận xe qua Brevo.
- Có cơ chế retry khi gửi lỗi.
- **Lỗi email không được làm sai trạng thái tiền hoặc booking.**

### P10 — Hồ sơ khách, cung cấp và xác minh giấy tờ
- Bảo vệ dữ liệu riêng tư, phân quyền và audit.
- Ghi nhận kiểm tra giấy tờ trước bàn giao.
- Việc lưu dữ liệu giấy tờ thật phụ thuộc quyết định pháp lý còn OPEN; không tự triển khai lưu trữ dữ liệu thật khi chưa được duyệt.

### P11 — Bàn giao, xem/xác nhận biên bản
- Kiểm tra xe, giấy tờ và tiền.
- Ghi nhận ảnh và bằng chứng.
- Xác nhận hai bên.
- Ghi thời điểm giao xe thực tế.

### P12 — Nhận trả xe và biên bản trả
- Ghi thời điểm nhận xe thực tế.
- Kiểm tra xe, xác nhận biên bản, hoàn tất sử dụng.
- **Chỉ chuyển xe về Ready sau khi kiểm tra đạt.**

### P13 — Giới thiệu, FAQ, liên hệ/Maps và điều khoản/chính sách
- Hoàn thiện nội dung đã xác minh.
- Dùng địa chỉ và kênh liên hệ thật.
- Có hướng dẫn thuê và chính sách đã duyệt.

### P14 — Dashboard thống kê thật
- Thống kê xe, booking, lịch giao trả và tiền từ dữ liệu thật.
- Định nghĩa rõ chỉ số doanh thu để tránh tính sai.

### P15 — Nhân sự, quyền, MFA/recovery
- Quản lý tài khoản, cấp quyền và bảo vệ tài khoản.
- **Kiểm quyền ở backend phải thực hiện ngay trong từng chức năng P01–P14 liên quan; không được chờ đến P15 mới kiểm quyền.**

### P16 — Cẩm nang, chi tiết bài viết và CMS/SEO cơ bản
- Quản lý bài viết, banner và nội dung tiếng Việt.
- Quản lý metadata và ảnh.
- Phần dịch thuật tiếp tục hoãn.

### P17 — Nghiệm thu và chuẩn bị vận hành
- Kiểm thử xuyên suốt các luồng.
- Kiểm thử concurrency và bảo mật.
- Kiểm tra mobile và accessibility.
- Chuẩn bị staging, backup/restore, monitoring và rollback.

## 3. Quy tắc cho AI coding agent

1. Đọc toàn bộ roadmap trước khi lập kế hoạch triển khai chi tiết.
2. Đối chiếu repository và tài liệu hiện hữu; không giả định API, bảng dữ liệu, class hoặc màn hình đã tồn tại.
3. Tách từng Pxx thành task nhỏ có dependency, file tác động, acceptance criteria, test và rollback phù hợp.
4. Đánh dấu `TODO`, `IN_PROGRESS`, `BLOCKED`, `DONE` hoặc `FAILED` theo bằng chứng thực tế.
5. Khi có mâu thuẫn, thiếu quyết định, thay đổi schema nguy hiểm, rủi ro mất dữ liệu hoặc thay đổi quy tắc nghiệp vụ: **DỪNG và yêu cầu xác nhận**.
6. Không tự động triển khai toàn bộ roadmap; chỉ thực hiện task được giao và phê duyệt.
7. Không sử dụng mock data làm bằng chứng hoàn thành tính năng tích hợp backend.
8. Giữ bất biến nghiệp vụ: inquiry không giữ xe; hold 15 phút; chỉ xác nhận booking sau xác minh tiền và phân bổ thành công; email không chi phối trạng thái booking; xe chỉ Ready sau kiểm tra trả đạt.
9. Báo cáo sau mỗi task: TASK-ID, thay đổi file, kết quả build/test, acceptance criteria, blockers, rủi ro, bước tiếp theo.

## 4. Các điểm cần xác minh trước khi thực thi

- Danh sách chính xác bảy nhóm chức năng đã hoãn và tài liệu quyết định liên quan.
- Quy tắc tính giá/làm tròn, chính sách và cấu hình được phê duyệt.
- Phạm vi lưu trữ và thời hạn dữ liệu giấy tờ còn phụ thuộc pháp lý.
- Tình trạng tích hợp thực tế của các dịch vụ bên ngoài và môi trường sandbox.
- Kiến trúc và trạng thái hiện tại của backend/frontend/database.

Không tự chuyển các điểm chưa xác minh thành APPROVED.
