# Checkpoint — API xóa hãng xe

- Trạng thái: IN_PROGRESS — chức năng và kiểm thử SQL mục tiêu đã đạt; browser thực chưa xác minh.
- Mục tiêu: thêm HTTP DELETE xóa hãng và chuyển nút Admin gọi API.
- Đã làm: handler dùng chung tại API và Admin; kiểm quyền Admin, HTTPS, CSRF, If-Match, audit và chặn hãng có mẫu; GET hãng trả rowVersion; giao diện xác nhận rồi gửi DELETE cùng origin.
- Kiểm thử: build API, Admin và Identity Integration đạt; JS DELETE 3/3, form 7/7. Trên SangRentalTestDb, không có migration chờ; runner `--brand-delete-only` đạt 34 checks, bao gồm quyền, CSRF, version, xóa lặp/đồng thời, audit, hãng có mẫu và DELETE trên host Admin. Runner tổng hợp FAIL tại `catalog SSR forms`: tạo mẫu trả 200 thay vì redirect; chưa xác minh browser thực.
- Runner test nay kiểm tra và từ chối tự áp dụng migration đang chờ; có `--check-test-migrations` để kiểm tra trước.
- File: BrandDeleteEndpoint.cs, BrandDelete.razor, fleet-forms.js, hai Program.cs, AdminEndpoints.cs, CatalogFleetContracts.cs, scripts/brand-delete.test.mjs, tests/SangRental.Identity.Integration/Program.cs, docs/architecture/API_CONTRACTS.md, docs/CURRENT_TASK.md. Không thêm package hoặc migration.
- Bước tiếp theo: kiểm thử browser thực; điều tra lỗi SSR tổng hợp riêng và chạy lại khi đã xử lý.

## Sửa thông báo kẹt khi hiển thị mẫu trên trang chủ

- Trạng thái: IN_PROGRESS — đã sửa và kiểm tra tự động; browser thực chưa xác minh.
- Chuyển biểu mẫu hiển thị/ẩn mẫu sang xác nhận rồi gửi POST SSR trực tiếp, không mở loading có thể bị giữ; khi đổi trạng thái trên trang công bố, tải lại trang để đồng bộ trạng thái và rowVersion của các biểu mẫu.
- Kiểm thử: build Identity Integration (bao gồm API/Admin) đạt 0 lỗi/cảnh báo; runner SQL `--brand-delete-only` đạt 36 checks, gồm POST hiển thị mẫu và xác minh IsFeatured; 23 kiểm thử JS đạt. Chưa xác minh trên browser hoặc tiến trình Admin đang chạy của người dùng.
- File: ModelVisibilityForm.razor, fleet-forms.js, catalog-status.js, scripts/model-visibility.test.mjs, tests/SangRental.Identity.Integration/Program.cs. Không thêm package/migration.
- Tiếp theo: khởi động lại Admin với bản build mới và kiểm tra thao tác thực; nếu công bố còn lỗi, xem lỗi cụ thể và điều kiện dữ liệu thay vì coi spinner là nguyên nhân duy nhất.

## Điều tra lỗi upload ảnh trong mô tả

- Trạng thái: IN_PROGRESS — phát hiện migration ContentMedia chờ trên database theo cấu hình EF API; chưa xác minh database mà tiến trình Admin thực tế sử dụng.
- `dotnet ef migrations list --project backend/SangRental.Infrastructure --startup-project backend/SangRental.Api --no-build`: `20261203152818_ContentMedia (Pending)`; Up tạo bảng ContentMedia, check constraint, khóa ngoại và index, Down xóa bảng. Không áp dụng database.
- SQL test `--content-media-only`: 19 checks PASS, gồm upload ảnh bằng API test; không thay thế browser và không chứng minh database Admin hiện tại.
- Bước tiếp theo: xác nhận database Admin và phê duyệt áp dụng migration trên database tương ứng; sau đó kiểm tra upload thực. Không đưa thông tin đăng nhập vào tài liệu.

## Xác minh database trước migration ContentMedia

- Trạng thái: BLOCKED — chưa xác nhận database đích có phải database phát triển được phép cập nhật.
- Admin localhost:7200 chạy Development, không có tùy chọn `--test-database`; appsettings Development của Admin và API cùng tên SangRentalDb, cùng UserSecretsId.
- `dotnet ef dbcontext info` với startup API báo database thực tế `SangRentalFreshTest_20261202` trên `tcp:127.0.0.1,1436`; `ContentMedia` đang Pending tại database này. EF startup Admin không chạy được vì Admin không tham chiếu EF Design. Chưa chứng minh độc lập connection runtime của Admin, và tên database thực tế khác SangRentalDb.
- Không áp dụng migration, không sửa database. Bước tiếp theo: người dùng xác nhận `SangRentalFreshTest_20261202` là database phát triển được phép migrate hoặc chỉ định database đúng; sau đó xác minh lại đích trước khi áp dụng.

## Hợp nhất database phát triển và dọn database test

- Trạng thái: IN_PROGRESS — đã kiểm kê chỉ đọc; chờ lựa chọn xử lý dữ liệu và phê duyệt danh sách xóa.
- Người dùng chọn SangRentalDb làm database chính. Runtime API hiện dùng SangRentalFreshTest_20261202; SangRentalDb chưa có dữ liệu catalog, trong khi database hiện dùng có 1 mẫu, 4 ảnh, 5 phân loại, 3 hãng và audit. Hai database có cùng 6 migration, ContentMedia chưa áp dụng.
- Kiểm kê SQL local: 9 database SangRentalStatusHttp_<GUID> và 10 SangRentalStatusTest_<GUID>, tạo bởi hai test runner ngày 01/12 và chưa được dọn. SangRentalTestDb là database test dùng chung hiện hữu, không nên nhập dữ liệu test vào database phát triển.
- Đã đề nghị chọn cách bảo toàn dữ liệu hiện có và phê duyệt xóa đúng 19 database test; chưa đổi cấu hình, chưa sao chép, chưa xóa hoặc migrate bất kỳ database nào trong nhiệm vụ này.
- Bước tiếp theo: chờ các lựa chọn; lập phương án sao lưu/kiểm tra dữ liệu và chuyển cấu hình khi phù hợp; điều chỉnh test runner tránh phát sinh database tồn đọng mà không làm mất cách ly kiểm thử.

## Hợp nhất database phát triển — 04/12/2026

