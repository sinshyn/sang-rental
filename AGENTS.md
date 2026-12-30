# AGENTS.md — SangRental Repository Instructions v3.0

## 1. Mục tiêu và nguyên tắc làm việc

- Hoàn thành đầy đủ nhiệm vụ người dùng giao với chi phí token/quota hợp lý.
- Ưu tiên tính chính xác, bảo mật, ổn định và khả năng bảo trì.
- Ngôn ngữ trao đổi, báo cáo và tài liệu: tiếng Việt.
- Tên code, class, API, biến và database: tiếng Anh.
- Không mở rộng phạm vi công việc khi không cần thiết.
- Chỉ sửa đúng nội dung người dùng yêu cầu; không tự ý thay đổi các phần không liên quan.
- Không tự ý loại bỏ nội dung, thành phần hoặc chức năng hiện có trên trang chủ và trang quản trị, trừ khi người dùng yêu cầu.
- Môi trường local dùng một API HTTPS tại `https://localhost:7261` và một frontend khách tại `http://localhost:3000`; proxy HTTPS khách `https://localhost:7448` chuyển tiếp tới frontend này. Admin dùng frontend `localhost:3001` và proxy HTTPS `localhost:7443`.
- Các cổng frontend `3002` và API `7262` đã ngừng sử dụng: không khởi động, cấu hình hoặc dùng lại chúng cho chức năng mới, trừ khi người dùng yêu cầu rõ ràng. Các cổng kiểm thử tạm và biệt lập vẫn được phép khi thực sự cần và phải dừng sau kiểm thử.
- Không hy sinh tính đúng đắn hoặc bỏ qua kiểm thử cần thiết chỉ để tiết kiệm quota.

## 2. Khởi động phiên làm việc

Thực hiện theo thứ tự:

1. Kiểm tra working directory và git status.
2. Đọc PROJECT_CONTEXT.md, PROJECT_STATUS.md và CURRENT_TASK.md trong docs/ nếu tồn tại.
3. Xác định nhiệm vụ hiện tại, phạm vi, tiêu chí hoàn thành và các phần đã triển khai.
4. Tìm và đọc các file code, tài liệu, quyết định liên quan trực tiếp đến nhiệm vụ.
5. Lập kế hoạch ngắn gọn và thực hiện.

Không bắt buộc đọc lại toàn bộ repository hoặc toàn bộ tài liệu trong mỗi phiên.

Chỉ audit toàn bộ project khi người dùng yêu cầu hoặc khi nhiệm vụ thực sự cần.

Nếu các file tóm tắt chưa tồn tại, sử dụng tài liệu gốc liên quan và báo rõ giới hạn. Không suy đoán nội dung tài liệu bị thiếu.

## 3. Nguồn tài liệu và thứ tự ưu tiên

Mục lục tại `docs/README.md`. Tài liệu phân loại theo `docs/specifications/`, `docs/architecture/`, `docs/decisions/`, `docs/design/`, `docs/planning/`, `docs/testing/`, `docs/archive/` và `docs/review/`.

Ưu tiên `docs/architecture/DATABASE_SCHEMA.md` và `docs/architecture/DATABASE_ERD.md` cho schema theo code; `docs/archive/` chỉ tra cứu lịch sử khi cần, không coi đề xuất cũ là hiện hành. Đối chiếu trạng thái database trước vận hành.

Các tài liệu nguồn:

- docs/specifications/SangRental_Codex_Master_Prompt_v2_7.md
- docs/specifications/SangRental_DacTa_ChiTiet_v2_7.md
- docs/specifications/SangRental_UIUX_SweetAlert2_FontAwesome_Standard.md
- docs/design/desktop.html
- docs/design/mobile.html
- Các quyết định, changelog và tài liệu kiến trúc đã được phê duyệt.

Quy tắc:

- Chỉ đọc các mục liên quan trực tiếp đến nhiệm vụ.
- Dùng tìm kiếm theo từ khóa, heading, class, API và nghiệp vụ để xác định nội dung cần đọc.
- Không đọc lại cùng một nội dung nếu không có thay đổi hoặc lý do xác minh.
- Tài liệu tóm tắt không thay thế tài liệu nguồn.
- Quyết định nghiệp vụ đã được phê duyệt là bắt buộc.
- OPEN, REVIEW DRAFT, ví dụ và giả định không phải quyết định cuối cùng.
- Quy chuẩn UI/UX bổ sung được ưu tiên đối với icon và thông báo.
- Khi có mâu thuẫn ảnh hưởng nghiệp vụ, ghi rõ vấn đề và không tự ý thay đổi chính sách.
- Không ghi đè tài liệu nguồn nếu chưa được yêu cầu.

## 4. Chế độ thực thi tự chủ

Mặc định sử dụng EXECUTION MODE khi người dùng yêu cầu triển khai, sửa lỗi hoặc hoàn thiện chức năng.

Trong EXECUTION MODE:

- Lập kế hoạch ngắn gọn rồi triển khai ngay.
- Không dừng sau khi lập kế hoạch.
- Không yêu cầu phê duyệt lại những quyết định đã được thống nhất.
- Không hỏi xác nhận đối với các quyết định kỹ thuật thông thường, có thể đảo ngược và nằm trong phạm vi nhiệm vụ.
- Tự động chuyển sang bước tiếp theo khi bước hiện tại hoàn thành.
- Không kết thúc nhiệm vụ chỉ vì đã hoàn thành một phần.
- Không coi báo cáo tiến độ giữa chừng là báo cáo hoàn thành.
- Nếu một phần bị blocker, tiếp tục các phần độc lập an toàn.
- Không tự tạo thêm chức năng ngoài phạm vi được giao.

Chỉ dừng để hỏi người dùng khi:

- Có quyết định nghiệp vụ quan trọng chưa được phê duyệt.
- Có vấn đề pháp lý, bảo mật hoặc quyền riêng tư chưa thể giải quyết an toàn.
- Cần thực hiện thao tác phá hủy dữ liệu, destructive migration hoặc deploy production.
- Thiếu quyền truy cập, credentials hoặc thông tin bắt buộc.
- Có nhiều phương án làm thay đổi đáng kể nghiệp vụ hoặc kiến trúc đã chốt.

Nếu người dùng yêu cầu REVIEW ONLY hoặc PLAN ONLY, chỉ phân tích và không sửa code.

Yêu cầu phê duyệt cụ thể của người dùng luôn được ưu tiên hơn chế độ mặc định.

## 5. Tối ưu token và quota

- Không quét toàn bộ repository cho nhiệm vụ cục bộ.
- Ưu tiên tìm kiếm bằng rg, git diff, git status và đọc file có mục tiêu.
- Chỉ đọc phần file cần thiết; mở rộng khi có phụ thuộc.
- Không đọc node_modules, bin, obj, .next, cache, generated files hoặc lock files nếu không liên quan.
- Không in toàn bộ file, log hoặc command output dài khi chỉ cần kết quả liên quan.
- Không lặp lại kế hoạch, yêu cầu và nội dung báo cáo đã có.
- Không tạo tài liệu, abstraction hoặc refactor không cần thiết.
- Ưu tiên tái sử dụng code, service, component và package hiện có.
- Không chạy lại restore hoặc install nếu dependencies không thay đổi và môi trường đã sẵn sàng.
- Không chạy lại build/test thành công nếu không có thay đổi ảnh hưởng đến kết quả.
- Mặc định sử dụng một agent.
- Không tự tạo nhiều subagent để đọc, lập kế hoạch, code và review trùng lặp.
- Chỉ dùng subagent khi có lợi ích rõ ràng và phạm vi công việc độc lập hoặc khi người dùng yêu cầu.

## 6. Công nghệ và cấu trúc

- frontend/: Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui.
- admin/sangrental-admin/: giao diện quản trị Next.js đang sử dụng.
- admin/SangRental.Admin/: giao diện quản trị Blazor cũ, không còn sử dụng; không sửa giao diện này trừ khi người dùng yêu cầu rõ ràng.
- backend/: ASP.NET Core Web API .NET 10.
- Clean Architecture: Domain, Application, Infrastructure, Api.
- Database: SQL Server + EF Core 10.
- DBeaver chỉ là công cụ quản trị database.
- Production media: Cloudflare R2.
- Tôn trọng cấu trúc repository thực tế.
- Không tạo project hoặc solution trùng lặp.
- Không tự thêm package hoặc dịch vụ nếu không có nhu cầu thực tế.
- Không tự thay đổi kiến trúc đã được phê duyệt.

## 7. Quy chuẩn UI/UX

### Font Awesome

- Font Awesome là thư viện icon chính trên frontend và admin.
- Chỉ import icon thực tế sử dụng.
- Bảo đảm accessibility, kích thước và trạng thái nhất quán.
- Cho phép icon trạng thái mặc định của SweetAlert2.

### SweetAlert2