- Trạng thái: IN_PROGRESS — đã chuyển dữ liệu và cấu hình, chờ khởi động lại ứng dụng và xác minh browser trước khi quyết định database nguồn.
- Người dùng chọn SangRentalDb làm chính, SangRentalTestDb là test, đồng ý chuyển dữ liệu và xóa 19 database test theo danh sách; chọn tài khoản đang dùng ở nguồn làm tài khoản chính.
- Đã xóa 9 SangRentalStatusHttp_<GUID> và 10 SangRentalStatusTest_<GUID> đã kiểm kê; giữ SangRentalFreshTest_20261202 để đối chiếu/dự phòng. Không drop SangRentalTestDb.
- Sao lưu SQL Server có CHECKSUM và RESTORE VERIFYONLY: `/var/opt/mssql/backup/SangRentalDb-before-consolidation-1a1dd631eba149128d34685a8ef94b60.bak` và `/var/opt/mssql/backup/SangRentalFreshTest_20261202-before-consolidation-10793b0eec7d4008860fe876b7c56f87.bak` trong container SQL. Backup trong container không thay thế bản sao độc lập.
- Chỉ áp dụng ContentMedia vào SangRentalDb; không pending migrations. Sao chép trong transaction 3 hãng, 5 phân loại, 5 bản dịch, 1 mẫu, 4 ảnh, 25 audit; số hàng khớp nguồn và 4 file ảnh tồn tại tại artifacts/media. Giữ ID tài khoản nguồn để bảo toàn audit; tài khoản trùng tên ở đích được đổi tên lưu trữ và vô hiệu, dữ liệu sự kiện cũ giữ lại. User Secrets Development đã đổi sang SangRentalDb; không ghi secrets.
- Chuyển hai runner status sang SangRentalTestDb, dùng dữ liệu có hậu tố ngẫu nhiên, không tự tạo database; runner HTTP vô hiệu tài khoản test sau chạy. SQL status guard PASS; HTTP status 26 checks PASS. Test vẫn giữ fixture test, không xóa dữ liệu để dọn.
- File: tests/SangRental.CatalogFleet.GuardSmoke/Program.cs, CatalogStatusSqlChecks.cs, tests/SangRental.Identity.Integration/CatalogStatusTests.cs, docs/CURRENT_TASK.md; không thêm package.
- Tiếp theo: khởi động lại Admin/API để nạp cấu hình mới, đăng nhập và kiểm tra trang mẫu, ảnh, upload mô tả bằng trình duyệt; so sánh dữ liệu, chờ phê duyệt riêng nếu muốn xóa database nguồn.

## CKEditor khi mở kiểm duyệt mẫu

- Trạng thái: IN_PROGRESS — sửa và kiểm thử HTTP; chưa xác minh trình duyệt thực.
- Nguyên nhân theo code: Blazor enhanced navigation thay nội dung trang mà module rich-text.js chỉ chạy khi tải tài liệu, nên textarea mới không được gắn CKEditor. POST hoặc tải lại trang tạo tài liệu mới nên trình soạn thảo xuất hiện.
- Điều chỉnh tất cả liên kết tới `/catalog/publication` trong menu, catalog, ảnh và trang kiểm duyệt dùng `data-enhance-nav="false"` để tải đầy đủ trang và khởi tạo editor; không thay backend hoặc dữ liệu.
- Kiểm thử: build API/Admin/test runner đạt 0 lỗi/cảnh báo; SQL integration `--brand-delete-only` 38 checks PASS, bao gồm HTML liên kết kiểm duyệt và tài nguyên rich text; chưa browser thực. Không thêm package.
- File: MainLayout.razor, Catalog.razor, CatalogImages.razor, CatalogPublication.razor, tests/SangRental.Identity.Integration/Program.cs. Bước tiếp: kiểm tra lần vào đầu, quay lại và upload ảnh trên browser với Admin đã cập nhật.

## Bổ sung căn và chỉnh kích thước ảnh CKEditor 5

- Trạng thái: BLOCKED — editor và sanitizer đã triển khai, CSS frontend đã chuẩn bị nhưng chưa thể liên kết do quyền ghi bị từ chối trên frontend/src/app/layout.tsx và globals.css.
- CKEditor thêm ImageStyle/ImageResize, căn trái/giữa/phải và chọn kích thước; sanitizer cho phép class cần thiết và width phần trăm từ trên 0 đến 100 trên figure.image, loại style khác. CSS frontend nằm trong rich-image.css, chưa được import.
- Kiểm thử: npm build admin thành công; build .NET/test runner thành công, 2 cảnh báo do tranh chấp ghi file PDB; rich-text-only PASS; Chromium headless kiểm tra các nút ảnh và căn trái/50% được ghi vào HTML PASS. Chưa kiểm thử full roundtrip trong Admin/website; frontend chưa build.
- File: admin/SangRental.Admin/rich-text-entry.js, wwwroot/rich-text.js, wwwroot/rich-text.css, backend/SangRental.Infrastructure/Persistence/CatalogRichText.cs, tests/SangRental.Identity.Integration/Program.cs, scripts/editor-image-browser.cjs, frontend/src/app/rich-image.css. Không thêm package.
- Bước tiếp: cấp quyền ghi layout.tsx hoặc globals.css; import rich-image.css, build/typecheck frontend và kiểm tra browser/roundtrip đầy đủ.

### Tiếp tục CKEditor sau khi cấp quyền ghi

- Trạng thái: IN_PROGRESS — đã nối CSS và hoàn thành kiểm thử mục tiêu; chưa kiểm thử toàn bộ luồng Admin lưu/đọc/website với dữ liệu thật trên browser.
- Đã import rich-image.css từ layout frontend. Desktop hỗ trợ căn trái/giữa/phải và độ rộng phần trăm; mobile đưa ảnh trái/phải về giữa để phù hợp màn hình nhỏ.
- Kiểm thử: frontend typecheck và lint PASS; build gốc FAIL EPERM trên `.next` có sẵn, build bản sao cô lập dùng webpack PASS; browser Chromium PASS toolbar, lưu HTML căn trái/50%, CSS trái/giữa/phải và mobile; rich-text-only PASS. Không thêm package.
- Bước tiếp: kiểm thử trong Admin thực tế sau khi restart để xác minh upload, lưu, mở lại và website; theo dõi quyền `.next` cho build mặc định.

## Tách danh mục và sắp xếp mẫu xe — 05/12/2026

- Trạng thái: IN_PROGRESS — đã triển khai bước đầu; chưa kiểm thử SQL, concurrency, authorization, CSRF, idempotency hoặc browser thực cho tính năng mới.
- Phạm vi: tab danh sách tất cả mẫu, tab hãng và phân loại, thêm mẫu ở /catalog/new, loại biểu mẫu tạo mã có sẵn, sắp xếp chung từ 1 và tự lưu.
- Đã làm: giao diện bảng, kéo thả và nhập số; endpoint Admin dùng transaction, SQL application lock, so sánh RowVersion toàn danh sách, audit; mẫu mới thêm cuối; cập nhật link về tab thiết lập; đồng bộ phiên bản trạng thái sau sắp xếp.
- Kiểm thử: build Admin với OutDir tách biệt PASS 0 lỗi/cảnh báo; build mặc định không thể ghi DLL do tiến trình Admin 28924 đang khóa; node --check hai script PASS; brand-delete và model-visibility 5/5 PASS; git diff --check PASS. Chưa kiểm tra tương tác chức năng mới trên browser và database, chưa xác minh thay đổi ứng dụng đang chạy.
- File tác động: Catalog.razor, CatalogNew.razor, CatalogCreate.razor, CategoryEdit.razor, CategoryDelete.razor, BrandEdit.razor, App.razor, Program.cs (Admin), app.css, catalog-status.js, catalog-order.js, CatalogFleetSetupService.cs, CatalogOrderEndpoint.cs, docs/CURRENT_TASK.md. Không thêm package hoặc migration.
- Tiếp theo: bổ sung và chạy kiểm thử có mục tiêu cho reorder, đồng thời, quyền và CSRF trên môi trường test được phép; kiểm tra trình duyệt, trạng thái và giao diện, xử lý các lỗi phát hiện, kiểm tra luồng website và khởi động lại Admin khi phù hợp. Không cập nhật database nếu chưa được phép.

- Sửa lỗi chữ hiển thị: các chuỗi mới trong Catalog.razor bị thay thành dấu hỏi khi ghi qua shell; đã khôi phục UTF-8, build Admin OutDir tách biệt PASS, chưa xác minh browser; cần khởi động lại Admin để nạp bản sửa.

## Bỏ bước ảnh trong luồng thêm mẫu

- Trạng thái: IN_PROGRESS - đã sửa luồng và build; chưa kiểm thử trình duyệt.
- Tạo mẫu thành công chuyển sang duyệt; bộ bước ảnh, giữ trang quản lý ảnh và hướng xử lý nếu tải ảnh lỗi.
- File: CatalogNew.razor, CatalogCreate.razor, CatalogImages.razor, CatalogPublication.razor, docs/CURRENT_TASK.md. Không thêm package. Build Admin OutDir tách biệt PASS 0 lỗi/cảnh báo; git diff --check PASS.
- Tiếp theo: khởi động Admin với bản mới, kiểm tra luồng tạo có/không có ảnh, tải ảnh thất bại và duyệt trên browser.

## Checkpoint chuyển đổi Admin Next.js — 06/12/2026

- IN_PROGRESS. Mục tiêu: thay thế Blazor sau khi hoàn thiện tương đương nghiệp vụ, giao diện DropX và kiểm thử thực tế; chưa đủ điều kiện nghiệm thu.
- Đã chạy API test 7261, Next dev 3001, Caddy HTTPS 7443; tin cậy CA local trong kho chứng chỉ người dùng. Qua proxy: CSRF 200, session/API 401 khi chưa đăng nhập, dashboard 307, demo calendar 404. `SangRentalTestDb` còn pending InitialCreate GUID và ModelSurchargePolicies; chưa thay schema hay ghi dữ liệu.
- Đã chuẩn bị `docs/review/ADMIN_NEXT_TEST_DATABASE_PROPOSAL.md`, chờ người dùng duyệt tạo database test riêng và chạy hai migration Up. Sau đó cần xác nhận đích, cập nhật allowlist test và kiểm thử auth, SQL, concurrency, idempotency, ảnh; không tự xóa database hoặc audit.
- Dashboard, đơn và xe đang thuê đã có bố cục DropX, thông báo chưa tích hợp và thao tác vô hiệu. Backend build PASS 0 lỗi/cảnh báo, Next production build/typecheck/lint PASS. Browser, login/logout, cookie, 403, thu hồi/hết hạn, CRUD và responsive NOT_RUN.
- File: ba trang `app/(admin)/{dashboard,orders,rentals}/page.tsx`, `DEVELOPMENT.vi.md`, proposal, `PROJECT_STATUS.md`, checkpoint. Không thêm package.
- Tiếp theo: chờ duyệt database; tiếp tục hoàn thiện và đối chiếu catalog, rich text, mẫu/giá/ảnh, fleet, bảo trì, voucher, các trang chờ; kiểm thử API và browser thực trước nghiệm thu.

- Cập nhật sau duyệt: đã tạo database riêng `SangRentalAdminNextTest_20261206` trên `127.0.0.1:1436`, xác nhận trống, áp hai migration Up được duyệt và xác minh migration history; không seed, không sửa database cũ. API chạy với kết nối database mới qua biến môi trường tạm, chưa tạo tài khoản hay chạy kiểm thử ghi. Bước tiếp: tạo tài khoản test riêng theo quy trình ứng dụng, điều chỉnh runner giới hạn đúng database mới, kiểm thử xác thực, API, concurrency và browser.

- Cập nhật kiểm thử thực: provisioning tạo tài khoản test, PASS login HTTPS, CSRF thiếu bị từ chối, cookie Secure/HttpOnly/path, session, đọc danh mục, logout và thu hồi cookie sao chép. Tài khoản test đã vô hiệu và audit được giữ. Chưa có tài khoản hoạt động để người dùng đăng nhập. Browser, SameSite, 403, hết hạn, CRUD, concurrency và idempotency chưa chạy; runner còn giới hạn database cũ.

- Phiên tiếp: `--test-database`, provisioning test và runner SQL cố định vào database mới được duyệt; bỏ tự chạy migration; API chạy lại từ bản build mới. Hướng dẫn provisioning tương tác đã cập nhật và chờ người dùng nhập mật khẩu. Thêm sắp xếp theo tên/mã cho loại và hãng; test SQL/API nhóm này PASS 12, DELETE hãng PASS 38, status SQL guard PASS; status HTTP FAIL tại Blazor SSR `Status form rendered`. Pricing SQL/SSR PASS 45. Trang chờ khách/liên hệ/bài viết/cài đặt đã có form hoặc danh sách vô hiệu; browser chưa kiểm tra. Còn thiếu tài khoản development hoạt động, browser/auth, các chức năng mẫu/ảnh/giá/fleet/bảo trì/voucher và nghiệm thu. File chi tiết ở PROJECT_STATUS.md.