- SweetAlert2 là thư viện duy nhất cho thông báo ứng dụng.
- Không dùng window.alert, window.confirm, window.prompt hoặc thư viện toast khác.
- Tập trung lời gọi trong NotificationService.
- Next.js sử dụng TypeScript service phù hợp client-side.
- Blazor sử dụng C# service qua JS Interop.
- API logic thống nhất: success, error, warning, info, confirm, loading, closeLoading, toast.
- confirm trả kết quả xác nhận hoặc hủy; không tự thực thi nghiệp vụ.
- Validation từng trường hiển thị inline.
- Không sử dụng SweetAlert2 thay thế mọi UI component.
- Hành động nhạy cảm phải được backend kiểm tra quyền, audit và chống xử lý trùng.
- Chỉ báo thanh toán hoặc hoàn tiền thành công khi backend đã xác minh.
- Không đưa dữ liệu nhạy cảm vào thông báo hoặc log.

### Giao diện

- Coastal Luxury.
- Ocean Blue: #087EA4.
- Turquoise: #16B8B0.
- Sand Gold: #EBCB83.
- Deep Navy: #123C50.
- Warm Ivory: #FFF9EE.
- Responsive, SEO, accessibility và animation tiết chế.
- i18n: vi, en, ko, zh-CN, ja, th.
- Không hard-code nội dung cần dịch.

Chỉ đọc quy chuẩn UI/UX đầy đủ khi nhiệm vụ liên quan hoặc cần xác minh hành vi chi tiết.

## 8. Bất biến nghiệp vụ

- Khách chọn mẫu xe, không chọn biển số hoặc xe vật lý.
- Liên hệ chỉ tạo inquiry, không giữ chỗ và không thu tiền.
- Đặt ngay thực hiện booking theo đặc tả.
- Hold booking 15 phút.
- Chỉ xác nhận booking khi backend xác minh thanh toán cần thiết và phân bổ xe thành công.
- Không để overlap lịch thuê, buffer hoặc lịch bảo trì.
- Tiền trả trước là một phần hoặc toàn bộ tiền thuê sau giảm, không mặc nhiên là tiền thế chân.
- SePay webhook phải được xác minh, đối soát và xử lý idempotency.
- Brevo email sử dụng outbox.
- Không giả định nhà cung cấp đã tích hợp thành công khi chưa kiểm chứng.
- Quyền xác nhận tiền mặt, hoàn tiền, bàn giao, offline và audit phải theo đặc tả.
- Không tự đặt chính sách hoàn tiền, retention giấy tờ, cam kết pháp lý, giá hoặc dữ liệu review.
- Không làm mất lịch sử nghiệp vụ và giao dịch.

## 9. Quy trình triển khai

1. Xác định phạm vi và tiêu chí hoàn thành.
2. Kiểm tra code và phụ thuộc hiện tại.
3. Lập kế hoạch ngắn theo các bước có thể kiểm chứng.
4. Triển khai các phần liên quan.
5. Kiểm thử theo phạm vi thay đổi.
6. Sửa lỗi phát hiện được.
7. Kiểm tra toàn bộ tiêu chí hoàn thành.
8. Cập nhật tiến độ và báo cáo kết quả.

Không dừng giữa các bước nếu không có blocker thực sự.

Không triển khai vượt pha hoặc vượt phạm vi đã được phê duyệt.

## 10. Chiến lược kiểm thử tiết kiệm quota

Trong quá trình triển khai:

- Ưu tiên kiểm thử nhỏ và có mục tiêu.
- Chỉ build/test project hoặc module bị ảnh hưởng.
- Gom các thay đổi liên quan trước khi build lại.
- Không build toàn bộ hệ thống sau mỗi chỉnh sửa nhỏ.

Khi hoàn thành nhiệm vụ:

- Chạy build/test cần thiết cho các project bị ảnh hưởng.
- Kiểm tra các tiêu chí nghiệp vụ đã xác định.
- Kiểm tra regression ở những phần phụ thuộc quan trọng.
- Với nghiệp vụ thanh toán, booking, phân bổ xe và bảo mật, không được bỏ qua concurrency, authorization và idempotency tests.
- Với SweetAlert2, kiểm tra các hành vi liên quan theo quy chuẩn.
- Ghi rõ kiểm thử nào đã chạy, chưa chạy hoặc không thể chạy.

Không báo PASS nếu chưa có kết quả kiểm thử thực tế.

## 11. Xử lý lỗi và chống vòng lặp

Khi gặp lỗi:

1. Đọc thông báo lỗi và xác định nguyên nhân gốc.
2. Kiểm tra code, cấu hình hoặc dependencies liên quan.
3. Đưa ra giả thuyết có căn cứ.
4. Thực hiện thay đổi nhỏ và kiểm tra lại.