- Bổ sung: Chrome PASS login sai/đúng, logout, chuyển hướng, cookie Strict/Secure/HttpOnly, danh mục, mobile login và định dạng VND; lỗi Node không tin cậy cert đã xử lý bằng `NODE_USE_SYSTEM_CA=1`. Test content media local PASS 19, danh mục SQL/API PASS 14 gồm trùng mã, pricing SQL/SSR PASS 45; test status HTTP vẫn FAIL ở Blazor SSR. Next production build/lint/typecheck PASS. Tài khoản `admin-dev` chưa thấy khi kiểm tra; người dùng sẽ tạo tương tác. File thêm: MoneyInput, NextBrowserTests.cs, next-admin-browser.cjs; không thêm package. Tiếp tục kiểm thử UI, session hết hạn, tạo mẫu/ảnh, giá, fleet, voucher, rich text và idempotency; không coi các nhóm hoàn thành.

- Bổ sung: session hết hạn PASS 3 với đồng hồ kiểm thử; thêm SessionExpiryTests.cs. Cài CKEditor cho Next chưa thành công: cài online treo, offline ENOTCACHED đối với `@ckeditor/ckeditor5-editor-multi-root`; package/lock không đổi, rich text chưa triển khai. Tiếp theo kiểm tra kết nối npm/cache và tiếp tục các phần độc lập. Người dùng cho biết sẽ tạo `admin-dev` tương tác, chưa xác nhận đã tạo.

- Cập nhật: cài ckeditor5 49.1.0 thành công khi cấu hình timeout/retry. Editor cơ bản ở tạo mẫu đã có và browser PASS nhập, đồng bộ HTML; chưa có upload ảnh/video và chưa kiểm chứng round-trip nội dung cũ nên kiểm duyệt vẫn textarea. Tiếp tục hoàn thiện adapter upload an toàn, test nội dung cũ, validation và browser thực. Package và lock đã thay đổi.

- Đã thêm phân trang client 10 mục cho lịch sử biển số/bảo trì/checklist; chưa browser test và API vẫn tải toàn bộ. Build production, lint, typecheck PASS. Đã sửa test status dùng tab setup và tìm trang phù hợp; chạy lại vượt qua phần SSR trạng thái/tạo loại nhưng FAIL tại model creation checkbox (test gửi form cũ `/catalog`). Tiếp tục chuyển test theo luồng tạo/duyệt mới, không xóa validation hoặc test để che lỗi.
# Giá theo phiên bản, voucher và báo giá — 05/12/2026

### Tiếp tục triển khai phương án B

- Sửa số ngày còn thiếu của voucher: tính bằng decimal trên backend và trả `remainingChargeableDays` dạng chuỗi tối đa bốn chữ số lẻ, tránh lỗi hiển thị số thực JavaScript khi tỷ lệ giờ lẻ do Admin cấu hình. Build backend và frontend cô lập PASS; typecheck/lint PASS; `--voucher-selection-only` 18 PASS; browser giả lập desktop/mobile PASS, gồm thiếu 0,1 ngày; HTTP 5 PASS và guard 7 PASS. Ca SQL cho giá trị trả về đã viết nhưng chưa chạy.

- Quy tắc chọn voucher được tách vào `VoucherSelection` và scope query `VoucherScope`; API tiếp tục chỉ nhận điều kiện khách cũ từ server, hiện mặc định chưa xác minh. `--voucher-selection-only` PASS 15 kiểm tra không SQL, gồm 6,5/7 ngày, không cho hai mã cùng loại, mã tắt/ẩn/sai phạm vi và ví dụ ba mã tổng 787.500 VND với dữ liệu đã giả lập xác minh. `--pricing-guards-only` PASS 7, gồm EF dịch điều kiện scope sang SQL không kết nối; `--pricing-http-only` PASS 5. Build cấu hình Pricing 0 lỗi/cảnh báo. Đây không phải chứng cứ khách cũ hoặc SQL thật hoạt động.

- Kiểm thử bổ sung: frontend build webpack trong bản sao tách biệt PASS; `scripts/pricing-browser.cjs` PASS desktop/mobile Chromium với API giả, gồm thông báo thiếu ngày, chọn mã đủ điều kiện, kết hợp mã khác loại và thay mã cùng loại. Không kiểm chứng SQL, API thật hay đường dẫn từ catalog hiện có. Đã tách chữ giao diện báo giá sang `frontend/src/messages/pricing.json` có đủ sáu locale; hiện website vẫn dùng tiếng Việt, chưa nối chọn ngôn ngữ. `scripts/pricing-translations.test.mjs` PASS kiểm đủ key/tham số. Không thêm package.
- Bổ sung kiểm thử HTTP không SQL: `--pricing-http-only` 5 PASS, gồm route báo giá từ chối đầu vào sai và người chưa đăng nhập bị chuyển khỏi `/pricing`. Đã viết ca SSR Admin/Staff, CSRF, cập nhật giá, stale version trong `PricingTests.cs`, build đạt, chưa chạy vì test DB còn migration chưa được phép áp dụng. Đã hỏi kênh xác minh email/SMS cho liên kết lịch sử khách nhưng chưa có phản hồi.

- Trạng thái: IN_PROGRESS. Đã tạo bảng giá theo khoảng hiệu lực (một giá hiện hành/mẫu), voucher theo loại/phạm vi và cấu hình hai ngưỡng phụ thu; lệnh Admin kiểm quyền, rowversion, SQL application lock và audit. Migration `20261205085125_PricingAndVouchers` chỉ thêm ba bảng/index trong Up, chưa áp dụng database nào.
- Đã có trang Admin `/pricing`, API public báo giá và trang độc lập `/bao-gia/[code]`; số tiền được truyền dưới dạng chuỗi decimal. Báo giá online là ước tính theo lựa chọn phương thức, không xác nhận thanh toán; voucher khách cũ chưa đủ điều kiện khi chưa xác minh danh tính/lịch sử thanh toán.
- Frontend: không ghi được `frontend/src/lib/catalog/types.ts`, `frontend/src/components/catalog/catalog-card.tsx`, `frontend/src/app/xe/[code]/page.tsx`; chưa thể nối nút/giá vào danh mục và chi tiết. Đã yêu cầu cấp quyền ghi. Không thay ACL.
- SQL: `--check-test-migrations` xác nhận test DB còn pending migration mới; đã tạo script review tại thư mục TEMP và đề nghị cho phép áp dụng riêng vào SangRentalTestDb. Chưa áp migration, chưa chạy test SQL/CSRF/concurrency/browser. Runner `--pricing-sql-only` đã chuẩn bị và kiểm tra allowlist, từ chối áp migration tự động.
- Kiểm thử: build API/Admin/test runner cấu hình Pricing PASS 0 lỗi/cảnh báo; `--pricing-http-only` PASS 3 (không SQL); `--rental-duration-only` PASS 15 trước các ca bổ sung; frontend typecheck và lint PASS trước thay đổi trang độc lập. Build mặc định thất bại vì API hiện chạy khóa DLL; build cấu hình riêng thành công.
- Kết quả mới nhất: build cấu hình Pricing PASS 0 lỗi/cảnh báo; `--rental-duration-only` 18 PASS; `--pricing-http-only` 3 PASS; frontend typecheck/lint PASS; `scripts/catalog.test.mjs` 2 PASS; EF xác nhận model khớp migration. Đã bổ sung `ModelPriceQueryService` để lấy giá chính xác tại thời điểm trả và `LateReturnSurcharge` dùng giá đó; chưa có luồng trả xe gọi hai thành phần này.
- Bổ sung: `--pricing-guards-only` PASS 6 kiểm tra không SQL cho quyền và bất biến lịch sử giá; đã chuẩn bị thêm ca SQL cho thời điểm đổi giá, báo giá và voucher, chưa chạy. Giá/tổng qua API là chuỗi decimal; tổng tính chính xác trước khi làm tròn một lần đến hai chữ số, giảm hiển thị là chênh lệch giữa tiền thuê và tổng.
- Chưa làm: xác minh khách cũ bằng tài khoản/phone/email, xác minh online theo payment, lưu snapshot khi booking và màn hình nhận/trả xe thực tế; các module booking/payment/customer/return chưa tồn tại. Chưa triển khai ứng dụng hay cập nhật DB phát triển; restart bản code mới trước migration sẽ khiến public catalog truy vấn bảng giá chưa tồn tại.
- File chính: PricingEntities.cs, PricingModelConfiguration.cs, PricingCommandService.cs, PublicPricingQueryService.cs, PublicPricingEndpoints.cs, PublicPricingContracts.cs, Pricing.razor, frontend/src/app/bao-gia/[code]/page.tsx, quote-form.tsx, quote/route.ts, money.ts, migration mới, PricingTests.cs cùng các file cấu hình/DTO liên quan. Không thêm package.
- Tiếp theo: chạy lại build và test sau sửa mới nhất; nếu được phép, đối chiếu schema test trước khi áp migration rồi chạy SQL, concurrency, quyền, CSRF và browser; sau khi cấp quyền file, nối website. Tiếp tục các phần còn thiếu mà không giả lập thanh toán/khách cũ.

- Bổ sung sau xác nhận: tiền thuê tối thiểu 1 ngày; tổng giảm tối đa 100%; tiền decimal, không làm tròn sớm; giá trả trễ dùng giá hiện hành. Đã thêm hàm tính mức giảm cộng trên tiền thuê gốc và hàm thời lượng thuê tối thiểu, phân biệt phụ thu trả trễ không áp tối thiểu. Build PASS 0 lỗi/cảnh báo; `--rental-duration-only` 13 checks PASS. Chưa nối vào giao diện, API hoặc database; còn phải thiết kế làm tròn cuối cùng và các module còn thiếu. Thêm file backend/SangRental.Domain/Pricing/VoucherDiscount.cs.

- Trạng thái: IN_PROGRESS. Người dùng duyệt phương án B: giá/ngày theo phiên bản; voucher theo loại, chọn tối đa một mã mỗi loại; phụ thu từ 2 giờ và 6 giờ, có thể cấu hình; trả trễ dùng giá ngày hiện hành và không áp voucher.
- Đã làm: thêm phép quy đổi thời lượng sang số ngày tính tiền với ngưỡng/phần trăm đầu vào có thể cấu hình; chưa kết nối chức năng vào ứng dụng hoặc database.
- Kiểm thử: build Identity Integration với OutDir tách biệt PASS 0 lỗi/cảnh báo; `--rental-duration-only` PASS 8 kiểm tra không SQL, gồm mốc 2 giờ, 6 giờ, 6 ngày 22 giờ, 27 giờ và cấu hình khác.
- File: backend/SangRental.Domain/Pricing/RentalDurationPricing.cs; tests/SangRental.Identity.Integration/Program.cs; docs/CURRENT_TASK.md. Không thêm package hoặc migration; không thay đổi database.
- Chưa làm: schema và version giá, admin giá/voucher/ngưỡng, API và giao diện báo giá, kết hợp voucher, xác minh khách cũ, payment và trả xe. Chưa có booking/customer/payment/return trong code hiện tại; không giả thanh toán thành công.
- Cần làm rõ: thời lượng dưới 2 giờ tính tiền thuê tối thiểu ra sao; cách làm tròn tiền VND; khi kết hợp voucher tổng phần trăm vượt 100%; điều kiện xác nhận khách cũ và thanh toán online, cũng như giá hiện hành không tồn tại lúc trả xe. Không tự quyết định quy tắc tài chính.
- Bước tiếp: chốt các quy tắc còn thiếu; triển khai schema additive được review, quản lý giá/voucher, tính báo giá và kiểm thử SQL/quyền/đồng thời; nối nghiệp vụ khách cũ/thanh toán/trả xe khi có nền tảng và các gate tương ứng.


### Bước 1: kiểm chứng giá và voucher trên database test — 05/12/2026

- Trạng thái: COMPLETED trong phạm vi bước 1; dừng trước bước 2 theo yêu cầu của người dùng.
- Đã review Up migration additive tạo ModelDailyPrices, RentalSurchargePolicies, Vouchers và ràng buộc/index; kiểm tra SangRentalTestDb chỉ pending PricingAndVouchers. Được người dùng cho phép, đã áp dụng migration này riêng vào SangRentalTestDb tại SQL local 127.0.0.1:1436; kiểm tra lại không còn pending. Không cập nhật database phát triển.
- Bổ sung kiểm thử SQL sửa/bật tắt voucher, rowversion cũ, lưu ngưỡng phụ thu và từ chối ngưỡng sai; thay đổi hai ca này được rollback. Runner giữ fixture test và vô hiệu tài khoản test sau chạy.
- Kết quả thực tế: build test runner cấu hình Pricing PASS, 0 lỗi/cảnh báo; pricing SQL/SSR 33 PASS gồm lịch sử giá, báo giá, cập nhật đồng thời, phân quyền, CSRF và ca mới; pricing HTTP 6 PASS; pricing guards 7 PASS; voucher selection 18 PASS; rental duration 18 PASS.
- File sửa: tests/SangRental.Identity.Integration/PricingTests.cs, docs/CURRENT_TASK.md. Không thêm package.
- Giới hạn: chưa kiểm thử browser với API/database thật; chưa áp migration sang DB phát triển; chưa có xác minh khách cũ/thanh toán thực tế và tích hợp booking/trả xe. Chưa thực hiện bước 2; chờ người dùng kiểm tra và đồng ý riêng.

## Chuyển khóa bigint sang GUID v7