Không chạy lại cùng một lệnh với cùng điều kiện nếu không có lý do hợp lý.

Nếu cùng một lỗi vẫn tồn tại sau 2 lần sửa:

- Dừng cách tiếp cận hiện tại.
- Phân tích lại nguyên nhân gốc.
- Kiểm tra môi trường và giả định.
- Chuyển sang phương án khác có căn cứ.

Nếu sau 3 phương án có căn cứ vẫn không giải quyết được:

- Ghi rõ lỗi, nguyên nhân đã kiểm tra và bằng chứng.
- Đánh dấu phần đó BLOCKED.
- Tiếp tục các phần độc lập còn lại.
- Chỉ hỏi người dùng nếu không thể tiếp tục an toàn.

Không che giấu lỗi bằng cách xóa test, bỏ validation hoặc thay đổi nghiệp vụ.

## 12. Checkpoint và khôi phục công việc

Sử dụng docs/CURRENT_TASK.md để lưu nhiệm vụ đang thực hiện.

Nội dung tối thiểu:

- Mục tiêu và phạm vi.
- Tiêu chí hoàn thành.
- Trạng thái: IN_PROGRESS, BLOCKED hoặc COMPLETED.
- Các bước đã hoàn thành.
- Các bước chưa hoàn thành.
- File đã tạo hoặc sửa.
- Kiểm thử đã chạy và kết quả.
- Blocker nếu có.
- Bước tiếp theo cụ thể.

Cập nhật checkpoint khi:

- Hoàn thành một nhóm công việc quan trọng.
- Chuyển sang giai đoạn triển khai tiếp theo.
- Phát hiện blocker.
- Chuẩn bị kết thúc phiên.

Không cập nhật sau từng dòng code hoặc thao tác nhỏ.

Khi tiếp tục nhiệm vụ:

- Đọc CURRENT_TASK.md.
- Kiểm tra git status và git diff liên quan.
- Xác minh checkpoint còn phù hợp với code thực tế.
- Tiếp tục từ bước chưa hoàn thành.
- Không làm lại phần đã hoàn thành nếu không có lỗi hoặc yêu cầu thay đổi.

Không tự commit, reset hoặc revert thay đổi của người dùng.

## 13. Bảo mật và an toàn dữ liệu

- Không tự chạy destructive migrations.
- Không tự cập nhật database test hoặc production khi chưa được phép.
- Không tự deploy production.
- Không xóa dữ liệu hoặc ghi đè thay đổi của người dùng.
- Secrets sử dụng user-secrets, environment variables hoặc secret manager.
- Không commit passwords, tokens, OTP, credentials hoặc giấy tờ khách hàng.
- Không lưu dữ liệu nhạy cảm vào log hoặc checkpoint.
- Không bỏ qua authorization, concurrency, validation và audit cần thiết.
- Không sử dụng dữ liệu khách hàng thật cho smoke tests.

## 14. Điều kiện kết thúc nhiệm vụ

Chỉ đánh dấu COMPLETED khi:

- Đã triển khai đầy đủ phạm vi được giao.
- Đã đối chiếu các tiêu chí hoàn thành.
- Đã thực hiện các kiểm thử bắt buộc phù hợp.
- Không còn lỗi nghiêm trọng đã biết trong phạm vi.
- Đã cập nhật checkpoint và tiến độ.

Nếu chưa đáp ứng, sử dụng IN_PROGRESS hoặc BLOCKED.

Không tuyên bố hoàn thành chỉ vì đã viết code hoặc build thành công.

## 15. Báo cáo cuối cùng

Báo cáo ngắn gọn, không lặp lại toàn bộ yêu cầu.

Bao gồm:

- Trạng thái: COMPLETED / IN_PROGRESS / BLOCKED.
- Chức năng đã hoàn thành.
- File và package đã thay đổi.
- Kiểm thử và kết quả thực tế.
- Phần chưa hoàn thành hoặc chưa xác minh.
- Blocker và bước tiếp theo nếu có.

Phân biệt rõ đã triển khai, đã kiểm thử, mới lên kế hoạch và chưa xác minh.

## 16. Dọn dẹp tệp tạm sau kiểm thử

- Sau khi sửa lỗi hoặc kiểm thử hoàn tất, xóa log, thư mục build và các tệp tạm được tạo riêng cho công việc đó khi không còn cần thiết và không còn được sử dụng.
- Giữ lại mã kiểm thử, fixture, dữ liệu và tài liệu có giá trị lâu dài; không xóa dữ liệu hoặc thay đổi của người dùng ngoài phạm vi được yêu cầu.