- Trạng thái: IN_PROGRESS. Yêu cầu chuyển các khóa bigint và quan hệ, DTO/routes/services/frontend/test, tạo migration InitialCreate; không database update.
- Đã khảo sát: nhiều mã long trên backend, admin và tests; JS catalog-order chuyển ID sang Number; audit EntityId là bigint. Các migration/snapshot hiện có gồm thay đổi chưa commit, cần bảo toàn cho đến khi thay thế có thể kiểm chứng. Identity có khóa ghép và bảng claim dùng int; policy phụ thu dùng int ID cố định và check singleton, không thể thay bằng GUID tùy ý mà không điều chỉnh invariant.
- Đã đổi ContentMedia.Id sang Guid.CreateVersion7(), EF ValueGeneratedNever(), bỏ gán Guid.NewGuid trong endpoint. Build Infrastructure cấu hình Pricing PASS 0 lỗi/cảnh báo.
- Chưa chuyển những ID/FK bigint khác, DTO, route, UI, test; chưa tạo InitialCreate, chưa chạy test tích hợp. Không thay database.
- File thay đổi: Domain/CatalogFleet/ContentMedia.cs, Infrastructure/Persistence/CatalogFleetModelConfiguration.cs, Infrastructure/Media/ContentMediaEndpoints.cs, docs/CURRENT_TASK.md. Bước tiếp theo: chuyển domain, FK, service và contract theo từng nhóm; xử lý audit, singleton, Identity và JS; build/test trước khi thay migrations.

### Tiếp tục chuyển GUID v7 — 05/12/2026

- Trạng thái: IN_PROGRESS — code và migration đã chuyển, nhưng kiểm thử SQL/concurrency/authorization thực tế chưa chạy vì yêu cầu không cập nhật database; chưa xác minh browser và luồng end-to-end.
- Đã chuyển khóa bigint, khóa ngoại và audit sang Guid; các entity có khóa đơn tự tạo Guid.CreateVersion7, cấu hình EF khóa Guid ValueGeneratedNever. Chuyển route, DTO/service, Admin, JS sắp xếp, dữ liệu kiểm thử; singleton phụ thu có Guid và SingletonKey unique/check. Identity UserClaims/RoleClaims vẫn có khóa int do framework, không thuộc khóa long/bigint; các bảng khóa ghép vẫn giữ khóa ghép.
- Đã thay migration cũ bằng 20261205150036_InitialCreate và snapshot mới, SQL review ở %TEMP%/SangRental-InitialCreate-review.sql. Đã sao lưu migration cũ kể cả file chưa commit vào %TEMP%/SangRental-migrations-guid-c27d5e032c7f4404a9a76c45ed6cfdfa. Không update database; schema database hiện tại không tương thích mã mới, InitialCreate dành cho database trống.
- Build API, Admin, Identity Integration, CatalogFleet GuardSmoke cấu hình Pricing PASS 0 lỗi/cảnh báo. Tests không SQL: voucher 18 PASS, guards/model GUID 55 PASS, rental duration 18 PASS, pricing HTTP 6 PASS. EF has-pending-model-changes: không thay đổi; script migration sinh thành công; node --check và git diff --check PASS.
- Cần kiểm thử SQL trên database trống sau khi người dùng cho phép áp migration riêng: migration, CRUD, foreign keys, admin form, CSRF, authorization, concurrency, giá/voucher, ảnh và browser. Không chạy test runner tự migrate trên database hiện có. Chưa xác minh seed và mọi luồng chạy thực tế.
- Nhóm file: backend domain CatalogFleet/Pricing, Application contracts, API AdminEndpoints, Infrastructure persistence/media/security/migrations; admin Pages và catalog-order.js; tests Identity Integration và CatalogFleet GuardSmoke; docs/CURRENT_TASK.md. Không thêm package.

### Hiển thị tên mẫu tại trang công bố — 05/12/2026

- Trạng thái: COMPLETED. Đổi tiêu đề công bố mẫu từ mã nội bộ sang tên thương mại, nhất quán với danh sách mẫu.
- File sửa: admin/SangRental.Admin/Components/Pages/CatalogPublication.razor và docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: build Admin với OutDir tách biệt và --no-restore thành công, 0 lỗi/cảnh báo; git diff --check cho trang thành công.
- Chưa xác minh trực tiếp trên trình duyệt; cần chạy lại Admin với bản mới để quan sát giao diện.

### Gộp thêm và duyệt mẫu, giá và tách voucher — 06/12/2026

- Trạng thái: IN_PROGRESS. Cấu hình phụ thu riêng từng mẫu, áp dụng báo giá và trả trễ; mặc định làm tròn khoảng lẻ dương lên một ngày. Không cập nhật database.
- Đã khảo sát luồng hiện tại và xác nhận phương án B; tiếp theo triển khai lưu chính sách, trang thêm mẫu và trang voucher, rồi kiểm thử.

- Đã thêm hàm tính ngày mặc định, hàm phụ thu mặc định, entity và cấu hình EF cho chính sách riêng từng mẫu; chưa nối các phần này vào luồng nghiệp vụ hoặc giao diện, chưa tạo migration. Các thay đổi này chưa làm nhiệm vụ hoàn tất.
- Kiểm thử: build Identity Integration thành công, 0 lỗi, 1 cảnh báo retry do apphost đang bị khóa; --rental-duration-only đạt 25 kiểm tra không SQL, gồm các mốc mặc định.
- Tiếp theo: thiết kế chuyển tiếp chính sách cũ, tạo migration không áp dụng; nối lưu chính sách và báo giá/trả trễ; gộp tạo/duyệt/giá với xử lý lỗi tải ảnh và chống tạo trùng; tách voucher; build và kiểm thử phạm vi. Chưa chạy SQL/browser.

- Mốc 06/12: đã tạo migration ModelSurchargePolicies chưa áp dụng, sao chép chính sách chung sang các mẫu hiện có; nối báo giá và hàm tính trả trễ theo chính sách mẫu. Đã thêm lưu bản nháp gồm giá, nội dung và phụ thu trước tải ảnh, chống tạo trùng theo mã, gộp biểu mẫu tạo/công bố, tách trang voucher. Đang kiểm tra và hoàn thiện trường hợp lỗi, kiểm thử; chưa xác minh SQL/browser.

- Mốc 06/12: IN_PROGRESS — đã triển khai biểu mẫu gộp, lưu nháp/giá/chính sách theo mẫu trước upload, chuyển sang quản lý ảnh nếu upload thất bại hoặc gửi lặp; công bố vẫn qua guard và checkbox. Đã tách /vouchers, giữ /pricing để sửa giá và ngưỡng theo mẫu. ModelPriceQueryService có phép tính trả trễ theo giá hiện hành và policy mẫu; chưa có luồng nhận/trả xe gọi hàm này.
- Migration 20261205173802_ModelSurchargePolicies tạo bảng mới và sao chép policy chung cho mẫu có sẵn; đã sinh script %TEMP%/SangRental-policy-review.sql, EF xác nhận không còn thay đổi model chờ. Không áp migration hoặc cập nhật database. Down xóa bảng mới nếu được chạy; phải review trước vận hành.
- Build Identity Integration (gồm API/Admin), configuration ModelPolicy: PASS 0 lỗi/cảnh báo. Kiểm thử không SQL: pricing guards 62 PASS, thời lượng 25 PASS, voucher 18 PASS, HTTP 6 PASS; Node 10 PASS; node --check và git diff --check PASS. Đã viết ca SQL cho policy, concurrency, replay, quyền và voucher page nhưng chưa chạy; chưa xác minh browser, upload thật, SSR hoặc DB/migration thực tế.
- File chính: CatalogCreate.razor, CatalogNew.razor, Pricing.razor, Vouchers.razor, MainLayout.razor, App.razor, surcharge-fields.js; CatalogFleetSetupService.cs, PricingCommandService.cs, PublicPricingQueryService.cs, ModelPriceQueryService.cs, PricingEntities.cs, PricingModelConfiguration.cs, RentalDurationPricing.cs, LateReturnSurcharge.cs, migration/snapshot; PricingTests.cs, Program.cs, surcharge-fields.test.mjs. Không thêm package.
- Bước tiếp: review và xin phép riêng áp migration trên database test phù hợp (schema GUID); sau đó chạy test SQL/SSR/concurrency và kiểm thử browser các luồng thành công, ảnh lỗi/gửi lặp, voucher, ngưỡng/mặc định. Không đánh dấu hoàn thành trước các kiểm thử này.

### Phân cách số tiền trong Admin — 06/12/2026

- Trạng thái: COMPLETED trong phạm vi hiển thị ô nhập tiền. Hai trường giá/ngày ở trang thêm mẫu và quản lý giá định dạng 150.000; phần thập phân dùng dấu phẩy, dữ liệu gửi giữ độ chính xác decimal. Không đổi các trường phần trăm hoặc phút.
- File: CatalogCreate.razor, Pricing.razor, App.razor, wwwroot/money-input.js, scripts/money-input.test.mjs, scripts/money-input-browser.cjs, checkpoint. Không thêm package hoặc cập nhật database.
- Kiểm thử: build Admin ModelPolicy PASS 0 lỗi/cảnh báo; Node 2 PASS; Chrome headless với form giả lập PASS nhập/xóa/giá trị gửi/validation/cập nhật động; node --check và git diff --check PASS. Chưa kiểm tra form Admin thật với SQL; nhiệm vụ gộp mẫu và migration trước đó vẫn IN_PROGRESS như checkpoint trên.

### Tiếp tục chuyển đổi Admin — phiên được phê duyệt
- IN_PROGRESS: khôi phục API/Next/Caddy và xác minh admin-dev; xử lý test status tại CatalogStatusTests.cs:121 trước các nhóm nghiệp vụ.
- Chưa thay code hoặc chạy kiểm thử trong phiên mới. Không migration/seed hoặc sửa schema. Người dùng đã được hướng dẫn provisioning tương tác nếu cần.
- Tiếp theo: xác minh database/tài khoản và sửa test theo form tạo mẫu hiện hành, giữ validation ảnh/giá/duyệt.
- Test status: đã thay form cũ tại CatalogStatusTests.cs bằng multipart /catalog/new; kiểm tra chưa xác nhận không tạo mẫu và xác nhận tạo draft có giá. Media test dùng thư mục riêng artifacts/status-media-tests/<suffix>, không dùng R2. `dotnet run --project tests/SangRental.Identity.Integration --no-restore -- --status-isolated` PASS 28. Fixture test giữ trong DB được duyệt; user test bị vô hiệu, không động admin-dev.
- Khởi động nền API/Next/Caddy bằng Start-Process bị hệ thống từ chối tự động; chưa xác minh URL hoặc tài khoản. Người dùng xác nhận đã tạo admin-dev, chưa kiểm tra hoạt động thực tế. Tiếp theo: xử lý khởi động khi được phép, xác minh session; kiểm tra editor/media theo endpoint yêu cầu owner đã tồn tại, hoàn thiện và kiểm thử các nhóm còn lại. Không chạy migration.
- Sau test bổ sung: status-isolated PASS 35, bao gồm 401 ẩn danh, 403 Staff và từ chối POST thiếu CSRF trên catalog management; tạo mẫu SSR xác nhận có giá và ảnh chính hiển thị, chuyển sang phục hồi công bố khi loại chưa duyệt. Đây là test API/Blazor, không phải Next E2E.
- DEVELOPMENT.vi.md: cập nhật kết quả HTTPS đã kiểm tra trước đây, hướng dẫn dừng và lưu ý provisioning chỉ tạo mới. Người dùng xác nhận đã tạo admin-dev; chưa xác minh role/hoạt động/login. Lệnh khởi động ba dịch vụ bị auto-review từ chối không nêu lý do chi tiết; đã nhờ người dùng khởi động thủ công theo tài liệu.
- Tiếp theo: khi dịch vụ hoạt động chạy Next browser; hoàn thiện editor upload và round-trip, chống trùng và các nhóm nghiệp vụ theo yêu cầu. Endpoint content-media yêu cầu owner tồn tại, tạo mẫu cần thiết kế lưu nháp trước upload mà vẫn giữ an toàn retry. Không schema/migration.
- Kiểm thử bổ sung sau thay đổi cuối: `--status-isolated` PASS 45, gồm 401/403 đọc brands/models/vouchers/fleet, thiếu CSRF cho sửa trạng thái và xác minh không đổi dữ liệu, cùng các ca tạo mẫu/ảnh/giá trước đó. Không chạy lại các nhóm không liên quan.
- Hiện tiếp tục nhóm rich text: backend chỉ nhận upload media cho model/category đã tồn tại; cần hỗ trợ owner ở màn duyệt trước, giữ nguyên nội dung cũ và chặn gửi khi upload đang diễn ra; kiểm thử round-trip/sanitization trước nghiệm thu.
- Kiểm tra trực tiếp UserManager qua test factory với cấu hình bắt buộc DB SangRentalAdminNextTest_20261206: không tìm thấy username admin-dev. Người dùng nói đã tạo nhưng chưa rõ tên/lệnh/database; đã hỏi lại, không chỉnh sửa tài khoản. Test status PASS 45 sau kiểm tra; probe chỉ đọc đã gỡ khỏi test, assertion không thay đổi.
- Các cổng 7261/3001/7443 vẫn chưa lắng nghe; chờ người dùng khởi động theo hướng dẫn do lệnh khởi động nền bị auto-review từ chối. Next browser và login tài khoản thật BLOCKED; tiếp tục editor và kiểm thử độc lập khi có thể.
- Rich text IN_PROGRESS: rich-text-editor.tsx thêm ImageUpload dùng API content-media và CSRF cho owner model/category đã tồn tại, kiểm tra URL trả về, hỗ trợ hủy và theo dõi PendingActions; publication-form.tsx sử dụng editor, chặn công bố khi upload đang chạy, kiểm tra giới hạn mô tả. Tạo mới chưa thể upload nội dung trước khi có owner; video upload, round-trip nội dung cũ/XSS và lỗi upload chưa kiểm thử. Không coi editor hoàn tất; thận trọng khi dùng dữ liệu thật.
- Sau thay đổi: Next production build PASS, typecheck sau build PASS, ESLint PASS không cảnh báo. Chưa chạy browser/API end-to-end, do 3 dịch vụ chưa chạy; cần test HTML cũ, ảnh/video, lỗi, CSRF, upload và bảo toàn nội dung trước nghiệm thu.
- Không tìm thấy admin-dev qua UserManager trên DB test; chờ người dùng xác nhận tên và lệnh provisioning. Tiếp theo: khi có dịch vụ, test editor/publication bằng dữ liệu test, sau đó tiếp tục các nhóm còn lại. Không sửa schema hoặc migration.
- `--rich-text-only` PASS: kiểm tra sanitization backend/XSS và legacy text hiện có; đây không phải kiểm chứng round-trip CKEditor hoặc upload Next. Chưa chạy browser thực do môi trường chưa khởi động.
- Chẩn đoán đăng nhập: API 7261 chạy với --test-database, Next 3001 và Caddy 7443 đang lắng nghe; login page và CSRF qua HTTPS trả 200, đăng nhập user chẩn đoán không tồn tại trả 401. `--inspect-development-admin` chỉ đọc xác nhận user `admin` active, role Admin, không khóa; `admin-dev` không tồn tại. Chưa xác định nguyên nhân thông báo chung của browser; chờ tên đăng nhập và log API đã loại dữ liệu nhạy cảm. Chưa thay mật khẩu hoặc tài khoản. File bổ sung mode kiểm tra: tests/SangRental.Identity.Integration/Program.cs.

### Kiểm tra phiên tiếp tục Admin Next.js — 06/12/2026

- Trạng thái: IN_PROGRESS. Phạm vi người dùng gửi bị cắt tại Nhóm 2; đã đề nghị gửi phần còn lại.
- Đã xác minh các cổng 7261, 3001, 7443 và SQL 1436 đang lắng nghe; API chạy với `--test-database`, mã cấu hình chỉ định `SangRentalAdminNextTest_20261206` trên SQL local. Chưa xác minh độc lập connection runtime, chưa kiểm thử ghi.
- Browser HTTPS có session Admin; endpoint session không trả username. Đã yêu cầu username, không yêu cầu mật khẩu; không sửa tài khoản. Trang loại xe tải được và hiển thị dữ liệu, tìm kiếm, lọc và phân trang; chưa kiểm thử hành vi hoặc CRUD.
- Không khởi động lại/dừng dịch vụ, không sửa code, package, database hoặc migration. Chưa chạy test mới.
- Tiếp theo: xác minh database runtime và username; kiểm thử nhóm loại/hãng theo yêu cầu, sửa lỗi và nghiệm thu; nhận phần yêu cầu còn thiếu để hoàn thiện các nhóm tiếp theo.

### Tiếp tục Admin Next.js — xác minh môi trường và nhóm 1

- Trạng thái: IN_PROGRESS. Mục tiêu: nghiệm thu lần lượt các nhóm Admin Next.js; nhóm loại/hãng đang kiểm tra, các nhóm sau chưa nghiệm thu.
- Đã đối chiếu kết nối SQL thực tế của tiến trình API 21452 qua sys.dm_exec_sessions: database `SangRentalAdminNextTest_20261206`. Cấu hình API dùng `--test-database`. UserManager chỉ đọc xác nhận `admin` active, role Admin, không bị khóa; người dùng xác nhận đăng nhập bằng `admin`.
- `--catalog-management-only` PASS 14 trên database test: tạo, mã trùng, tìm/lọc, sửa/xóa fixture test, từ chối Staff và RowVersion cũ. Runner tạo tài khoản riêng, vô hiệu riêng các tài khoản đó; không sửa `admin`. Không chạy lại `--status-isolated`.
- Còn lại nhóm 1: browser CRUD và validation, lọc/sắp xếp/phân trang, thông báo, CSRF/If-Match và đối chiếu Blazor; chưa tuyên bố hoàn thành. Nhóm 2–7 chưa nghiệm thu.
- Chưa thay code/package/schema; không restart dịch vụ. Bước tiếp theo: kiểm tra browser bằng dữ liệu/tài khoản test tách biệt và bổ sung kiểm thử còn thiếu; giữ nguyên dữ liệu/tài khoản người dùng.

- Cập nhật nhóm 1: mở rộng `tests/SangRental.Identity.Integration/CatalogManagementTests.cs` với thiếu If-Match cho loại/hãng, thiếu CSRF khi sửa loại, page/sort không hợp lệ, quyền Staff và RowVersion cũ cho hãng. Build test runner riêng trong `artifacts/catalog-verification` PASS 0 lỗi/cảnh báo; `--catalog-management-only` PASS 21 trên database test. Chạy trước đó đạt 19; bản cuối đạt 21. Không chạy `--status-isolated`, không thay code ứng dụng hoặc package.
- Chưa nghiệm thu: browser CRUD/tìm/lọc/sắp xếp/phân trang và đối chiếu Blazor, các ca lỗi còn lại; các nhóm 2–7 vẫn chưa hoàn thành. Tiếp tục bằng phiên thử nghiệm riêng, không ảnh hưởng phiên `admin`.

### Cấu hình API cho sangtest
- IN_PROGRESS: đã thêm scripts/run-api-sangtest.ps1 đọc credential từ user-secrets trong bộ nhớ, chỉ chấp nhận SQL local 1436 và trỏ API sang sangtest; không đổi cấu hình runner test cũ.
- Đã kiểm tra cú pháp script và chuỗi kết nối đích; chưa xác minh kết nối thực tế hoặc schema/migration. API cổng 7261 đang chạy cấu hình cũ; cần dừng và chạy script mới. Không áp migration, không ghi database.
- Tiếp theo: xác minh kết nối và schema sangtest sau khi chạy API; nếu cần tạo schema, xin phép riêng trước khi áp migration.
