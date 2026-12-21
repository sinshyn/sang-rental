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

### Khởi tạo schema sangtest
- COMPLETED trong phạm vi migration được duyệt: xác minh sangtest tại SQL local 127.0.0.1:1436 trống, review Up và áp InitialCreate, ModelSurchargePolicies; không thay database khác.
- Kiểm tra sau áp: 30 bảng, đúng hai migration trong history, 0 mẫu xe; API /health/ready HTTP 200. Chưa tạo tài khoản Admin, chưa kiểm thử đăng nhập hoặc CRUD.
- Tiếp theo: tạo Admin đầu tiên tương tác trên sangtest; không chạy test ghi fixture vào database này.

## Tạo và công bố mẫu xe — 11/12/2026

- Trạng thái: IN_PROGRESS. Giữ lựa chọn hiển thị trang chủ; ảnh tải lên tự hiển thị, không yêu cầu duyệt từng ảnh.
- Đã thay thông báo lỗi chung bằng lỗi theo bước và mã API; cung cấp liên kết kiểm tra ảnh và tiếp tục công bố bản nháp, giữ mã yêu cầu để tránh tự tạo mẫu trùng. Dùng API chi tiết để lấy phiên bản mẫu trước công bố. Đồng bộ điều kiện phiên bản loại xe giữa công bố và truy vấn công khai.
- File: admin/sangrental-admin/components/model-create.tsx, publication-form.tsx; backend/SangRental.Infrastructure/Persistence/CatalogFleetCommandService.cs; docs/CURRENT_TASK.md. Không thêm package hoặc migration.
- Kiểm thử: build API PASS; build production Admin PASS trước thay đổi chia sẻ thông báo lỗi cuối cùng; lint và typecheck ban đầu PASS. Chưa kiểm thử browser/API/SQL, lỗi gián đoạn hoặc concurrency thực tế. Chưa xác định nguyên nhân cụ thể lỗi ảnh người dùng gặp.
- Còn lại: kiểm tra lint/typecheck sau thay đổi cuối; kiểm thử luồng tạo, ảnh, công bố, hiển thị trang chủ, thử lại và quyền trên môi trường test được phép; cải thiện tiếp tục tự động sau lỗi tải ảnh nếu cần. Hiện phục hồi yêu cầu kiểm tra ảnh đã lưu và công bố lại, chưa tự tải tiếp các ảnh còn thiếu.

## Tiếp tục tải ảnh khi bị gián đoạn — 11/12/2026

- Trạng thái: IN_PROGRESS. Đã triển khai mã yêu cầu ảnh dựa trên ID ảnh, khóa SQL theo mẫu, xác minh hash nội dung và người tạo; API tra cứu yêu cầu đã lưu. Không thêm migration hoặc package.
- Giao diện lưu mã và hash trong localStorage; thử lại kiểm tra ảnh đã lưu và tải ảnh còn thiếu, chọn ảnh đại diện rồi công bố; chọn lại đúng dữ liệu và ảnh sau khi mở lại trang. Nếu lưu trữ trình duyệt bị chặn, chỉ thử lại được khi trang còn mở. Giữ ô hiển thị trang chủ và cơ chế quản lý ảnh.
- File: CatalogMediaEndpoints.cs, CatalogImageService.cs, model-create.tsx, tests/SangRental.Identity.Integration/Program.cs, MediaTests.cs, ModelImageRetryTests.cs, docs/CURRENT_TASK.md. Các thay đổi trước đó trong publication-form.tsx và CatalogFleetCommandService.cs được giữ.
- Kiểm thử: build runner và backend PASS; --media-only PASS 47 kiểm tra không SQL; --model-image-retry-only PASS 15 kiểm tra SQL/API trên SangRentalAdminNextTest_20261206, gồm upload đồng thời, CSRF, ẩn danh, kiểm tra lại trạng thái và từ chối nội dung khác. TypeScript và lint PASS. Build Admin sau thay đổi cuối đang chạy.
- Chưa kiểm thử browser luồng tạo, gián đoạn, khôi phục sau đóng trang, công bố và hiển thị thực tế trên website; chưa xác định lỗi ảnh ban đầu. Bước tiếp theo: chạy các ca browser với môi trường test được phép và kiểm tra kết quả, đặc biệt thử lại sau gián đoạn công bố.
- Cập nhật: build production Admin sau thay đổi cuối PASS.


### Xem trước ảnh khi thêm mẫu xe
- Trạng thái: IN_PROGRESS. Mục tiêu: hiển thị thumbnail ảnh đại diện và ảnh bổ sung, bấm để xem lớn, giữ nguyên luồng gửi và thử lại.
- Đã thêm xem trước và dialog trong admin/sangrental-admin/components/model-create.tsx; không thêm package. URL tạm được thu hồi khi đổi ảnh hoặc rời trang.
- Kiểm thử: ESLint file và TypeScript PASS; git diff --check PASS. Build BLOCKED do không kết nối được Google Fonts. Chưa kiểm thử browser hoặc luồng gửi/thử lại thực tế.
- Tiếp theo: build khi có kết nối font và kiểm thử browser chọn/chọn lại, mở/đóng dialog và gửi/thử lại.

### Giá thuê và phụ thu trả trễ theo đơn
- Trạng thái: IN_PROGRESS. Quy tắc đã chốt: cấu hình ngưỡng là tùy chọn; mặc định phần trễ dương làm tròn lên ngày; phụ thu dùng giá ngày đã chốt lúc thuê, kể cả khi giá mẫu thay đổi.
- Form đã có nhánh không chọn ngưỡng và gửi null; thêm nhãn không bắt buộc. Chưa xác định hoặc tái hiện nguyên nhân người dùng thấy bắt buộc. ModelPriceQueryService yêu cầu truyền giá đã chốt thay vì truy vấn giá lúc trả; LateReturnSurcharge dùng tên tham số tương ứng. Chưa có booking snapshot hoặc luồng nhận xe gọi hàm và thông báo thu thêm.
- File: model-create.tsx, ModelPriceQueryService.cs, LateReturnSurcharge.cs, PricingTests.cs, Program.cs và checkpoint. Không thêm package, migration hoặc ghi database.
- Kiểm thử: build test runner cách ly PASS 0 lỗi/cảnh báo; --rental-duration-only PASS 29 không SQL; ESLint file, TypeScript và git diff --check cho các file sửa PASS. Build mặc định bị từ chối quyền ghi obj; build cách ly thành công. Chưa chạy SQL, browser hoặc nghiệm thu đầu cuối; test SQL đã cập nhật nhưng chưa chạy.
- Tiếp theo: tái hiện lỗi form trên browser; khi triển khai booking/nhận xe cần lưu giá chốt đáng tin cậy, truyền giá vào phép tính và hiển thị khoản cần thu dựa trên thanh toán được xác minh; kiểm thử quyền, concurrency và idempotency theo luồng thực tế.

### Ảnh đại diện trong danh sách mẫu xe
- Trạng thái: IN_PROGRESS. Thêm thumbnail ảnh chính cho từng mẫu, hiển thị trạng thái khi chưa có ảnh hoặc tải ảnh lỗi; dùng endpoint ảnh quản trị hiện có.
- File: backend/SangRental.Api/CatalogManagementEndpoints.cs, admin/sangrental-admin/components/model-list.tsx, checkpoint. Không thêm package hay migration.
- Kiểm thử: backend build cách ly PASS 0 lỗi/cảnh báo; TypeScript, ESLint file và git diff --check PASS. Chưa kiểm tra API với SQL hoặc giao diện browser. Lần build đầu thiếu dung lượng đĩa; đã xóa riêng thư mục build tạm do phiên này tạo và build lại thành công bằng output đã có.
- Tiếp theo: kiểm tra danh sách có ảnh, không ảnh, ảnh lỗi và đổi ảnh chính trên browser với dữ liệu test được phép.

### Nút đóng ảnh xem trước
- Trạng thái: COMPLETED trong phạm vi thay nhãn nút. Nút đóng ảnh lớn dùng biểu tượng X và giữ nhãn truy cập; không thêm package.
- File: admin/sangrental-admin/components/model-create.tsx, checkpoint. Chưa kiểm tra trực quan trên browser.

### Đóng ảnh khi bấm nền ngoài
- Trạng thái: IN_PROGRESS. Đã bổ sung đóng hộp ảnh khi bấm nền bên ngoài; giữ nút X và Escape. File: admin/sangrental-admin/components/model-create.tsx, checkpoint; không thêm package. Chưa kiểm tra hành vi trên browser.

### Loại xe hoạt động không cần duyệt riêng
- Trạng thái: IN_PROGRESS. Người dùng xác nhận loại hoạt động được công khai cả mô tả và media hiện có. Bỏ điều kiện duyệt phiên bản loại trong công bố mẫu, danh sách công khai và media; vẫn yêu cầu loại hoạt động, bản dịch tiếng Việt và các điều kiện của mẫu. Không thay dữ liệu hiện có, package hay schema.
- File: CatalogFleetCommandService.cs, PublicCatalogQueryService.cs, CatalogMediaEndpoints.cs, ContentMediaEndpoints.cs, CatalogStatusTests.cs, MediaTests.cs, ContentMediaTests.cs, checkpoint. Test SQL được điều chỉnh dùng loại chưa duyệt nhưng chưa chạy.
- Kiểm thử: build runner/API/Admin cách ly với -m:1 PASS 0 lỗi/cảnh báo; media-only 47 PASS và rich-text-only PASS không SQL; git diff --check PASS. Build song song đầu lỗi khóa cache do dùng chung thư mục trung gian; build tuần tự thành công.
- Chưa xác minh API/SQL/browser, công bố mẫu của người dùng, hiển thị website hay dữ liệu đang chạy. Tiếp theo kiểm thử trên môi trường test được phép, sau đó triển khai/restart dịch vụ tương ứng và thử lại bản nháp; giữ nguyên kiểm soát duyệt mẫu xe.

### Icon sửa và xóa danh mục
- Trạng thái: COMPLETED trong phạm vi thay giao diện nút sửa/xóa loại xe và hãng xe bằng icon; giữ hành vi, điều kiện vô hiệu hóa, nhãn truy cập và xác nhận xóa. Không thêm package.
- File: admin/sangrental-admin/components/catalog-management.tsx, checkpoint. ESLint file và git diff --check PASS; chưa kiểm tra trực quan browser.

### Thumbnail và thao tác danh sách mẫu xe
- Trạng thái: IN_PROGRESS. Nếu API danh sách phiên bản cũ chưa trả mã ảnh chính, giao diện tra cứu ảnh chính qua API quản trị hiện có; có trạng thái tải/lỗi/chưa có ảnh. Chưa xác minh nguyên nhân thực tế ảnh của người dùng không hiện.
- Cột thao tác dùng icon sửa và ngừng hoạt động. Sửa mở trang tập hợp form thông tin công bố, ảnh, giá và phụ thu hiện có; ngừng hoạt động yêu cầu xác nhận, gọi API status với If-Match và giữ lịch sử. Người dùng đã chọn ngừng hoạt động thay xóa dữ liệu.
- File: admin/sangrental-admin/components/model-list.tsx, app/(admin)/catalog/models/[id]/edit/page.tsx và checkpoint; không thêm package. ESLint và TypeScript PASS; git diff --check PASS. Chưa kiểm thử browser, API thật, thao tác ngừng hoạt động, sửa thông tin hoặc ảnh có sẵn.
- Tiếp theo: kiểm tra với backend và dữ liệu thực tế được phép, gồm trường hợp API cũ/mới, không có ảnh chính, lỗi tải, xác nhận/hủy và rowversion cũ; xác minh phạm vi trường sửa hiện có.

### Thống nhất giao diện thêm và sửa mẫu xe — 17/12/2026
- Trạng thái: IN_PROGRESS. Mục tiêu: dùng chung giao diện thêm/sửa, giữ luồng lưu hiện có. Đã tách bộ chọn và xem trước ảnh dùng chung; trang sửa có bộ chọn ảnh đại diện/bổ sung, thumbnail ảnh đã lưu và xem lớn, vẫn giữ các thao tác ảnh hiện có. Trang ảnh riêng vẫn dùng giao diện cũ.
- File: components/model-image-picker.tsx, model-create.tsx, model-images.tsx, app/(admin)/catalog/models/[id]/edit/page.tsx và checkpoint. Không thêm package, không sửa backend/schema.
- Kiểm thử: TypeScript và ESLint các file liên quan PASS. Chưa kiểm thử browser hoặc API/SQL; chưa xác minh tải ảnh thất bại/mất phản hồi, chọn ảnh chính và thao tác đồng thời.
- Chưa hoàn thành: trang sửa vẫn ghép các form công bố, ảnh, giá riêng; chưa dùng chung toàn bộ bố cục với trang thêm. Cần hoàn thiện bố cục chung, kiểm tra các trạng thái ảnh và đầy đủ luồng tạo/sửa trước nghiệm thu.

- Tiếp tục ngày 17/12: thêm ModelFormLayout dùng chung khung trang/thẻ cho thêm và sửa; trang sửa đặt các khối thông tin công bố, giá/phụ thu và ảnh trong cùng khung. Giữ các form lưu độc lập và các trang công bố, giá, ảnh riêng. Các trường và thứ tự chưa hoàn toàn trùng trang thêm; loại/hãng chưa được API công bố trả về để hiển thị. Không thêm package hay sửa backend.
- Kiểm thử sau thay đổi: TypeScript, ESLint các file liên quan và git diff --check theo file PASS. Build production thất bại vì không kết nối được Google Fonts (Geist và Geist Mono). Chưa kiểm thử browser/API/SQL, trạng thái đồng thời hoặc các bước tải ảnh/công bố. Trạng thái vẫn IN_PROGRESS; tiếp theo đối chiếu đầy đủ trường/thứ tự và nghiệm thu các luồng trên môi trường được phép.

- Tiếp tục: trang sửa sắp theo thứ tự tên, loại, hãng, giá/phụ thu, tóm tắt/mô tả, ảnh, kiểm duyệt; loại/hãng chỉ đọc vì chưa có chức năng sửa. API đọc công bố trả thêm tên loại và hãng kể cả khi không hoạt động. Form công bố gắn các trường bằng thuộc tính form để bố cục giữ thứ tự DOM và không lồng form; lưu giá, phụ thu và ảnh vẫn riêng. File bổ sung: CatalogManagementEndpoints.cs, rich-text-editor.tsx, publication-form.tsx, model-pricing.tsx, model-images.tsx, trang edit và model-form-layout.tsx. Không thêm package hoặc migration.
- TypeScript, ESLint các file liên quan và git diff --check PASS. Build backend chưa thành công: build mặc định bị từ chối ghi obj; build cách ly bị từ chối đọc NuGet.Config. Chưa kiểm thử browser, API/SQL, thay đổi đồng thời hoặc toàn bộ luồng lưu. IN_PROGRESS; cần xác minh build/API, thứ tự tab và các form, ảnh, giá, phụ thu, kiểm duyệt trên môi trường phù hợp.

### Giao diện ảnh khi sửa mẫu xe
- IN_PROGRESS: ảnh đã lưu đang hiển thị được đặt ngay dưới mục ảnh đại diện hoặc ảnh bổ sung cùng bộ chọn/xem trước của trang thêm. Tải toàn bộ trang ảnh để không bỏ sót ảnh chính; thao tác chọn ảnh chính, ẩn/hiện và ngừng sử dụng được giữ trong mục quản lý thu gọn, bao gồm ảnh đã ẩn/ngừng sử dụng. Nút tải chỉ xuất hiện khi chọn ảnh mới; không đổi API hay package.
- File: admin/sangrental-admin/components/model-image-picker.tsx, model-images.tsx và checkpoint. TypeScript và ESLint PASS sau điều chỉnh. Chưa kiểm thử browser hoặc API thật, đặc biệt nhiều trang ảnh, tải thất bại và ảnh chính.

### Bỏ lý do kiểm duyệt mẫu xe
- IN_PROGRESS: bỏ trường lý do ở thêm/sửa/công bố mẫu trong Next và Blazor; PublishModelRequest cho phép thiếu lý do, vẫn giữ xác nhận, phân quyền, kiểm tra công bố và audit Published. Lý do kiểm duyệt loại xe giữ nguyên. Không thêm package/schema.
- File: backend/SangRental.Application/CatalogFleet/PublicCatalogContracts.cs; admin/sangrental-admin/components/model-create.tsx, publication-form.tsx; admin/SangRental.Admin/Components/Pages/CatalogCreate.razor, CatalogPublication.razor; checkpoint.
- Kiểm thử: TypeScript, ESLint và git diff --check PASS; backend build cách ly PASS 0 lỗi/cảnh báo với CopyLocalLockFileAssemblies=false. Build Blazor chưa chạy được: nguồn NuGet offline thiếu Microsoft.AspNetCore.App.Internal.Assets 10.0.11. Build đầu hết dung lượng, đã xóa riêng thư mục build tạm do tác vụ tạo. Chưa kiểm thử browser/API/SQL, quyền/concurrency hoặc phục hồi nháp cũ.
- Nháp yêu cầu đang chờ từ phiên bản cũ có thể chứa chữ ký gắn với lý do cũ, không thể thử lại trực tiếp sau khi bỏ trường; giao diện hướng dẫn kiểm tra mẫu đã lưu và công bố từ trang quản lý. Tiếp theo xác minh các luồng tạo/sửa/công bố và trường hợp nháp cũ trong môi trường được phép; build Blazor khi có package.

### Thao tác ảnh trực tiếp khi sửa mẫu
- IN_PROGRESS: bỏ khu quản lý ảnh đã lưu trên trang sửa; thumbnail ảnh đang hiển thị có nút thùng rác khi hover/focus hoặc trên thiết bị cảm ứng. Xác nhận trước khi gọi API ngừng sử dụng có If-Match và audit; ảnh chính có cảnh báo cần thay thế. Ô dấu cộng chọn và tải ngay ảnh mới, gồm ảnh đại diện và ảnh bổ sung; giữ xem lớn. Trang quản lý ảnh riêng và backend không đổi.
- File: admin/sangrental-admin/components/model-images.tsx và checkpoint; không thêm package. TypeScript, ESLint và git diff --check PASS. Chưa kiểm thử browser/API/SQL, lỗi tải một phần, trạng thái ảnh chính, thao tác đồng thời hoặc thiết bị cảm ứng; cần kiểm tra trước nghiệm thu.
- Điều chỉnh: ẩn ô thêm ảnh đại diện khi đã có ảnh chính đang hiển thị; chỉ hiện ô thêm sau khi tải được danh sách và không có ảnh chính. TypeScript và ESLint PASS; chưa kiểm thử browser/API, trạng thái vẫn IN_PROGRESS.

### Ô thêm ảnh trong trang thêm mẫu
- IN_PROGRESS: trang thêm dùng ô dấu cộng cho ảnh đại diện và ảnh bổ sung; chỉ hiện ô thêm ảnh đại diện khi chưa chọn ảnh. Ảnh đã chọn có xem lớn và nút xóa thumbnail, ảnh bổ sung có thể chọn thêm nhiều lần; danh sách tệp được đồng bộ với input để giữ luồng gửi và thứ tự phục hồi hiện có. Khóa chọn/xóa trong lúc gửi.
- File: admin/sangrental-admin/components/model-image-picker.tsx, model-create.tsx và checkpoint. Không thêm package hoặc sửa backend. TypeScript, ESLint và git diff --check PASS; chưa kiểm thử browser, chọn nhiều lần/xóa, DataTransfer trên trình duyệt mục tiêu hoặc luồng gửi/phục hồi thực tế.

### Khoảng trắng cuối trang admin
- IN_PROGRESS: cố định khung admin theo viewport và giới hạn vùng cuộn vào nội dung chính, thêm min-height/min-width cho flex để tránh tràn; footer vẫn nằm sau nội dung. File: admin/sangrental-admin/app/(admin)/layout.tsx và checkpoint. TypeScript, ESLint và git diff --check PASS. Chưa tái hiện hoặc kiểm thử trực quan desktop/mobile, vùng cuộn sidebar, bàn phím ảo hay dialog; cần xác minh trên browser trước khi kết luận nguyên nhân và nghiệm thu.

### Danh sách mẫu xe và kéo thả thứ tự
- IN_PROGRESS: bảng gồm ảnh, tên, loại, giá/ngày hiện hành, thứ tự từ 1, trạng thái và thao tác; kéo bằng chuột/cảm ứng hoặc dùng phím mũi tên trên tay nắm. Gọi API thứ tự hiện có với phiên bản toàn bộ danh sách, tải lại sau khi lưu; giữ kiểm tra quyền, CSRF, khóa SQL và audit hiện có. API danh sách trả thêm loại và giá có hiệu lực tại thời điểm đọc.
- File: admin/sangrental-admin/components/model-list.tsx, backend/SangRental.Api/CatalogManagementEndpoints.cs và checkpoint. Không thêm package hoặc migration. TypeScript, ESLint, git diff --check và build API cách ly (CopyLocalLockFileAssemblies=false) PASS. Chưa kiểm thử browser/cảm ứng/bàn phím, API với SQL, xung đột phiên bản hoặc trường hợp giá chưa có/hết hiệu lực; cần xác minh trước nghiệm thu.
- Điều chỉnh trạng thái trong danh sách thành ô chọn hình viên thuốc: hoạt động xanh, tạm dừng vàng, ngưng hoạt động xám; giữ logic cập nhật. TypeScript, ESLint và git diff --check PASS; chưa kiểm tra trực quan trên browser và chế độ tối.
- Chiều rộng viên trạng thái tự theo nhãn đang chọn và khoảng cho mũi tên. ESLint và git diff --check PASS; chưa kiểm tra trực quan browser.
- Giảm kích thước và khoảng đệm mũi tên riêng tại ô trạng thái, chừa khoảng đệm cho nhãn. File thêm: components/ui/select.tsx. TypeScript và ESLint PASS; chưa kiểm tra trực quan browser.
- Tăng thêm 8px chiều rộng dự phòng để tránh cắt chữ trạng thái. ESLint PASS; chưa xác minh trực quan browser.
- Thay cách hiển thị nhãn và mũi tên bằng hai phần tử riêng, giữ select gốc trong suốt để tránh cách trình duyệt cắt chữ; vẫn hỗ trợ bàn phím và nhãn truy cập. TypeScript và ESLint PASS; chưa xác minh trực quan browser.
- Thêm màu chữ xanh, vàng và xám tương ứng cho các option trạng thái. ESLint PASS; chưa xác minh trực quan và khả năng áp màu option của từng trình duyệt.
- Theo phản hồi danh sách thiếu giá/loại: frontend phân biệt API thiếu trường hoặc tải lỗi với dữ liệu rỗng; nếu API danh sách cũ không trả trường, thử đọc giá và tên loại qua endpoint quản trị hiện có. Nếu endpoint công bố cũ cũng không trả tên loại, hiển thị không tải được thay vì suy đoán. TypeScript, ESLint và git diff --check PASS. Chưa xác định API đang chạy vì không có quyền đọc thông tin tiến trình; chưa kiểm thử API/browser/SQL. Có khả năng cần cập nhật và khởi động lại API để trả tên loại, nhưng chưa xác minh.
- Danh sách mẫu xe hiển thị giá in đậm, bỏ hậu tố /ngày; ESLint PASS, chưa kiểm tra browser.
- Căn giữa tiêu đề và các nút cột thao tác danh sách mẫu xe; ESLint PASS, chưa kiểm tra trực quan browser.

### Điều tra mẫu xe không xuất hiện trang chủ
- IN_PROGRESS: theo code trang chủ chỉ lấy featured=true; ô “Hiển thị trên trang chủ” mặc định chưa chọn khi thêm. API công khai còn yêu cầu mẫu/loại/hãng hoạt động, bản dịch mẫu đã duyệt đúng phiên bản, tên loại tiếng Việt và ít nhất một ảnh hiển thị chưa ngừng sử dụng. Nếu website không kết nối API, phần mẫu nổi bật cũng không hiện. Trên ảnh danh sách trước đó Vario 150 ở trạng thái Tạm dừng; chưa xác nhận đó là mẫu người dùng hỏi.
- Chỉ đọc code, chưa kiểm tra runtime, database hoặc browser; chưa thể kết luận nguyên nhân của mẫu cụ thể. Không sửa code ứng dụng hoặc dữ liệu. Cần xác định mẫu, trạng thái, tùy chọn trang chủ và kết nối API để tiếp tục đối chiếu.

### Giao diện trạng thái hãng xe
- Trạng thái hãng trong catalog/brands hiển thị viên thuốc xanh khi hoạt động, xám khi dừng; chỉ thay giao diện, không thêm thay đổi trạng thái. File: admin/sangrental-admin/components/catalog-management.tsx và checkpoint. TypeScript và ESLint PASS; chưa kiểm tra trực quan browser.
- Điều chỉnh bảng hãng theo bảng mẫu xe: nền tiêu đề, khoảng đệm, phân cách hàng và căn giữa thao tác. Bảng loại xe giữ định dạng cũ; trạng thái hãng vẫn chỉ đọc vì chưa có API đổi trạng thái. TypeScript, ESLint và git diff --check PASS; chưa kiểm tra trực quan browser.

### Thống nhất icon chỉnh sửa
- IN_PROGRESS: dùng chung icon cây bút tô đặc cho các nút sửa mẫu, loại, hãng trong Admin Next và hai nút sửa tại màn demo; các icon sửa hãng/loại Blazor dùng cùng hình. Giữ nhãn và thao tác, không đổi các trang trưng bày thư viện icon. Không thêm package.
- File: components/ui/edit-icon.tsx, catalog-management.tsx, model-list.tsx, trang demo products/events, admin/SangRental.Admin/Components/Pages/Catalog.razor và checkpoint. TypeScript, ESLint và git diff --check PASS; chưa kiểm tra trực quan browser hoặc build Blazor (nguồn offline trước đó thiếu package).

### Cho phép đổi trạng thái hãng xe
- BLOCKED: đang chờ quyết định xử lý mẫu xe liên quan khi dừng hãng. Schema hiện chỉ cho Active/Retired; API quản lý hiện chỉ sửa tên/xóa, truy vấn công khai yêu cầu hãng Active và khi Retired mẫu liên quan sẽ bị ẩn. Đã hỏi người dùng chọn cho phép ẩn các mẫu liên quan hay chặn dừng hãng khi còn mẫu.
- Chưa sửa code hoặc kiểm thử cho nhiệm vụ này. Sau khi có quyết định: triển khai API có quyền, kiểm soát đồng thời, audit và giao diện, kiểm thử các trường hợp liên quan trước nghiệm thu.


### Đổi trạng thái hãng xe
- IN_PROGRESS: Đã nối giao diện và API đổi trạng thái; cho phép dừng hãng có mẫu và danh mục công khai lọc hãng đang hoạt động. Kiểm tra quyền, If-Match và audit trong service. TypeScript, ESLint và build API cách ly PASS; chưa kiểm thử browser, API/SQL, quyền hoặc đồng thời.
- Điều tra lỗi: API đang chạy khởi động lúc 08:48, trước khi endpoint được thêm lúc 09:02; DLL đang chạy cũng cũ. Chưa xác minh phản hồi HTTP hoặc cấu hình khởi động vì không đọc được command line tiến trình. Cần khởi động lại đúng cấu hình và thử lại trên môi trường được phép.

### Bỏ sắp xếp hãng xe
- COMPLETED: bỏ ô sắp xếp tại hãng xe; ESLint và git diff --check PASS, chưa kiểm tra browser.

### Căn giữa tiêu đề trạng thái
- COMPLETED: căn giữa tiêu đề cột Trạng thái tại bảng hãng, loại, mẫu xe và các trang chờ tích hợp trong Admin Next. File: catalog-management.tsx, model-list.tsx, unavailable-feature.tsx và checkpoint; không thêm package. ESLint và git diff --check PASS; chưa kiểm tra trực quan browser.

### Căn giữa giá trị trạng thái
- COMPLETED: căn giữa ô trạng thái tại bảng hãng, loại và mẫu xe. File: catalog-management.tsx, model-list.tsx và checkpoint; không thêm package. ESLint và git diff --check PASS; chưa kiểm tra trực quan browser.

### Thông báo đổi trạng thái mẫu xe
- IN_PROGRESS: bổ sung SweetAlert2 thành công khi đổi trạng thái; giữ thông báo lỗi API. Nếu cập nhật thành công nhưng tải danh sách thất bại, cảnh báo riêng và ẩn dữ liệu cũ để tránh thao tác bằng phiên bản cũ. File: admin/sangrental-admin/components/model-list.tsx và checkpoint; không thêm package.
- Kiểm thử: TypeScript, ESLint và git diff --check PASS. Chưa kiểm tra browser/API với tình huống thành công, thất bại hoặc lỗi tải lại; cần xác minh trên môi trường được phép.

### Giao diện trạng thái loại xe
- IN_PROGRESS: ô trạng thái loại xe dùng viên màu xanh, vàng, xám như mẫu xe, giữ lựa chọn, căn giữa và luồng cập nhật; dùng chung với hiển thị hãng. File: admin/sangrental-admin/components/catalog-management.tsx và checkpoint; không thêm package.
- Kiểm thử: TypeScript, ESLint và git diff --check PASS. Chưa kiểm tra trực quan browser, bàn phím hoặc cập nhật qua API.

### Bố cục danh sách loại xe
- IN_PROGRESS: đồng bộ bảng loại xe với bảng hãng và mẫu: nền tiêu đề, khoảng đệm, đường phân cách, trạng thái hover, căn giữa thao tác và cuộn ngang trên màn hình hẹp; giữ các chức năng hiện có. File: admin/sangrental-admin/components/catalog-management.tsx và checkpoint; không thêm package.
- Kiểm thử: TypeScript, ESLint và git diff --check PASS; chưa kiểm tra trực quan desktop/mobile trên browser.

### Bỏ giao diện kiểm duyệt loại xe
- IN_PROGRESS: bỏ liên kết kiểm duyệt khỏi danh sách loại xe; đường dẫn kiểm duyệt loại xe trả 404, không còn hiển thị các trường liên quan. Kiểm duyệt mẫu xe, API và dữ liệu lịch sử giữ nguyên. File: components/catalog-management.tsx, app/(admin)/catalog/categories/[id]/publication/page.tsx và checkpoint; không thêm package.
- Kiểm thử: TypeScript, ESLint và git diff --check PASS; chưa kiểm tra browser hoặc route thực tế.

### Bỏ sắp xếp loại xe
- COMPLETED: bỏ bộ chọn Sắp xếp và trạng thái, tham số tương ứng khỏi giao diện loại xe. File: components/catalog-management.tsx và checkpoint; không thêm package. ESLint và git diff --check PASS; chưa kiểm tra trực quan browser.

### Mặc định hoạt động khi thêm loại xe
- IN_PROGRESS: bỏ checkbox hiển thị khi tạo loại, giao diện gửi isActive=true; admin vẫn đổi trạng thái tại danh sách. File: admin/sangrental-admin/components/catalog-management.tsx và checkpoint; không thêm package hoặc thay API.
- Kiểm thử: TypeScript, ESLint và git diff --check PASS; chưa thử tạo loại qua browser/API hoặc xác minh dữ liệu SQL.

### Thống nhất phân trang Admin
- IN_PROGRESS: dùng Pagination chung với trang hiện tại, trước/sau và chọn 15/25/50/100; mặc định 15 và trở về trang 1 khi đổi số lượng. Áp dụng danh mục, kho xe, ảnh, checklist, lịch sử xe, trang chờ và AdvancedTable; trang lịch sử xe tải đủ các trang API trước khi phân trang giao diện. API danh mục/kho xe/ảnh nhận pageSize; kho xe/ảnh hỗ trợ includeNext để xác định trang sau, mặc định API cũ vẫn 50. Bổ sung quy tắc tại admin/sangrental-admin/AGENTS.md và PAGINATION.vi.md. Không thêm package hoặc migration.
- Kiểm thử: build API cách ly, TypeScript, ESLint các file bị ảnh hưởng, git diff --check theo phạm vi PASS. git diff --check toàn repo báo dòng trắng cuối file DEVELOPMENT.vi.md đã có sẵn. Chưa kiểm thử SQL/API, browser, phím, mobile, dữ liệu nhiều trang, thay đổi dữ liệu đồng thời hay các route demo khác. API đang chạy cần cập nhật/khởi động lại trước khi dùng kích thước trang mới.
- Tiếp theo: kiểm thử biên 0, 15, 16, 25, 50, 100 và trang cuối, đổi bộ lọc/số lượng, dữ liệu lịch sử nhiều trang; rà soát demo hoặc màn hình mới khi bật. Cần xử lý chuyển về trang hợp lệ sau khi dữ liệu bị xóa ở trang cuối.

### Thêm xe vào kho theo biểu mẫu mới
- IN_PROGRESS: người dùng yêu cầu biểu mẫu theo ảnh, chỉ ô tô có ngày đăng kiểm; xác nhận mã tài sản tự tạo duy nhất và ảnh cà vẹt riêng tư, chỉ quản trị được xem. Yêu cầu gồm biển số, màu, năm, VIN/số máy, tình trạng, hồ sơ, ảnh xe và ghi chú.
- Đã bổ sung vehicleFamilyCode vào API danh sách mẫu để xác định xe máy/ô tô; build API cách ly PASS. File: backend/SangRental.Api/CatalogManagementEndpoints.cs và checkpoint; không thêm package/migration. Chưa sửa màn tạo xe, schema hoặc dữ liệu; chưa kiểm thử API/SQL/browser.
- Chưa hoàn thành: thiết kế và triển khai lưu trường mới/ảnh xe/giấy tờ riêng tư mã hóa, audit và quyền; tạo mã duy nhất; lưu biển/profile và trạng thái có transaction, chống gửi trùng/đồng thời; migration không phá hủy cần review, không tự áp database; thêm form responsive và kiểm thử các luồng/khôi phục lỗi. Retention giấy tờ vẫn OPEN, không tự đặt hoặc tự xóa; trước vận hành cần chốt chính sách. Kiểm tra trạng thái xe và hồ sơ theo guard hiện hành, không giả xác nhận kiểm định.

- Tiếp tục ngày 17/12: đã bổ sung trang `/fleet/new` với mẫu, biển số, màu, năm, VIN, số máy, hạn bảo hiểm, hạn đăng kiểm chỉ cho ô tô, ghi chú, ảnh xe và cà vẹt; mã tài sản tự tạo. Có lựa chọn nháp hoặc sẵn sàng kèm xác nhận kiểm tra; hồ sơ và biển lưu cùng giao dịch, khóa tranh chấp VIN/biển và chống gửi trùng theo mã yêu cầu. Xem ảnh qua endpoint Admin có audit; ảnh và giấy tờ dùng lưu trữ private mã hóa, giữ nguyên nội dung. Thêm cột, bảng ảnh và migration PhysicalVehicleIntake; không thêm package.
- Người dùng cho phép và đã áp migration chỉ trên `SangRentalAdminNextTest_20261206`; kiểm tra lại không còn migration chờ. Đã tạo dữ liệu giả cho test trong DB test. Build runner/API Release PASS, TypeScript/ESLint PASS, kiểm thử validation/authorization không SQL PASS; 47 kiểm thử media PASS; kiểm thử SQL 27 checks PASS (bao gồm CSRF, phân quyền xem giấy tờ, audit, gửi trùng, tranh biển, nháp và điều kiện đăng kiểm). TestServer cảnh báo không hỗ trợ feature giới hạn kích thước request; chưa xác minh giới hạn với Kestrel/proxy.
- IN_PROGRESS: chưa kiểm thử browser, luồng sửa ảnh hoặc phục hồi khi mất kết nối/commit chưa rõ kết quả; nếu lỗi DB bất ngờ sau khi lưu tệp có thể còn tệp private không được tham chiếu. Chưa kiểm tra khôi phục khóa mã hóa hoặc chính sách retention; không deploy, không áp migration cho DB khác. Model mới yêu cầu cột mới, không khởi động bản API mới với database chưa áp migration. Cần thử browser desktop/mobile, kiểm thử giới hạn tải thực, đối soát/xử lý tệp mồ côi và review migration trước sử dụng.

### Sửa chữ nút thêm xe
- IN_PROGRESS: sửa chuỗi bị thay ký tự tiếng Việt bằng dấu hỏi tại nút Thêm xe vào kho trong components/fleet-list.tsx; nguyên nhân là lỗi mã hóa khi ghi code, không phải font. ESLint và git diff --check PASS; chưa kiểm tra lại browser. Không thêm package.


### Ảnh chính và ảnh bổ sung khi thêm xe
- IN_PROGRESS: dùng bộ chọn ảnh mẫu xe, cho phép một ảnh đại diện và nhiều ảnh bổ sung; tổng tối đa 10 ảnh. TypeScript và ESLint PASS; chưa thử browser hoặc API.

### Loại bỏ lý do VIN trùng
- IN_PROGRESS: người dùng xác nhận không cho phép VIN trùng. Đã bỏ trường khỏi form thêm và sửa xe Next/Blazor, request và service; các luồng tạo nháp, tạo sẵn sàng, nhập kho và sửa hồ sơ từ chối VIN trùng dưới khóa ghi hiện có. Giữ lịch sử audit; không migration hoặc thay dữ liệu.
- File: FleetForm.razor, vehicle-intake.tsx, vehicle-detail.tsx, CatalogFleetContracts.cs, AdminEndpoints.cs, CatalogFleetCommandService.cs, CatalogFleetSetupService.cs, CatalogFleetProfileService.cs, VehicleIntakeService.cs và kiểm thử liên quan. Không thêm package.
- Build API và runner integration (bao gồm Blazor) PASS; TypeScript và ESLint PASS; kiểm thử quyền và validation nhập xe không SQL PASS. Chưa chạy kiểm thử SQL, cạnh tranh VIN, quyền riêng cho thay đổi VIN hoặc browser; chưa xác minh dữ liệu VIN trùng tồn tại. Tiếp theo kiểm thử trên DB test được phép và cập nhật tài liệu hợp đồng hiện hành.

### Giao diện chọn ngày hồ sơ xe
- IN_PROGRESS: điều chỉnh chiều cao, khoảng đệm, màu nền và biểu tượng lịch của hạn bảo hiểm và hạn đăng kiểm trên form thêm xe; giữ bộ chọn ngày gốc và dữ liệu hiện có. File: admin/sangrental-admin/components/vehicle-intake.tsx và checkpoint; không thêm package. ESLint PASS; chưa kiểm tra trực quan trên browser, mobile và dark mode.

### Sửa chữ phần ảnh xe
- IN_PROGRESS: sửa lỗi dấu tiếng Việt bị thay bằng dấu hỏi trong hướng dẫn số lượng ảnh và thông báo chọn ảnh đại diện tại vehicle-intake.tsx. ESLint PASS; chưa kiểm tra lại trên browser. Không thêm package.

### Điều tra website không hiển thị mẫu xe
- IN_PROGRESS: ảnh trang chủ báo danh mục đang chờ kết nối API; frontend trả trạng thái này khi thiếu API_BASE_URL, lỗi kết nối/timeout hoặc API trả lỗi server. Frontend không có .env.local; biến API_BASE_URL không có trong môi trường lệnh kiểm tra, nhưng chưa xác minh được môi trường của tiến trình website. Ví dụ cấu hình dùng cổng 5100, launchSettings dùng HTTP 5264/HTTPS 7261; không tự suy đoán cổng runtime. Các thử HTTP localhost 5100 và 5264 từ môi trường công cụ timeout.
- Chưa sửa code, cấu hình hay dữ liệu; chưa xác minh API/browser/database thực tế. Tiếp theo xác định API đang chạy, cấu hình API_BASE_URL và CATALOG_MEDIA_BASE_URL đúng origin, khởi động lại frontend và kiểm tra endpoint catalog; sau đó mới đối chiếu điều kiện công bố mẫu nếu cần.

### Giao diện danh sách kho xe
- IN_PROGRESS: chỉnh bố cục trang fleet theo ảnh với thẻ thống kê, tìm kiếm, lọc và bảng; thống kê và lọc chỉ áp dụng trang hiện tại vì API phân trang chưa cung cấp tổng và lọc toàn kho. Không thêm dữ liệu giả; biển số, ảnh xe, màu, ODO và vị trí chưa có trong API danh sách. Dùng icon có sẵn của dự án, chưa đáp ứng quy chuẩn Font Awesome.
- File: admin/sangrental-admin/components/fleet-list.tsx; không thêm package. Typecheck và ESLint mục tiêu PASS; chưa kiểm tra browser, responsive hoặc API thực tế. Tiếp theo mở rộng API danh sách và kiểm thử để có dữ liệu và thống kê toàn kho, đối chiếu ảnh trên browser.

### Căn chỉnh bảng kho xe
- Đã bổ sung khoảng đệm thống nhất cho tiêu đề và ô dữ liệu, đường phân cách và căn giữa trạng thái rỗng trong bảng; bảng cuộn ngang trên màn hình hẹp. Typecheck và ESLint mục tiêu PASS; chưa kiểm tra trực quan trên browser. Không thêm package.
- Đính chính: lần sửa trước chưa áp dụng phần tiêu đề và trạng thái rỗng. Đã sửa trực tiếp, xác minh trong file và chạy TypeScript, ESLint, diff check PASS; chưa kiểm tra browser.

### Tên mẫu xe khi nhập kho
- COMPLETED: danh sách chọn mẫu tại /fleet/new chỉ hiển thị tên, vẫn gửi ID mẫu như trước. Typecheck và ESLint mục tiêu PASS; chưa kiểm tra browser. Không thêm package.

### Chọn nhiều ảnh mẫu xe để xóa
- IN_PROGRESS: trang chỉnh sửa mẫu cho chọn một hoặc nhiều ảnh đã lưu và xác nhận một lần; tiếp tục dùng endpoint ngừng sử dụng từng ảnh với If-Match, quyền và audit hiện có. Nếu lỗi giữa chừng thì dừng, tải lại danh sách và báo số ảnh đã xác nhận cùng lưu ý kết quả chưa rõ. Có cảnh báo khi chọn ảnh đại diện.
- File: admin/sangrental-admin/components/model-images.tsx và checkpoint; không thêm package. Typecheck, ESLint mục tiêu và git diff --check PASS. Chưa kiểm thử browser/API, hủy xác nhận, lỗi từng phần, xung đột phiên bản và thao tác đồng thời. Tiếp theo kiểm tra các trường hợp này trên môi trường test được phép.

### Bộ lọc loại xe và trạng thái mẫu xe
- IN_PROGRESS: thêm bộ lọc nhiều lựa chọn ở tiêu đề Loại xe và Trạng thái, hỗ trợ áp dụng và bỏ lọc, kết hợp hai điều kiện trên toàn bộ danh sách đã tải. Giữ số thứ tự gốc và tạm khóa kéo thả khi lọc để tránh thay đổi thứ tự các dòng bị ẩn.
- File: admin/sangrental-admin/components/model-list.tsx và checkpoint; không thêm package. Typecheck, ESLint mục tiêu, git diff --check PASS. Chưa kiểm tra tương tác trình duyệt, mobile, phím hoặc dữ liệu API thực tế.

### Sắp xếp theo thứ tự mẫu xe
- IN_PROGRESS: thêm lựa chọn thấp đến cao hoặc cao đến thấp ở tiêu đề thứ tự; chỉ đổi thứ tự hiển thị, giữ số thứ tự đã lưu. Khóa kéo thả khi lọc hoặc xem giảm dần. File: admin/sangrental-admin/components/model-list.tsx; không thêm package. Typecheck, ESLint mục tiêu và diff check PASS; chưa kiểm tra browser.
- Đã thay ô chọn chiều sắp xếp bằng nút hai mũi tên cạnh tiêu đề, tô màu chiều đang chọn và giữ nhãn hỗ trợ truy cập. Typecheck, ESLint mục tiêu và diff check PASS; chưa kiểm tra browser. Không thêm package.

### Điều chỉnh giao diện trang chủ theo thiết kế
- IN_PROGRESS: dựng lại hero desktop/mobile theo bố cục biển, thanh điều hướng, thẻ khám phá, danh mục, xe nổi bật và footer; tiếp tục lấy danh mục/mẫu từ API. Header/footer là layout chung nên ảnh hưởng các trang frontend. Ảnh nền sử dụng URL bên ngoài từ file thiết kế, chưa xác minh tính sẵn sàng lâu dài.
- Chưa đủ tương đương hai thiết kế: chưa triển khai form đặt/tư vấn, ưu đãi, đánh giá và các cam kết ví dụ chưa được xác minh; chưa đối chiếu browser, mobile hoặc API thực; chưa triển khai i18n cho nội dung mới. Cần hoàn thiện các phần được phê duyệt và xác minh runtime.
- File: frontend/src/app/page.tsx, globals.css, components/layout/site-header.tsx, site-footer.tsx, checkpoint; không thêm package. Typecheck, lint, production build webpack và diff check PASS.

### Thống nhất giao diện website người dùng
- BLOCKED: đã rà soát các trang /, /xe, /xe/[code], /bao-gia/[code] và các component catalog, header, footer. /xe và các trang chi tiết/báo giá vẫn dùng bố cục cũ, khác trang chủ.
- Windows từ chối ghi frontend/src/app/xe/page.tsx và các file catalog; tài khoản hiện tại là shin, file thuộc CodexSandboxOffline, ACL chỉ cho Users quyền đọc. Chưa sửa frontend; không thay ACL hoặc xóa file. Cần cấp quyền ghi cho tài khoản hiện tại trên frontend/src, sau đó chỉnh thống nhất desktop/mobile và kiểm thử.
- Tiếp tục sau khi cấp quyền: IN_PROGRESS. Đã chỉnh /xe (bao gồm xe máy/ô tô), /xe/[code], /bao-gia/[code], bộ lọc danh mục và trạng thái lỗi theo tông, bố cục Coastal chung; bỏ đánh dấu Trang chủ cố định ở header. Giữ nguyên API, lọc và báo giá. Typecheck, lint, diff check PASS; production build cách ly PASS. Build mặc định FAIL EPERM ở .next cũ. Chưa kiểm tra trực quan browser/mobile hoặc API thật; trang chủ vẫn còn các phần thiết kế chưa triển khai theo checkpoint trước. Không thêm package. Bản build tạm frontend/.tmp-ui-verify còn lưu do lệnh dọn bị chính sách từ chối.

### Thu gọn ô hạn bảo hiểm
- IN_PROGRESS: giảm chiều cao và chiều rộng tối đa của ô ngày, căn biểu tượng lịch về bên phải; giữ input date gốc. File: admin/sangrental-admin/components/vehicle-intake.tsx; không thêm package. Typecheck và ESLint mục tiêu PASS; chưa xác minh trực quan trên trình duyệt, mobile và dark mode.

### Điều chỉnh nút trên thẻ xe
- COMPLETED: thay hai nút cũ bằng Liên hệ và Đặt ngay theo mẫu; hai nút vẫn khóa vì chức năng chưa hoàn thiện. Tên mẫu dẫn đến trang chi tiết. File: frontend/src/components/catalog/catalog-card.tsx; không thêm package.
- Kiểm thử: ESLint mục tiêu và git diff --check PASS; chưa kiểm tra trực quan trên trình duyệt. Bước tiếp theo: kiểm tra giao diện mobile và desktop khi có môi trường chạy.

### Thống nhất khung ảnh thẻ xe
- COMPLETED: giữ tỷ lệ khung ảnh 4:3 theo chiều rộng thẻ, cố định ảnh bên trong khung và cắt phần tràn để kích thước ảnh nguồn không làm lệch layout. File: frontend/src/components/catalog/catalog-card.tsx; không thêm package.
- Kiểm thử: ESLint mục tiêu và git diff --check PASS. Chưa kiểm tra trực quan browser; bước tiếp theo là đối chiếu ảnh ngang và ảnh dọc trên desktop/mobile.

### Lịch chọn hạn bảo hiểm
- IN_PROGRESS: thay lịch trình duyệt bằng lịch tiếng Việt có chọn tháng, năm, ngày, hôm nay và xóa; giữ giá trị gửi dạng YYYY-MM-DD. File: admin/sangrental-admin/components/vehicle-intake.tsx, components/ui/insurance-date-picker.tsx; không thêm package.
- Kiểm thử: typecheck và lint admin PASS. Chưa kiểm tra browser, bàn phím, mobile, dark mode và dữ liệu gửi thực tế. Tiếp theo kiểm tra các tương tác và giao diện trong browser.

- Đã thay biểu tượng ô hạn bảo hiểm bằng biểu tượng lịch dạng nét; ESLint mục tiêu PASS, chưa kiểm tra trực quan browser. Không thêm package.

### Migration nhập xe trên database API đang chạy
- IN_PROGRESS: người dùng cho phép áp migration. Xác minh tiến trình API 7261 dùng sangtest tại 127.0.0.1:1436, không phải SangRentalDb như EF mặc định. Chỉ PhysicalVehicleIntake pending trên sangtest; đã áp Up thành công, EF xác nhận không còn migration pending.
- Kiểm tra SQL chỉ đọc: cột InsuranceExpiresOn và bảng PhysicalVehicleMedia tồn tại; không có xe theo mã yêu cầu 158ab952-1abe-411d-ac00-c93cb89c7328. Không thay SangRentalDb. Chưa kiểm tra API qua phiên đăng nhập hoặc thử nhập lại trên browser; cần người dùng thử lại và kiểm tra kết quả.

### Danh sách voucher theo mẫu
- IN_PROGRESS: thay danh sách nút bằng bảng mã/nhóm, giảm giá, điều kiện, lượt dùng, thời hạn, trạng thái và sửa; giữ tạo/sửa hiện có, phân trang client 15/25/50/100 theo quy chuẩn. Lượt dùng và thời hạn chưa có dữ liệu API nên hiển thị dấu gạch; chưa có xóa hoặc công tắc trạng thái trực tiếp. File: admin/sangrental-admin/components/voucher-manager.tsx; không thêm package.
- Typecheck, lint và git diff --check PASS; chưa kiểm tra trực quan, tương tác browser hoặc API thật. Tiếp theo kiểm tra desktop/mobile, phân trang và tạo/sửa với môi trường được phép; làm rõ yêu cầu dữ liệu/thao tác chưa hỗ trợ trước khi mở rộng backend.

### Lượt dùng và xóa voucher
- BLOCKED: chưa có dữ liệu ghi nhận lượt sử dụng voucher theo booking và chưa có quy tắc xóa; đã hỏi người dùng về giới hạn/cách tính lượt dùng và xử lý voucher đã sử dụng. Chưa sửa code, schema hoặc dữ liệu cho nhiệm vụ này.
- Tiếp theo: sau khi nhận quyết định, thiết kế lưu lịch sử và xử lý đồng thời phù hợp với trạng thái thực tế của booking; triển khai xóa an toàn và kiểm thử quyền, audit, concurrency/idempotency theo phạm vi. Không giả dữ liệu lượt dùng.

### Xóa mềm voucher và lượt dùng — tiếp tục
- IN_PROGRESS: người dùng chọn đếm lượt đã dùng không giới hạn, xóa ẩn/ngừng dùng và giữ lịch sử. Đã thêm IsDeleted và migration VoucherSoftDelete, API DELETE có AdminAccess, CSRF, If-Match, khóa SQL và audit; danh sách và báo giá loại voucher đã xóa; không cho sửa hoặc tái sử dụng mã đã xóa. Giao diện có xác nhận, kiểm tra xung đột và nút xóa. Không áp migration hoặc thay database.
- Lượt dùng chưa thể đếm: chưa có booking hoặc lịch sử sử dụng; UI hiển thị chưa có dữ liệu, không báo số giả. Cần tích hợp khi có luồng xác nhận booking và quy tắc ghi nhận an toàn, idempotency/concurrency.
- Kiểm thử: TypeScript, lint, diff check PASS; voucher-selection-only PASS 19; pricing-guards-only PASS 65 gồm từ chối quyền và SQL translation; build trong các runner PASS. Chưa kiểm thử SQL, API thực, CSRF, concurrency, retry, audit, browser hoặc migration thực tế. Cần kiểm thử trong database test được phép sau khi review/được phép áp migration mới; sau đó khởi động API cập nhật và xác minh giao diện.
- File: PricingEntities.cs, VoucherScope.cs, VoucherSelection.cs, PricingCommandService.cs, CatalogManagementEndpoints.cs, migration VoucherSoftDelete và snapshot, voucher-manager.tsx, PricingTests.cs; không thêm package.

- Theo yêu cầu, cột lượt dùng tạm hiển thị 0 lượt ghi nhận kèm nhãn chưa tích hợp theo dõi; số này không phản ánh lượt dùng ngoài hệ thống. ESLint mục tiêu và diff check PASS; chưa kiểm tra browser. Tích hợp đếm thực tế vẫn IN_PROGRESS.

- Người dùng cho phép áp VoucherSoftDelete vào DB đang chạy. Đã xác minh API 7261 dùng sangtest trên 127.0.0.1:1436; chỉ VoucherSoftDelete pending. Đã áp migration bằng EF thành công, danh sách migration không còn pending; SQL chỉ đọc xác nhận cột IsDeleted tồn tại, hiện có 0 voucher. Không thay database khác. Chưa khởi động lại API đang chạy hoặc kiểm thử API/browser xóa; cần dùng bản API mới và xác minh trước khi coi chức năng hoàn tất.

- Theo yêu cầu, cột lượt dùng chỉ hiển thị 0, bỏ chú thích trong giao diện. Giá trị hiện cố định vì chưa tích hợp ghi nhận lượt dùng từ booking; không coi là số đếm thực. ESLint mục tiêu và diff check PASS; chưa kiểm tra browser.

### Tích hợp đếm lượt dùng voucher
- BLOCKED: người dùng yêu cầu đếm số lượt dùng thực tế, không chỉ hiển thị 0. Đã rà soát backend: voucher hiện chỉ được tính trong API báo giá GET; chưa có entity/API/luồng booking hoặc xác nhận booking để ghi nhận sử dụng. Tài liệu REQUIREMENTS.md xác nhận booking/payment chưa triển khai. Không tăng lượt khi xem báo giá vì không phải giao dịch đặt xe thực; số 0 hiện là giá trị cố định và không phải số đếm thực.
- Tiếp theo: triển khai luồng booking theo đặc tả đã phê duyệt, ghi lịch sử voucher cùng transaction khi booking được xác nhận, ràng buộc duy nhất theo booking/voucher để chống ghi trùng, sau đó trả số đếm cho admin và kiểm thử đồng thời/idempotency. Không thay database hoặc code trong lần rà soát này.

### Hạ tầng đếm lượt dùng voucher
- IN_PROGRESS: tạo entity VoucherUsage (VoucherId, BookingId, ConfirmedAtUtc), ràng buộc duy nhất VoucherId/BookingId, bảo vệ lịch sử append-only qua DbContext, migration VoucherUsageTracking, API danh sách đếm bản ghi thực và UI đọc usageCount (thiếu trường hiển thị —). Không thêm package; chưa áp migration hoặc thay database.
- Chưa có luồng booking/xác nhận, chưa có FK Booking hoặc bất kỳ luồng ghi VoucherUsage; vì vậy hệ thống chưa tự ghi lượt và tính năng chưa hoàn thành. Không ghi lượt từ báo giá. Cần triển khai booking được phê duyệt, gắn ghi nhận cùng transaction xác nhận, FK và kiểm thử idempotency/concurrency trước nghiệm thu.
- Kiểm thử: build runner 0 lỗi/cảnh báo; pricing-guards-only PASS 69 gồm index duy nhất và lịch sử append-only; typecheck, ESLint mục tiêu, diff check PASS. Chưa kiểm thử SQL/API/browser hoặc áp migration; migration cần được duyệt riêng trước cập nhật database. File: PricingEntities.cs, PricingModelConfiguration.cs, SangRentalDbContext.cs, CatalogManagementEndpoints.cs, VoucherUsageTracking migration và snapshot, voucher-manager.tsx, PricingTests.cs.

### Tối ưu trang chi tiết xe vật lý
- IN_PROGRESS: đưa biển số hiện hành lên đầu, nhóm trạng thái và thông tin xe/giấy tờ, ảnh, lịch sử biển số, bảo trì và thao tác thành các thẻ; chuyển trạng thái thông dụng sang tiếng Việt, ngày giấy tờ sang dd/mm/yyyy, giữ biểu mẫu/API hiện có. Ảnh xe có khung đồng nhất và lưới co giãn. File: admin/sangrental-admin/components/vehicle-detail.tsx, vehicle-media.tsx; không thêm package.
- Kiểm thử: typecheck, lint và git diff --check PASS. Chưa kiểm tra trực quan desktop/mobile hoặc thao tác API trên browser. Bước tiếp theo: kiểm tra bố cục, ảnh/giấy tờ, các biểu mẫu và lịch sử thực tế trên browser với tài khoản phù hợp.

### Ảnh đại diện xe vật lý trong danh sách kho
- IN_PROGRESS: API danh sách bổ sung ID ảnh chính VehiclePhoto của từng xe vật lý; frontend dùng endpoint ảnh private sẵn có, giữ quyền Admin và audit, hiển thị icon dự phòng nếu không có ảnh hoặc tải lỗi. Không dùng ảnh mẫu hoặc giấy đăng ký. File: CatalogFleetContracts.cs, AdminEndpoints.cs, fleet-list.tsx, VehicleIntakeValidationTests.cs; không thêm package/migration.
- Backend API và runner build PASS 0 lỗi/cảnh báo; typecheck, lint, diff check PASS. Đã thêm kiểm thử SQL/API đối chiếu ảnh chính nhưng chưa chạy; chưa kiểm tra browser, quyền ảnh, audit thực tế hoặc trường hợp ảnh lỗi. API đang chạy cần được cập nhật/khởi động lại để trả trường mới; tiếp theo chạy test trong môi trường được phép và kiểm tra giao diện.

- Sửa tiếp ảnh danh sách: API 7261 đang là tiến trình cũ nên có thể chưa trả primaryPhotoId; nếu thiếu trường này, giao diện gọi endpoint metadata ảnh private hiện có để tìm VehiclePhoto chính rồi tải ảnh, vẫn giữ quyền và audit. Chỉ gọi fallback khi trường vắng mặt; có icon dự phòng khi ảnh chưa có hoặc không tải được. File: fleet-list.tsx; không thêm package.
- Typecheck, ESLint mục tiêu và diff check PASS. Chưa kiểm tra browser/phiên đăng nhập thực; API mới vẫn là phương án tối ưu hơn vì không cần gọi metadata theo từng xe. Cần reload trang và xác minh ảnh cùng lỗi quyền/network nếu còn.

### Biển số trong danh sách kho xe
- IN_PROGRESS: thay cột mã tài sản bằng biển số hiện hành; API danh sách mới trả currentPlate, còn frontend có fallback dùng API lịch sử đăng ký khi API đang chạy chưa có trường. Phân biệt xe chưa có biển và lỗi tải. Giữ bộ tìm kiếm mã tài sản/mẫu như cũ. File: fleet-list.tsx, AdminEndpoints.cs, CatalogFleetContracts.cs, VehicleIntakeValidationTests.cs; không thêm package/migration.
- Typecheck, lint, diff check PASS; build runner/API PASS 3 cảnh báo MSB3026 do tranh chấp PDB SkiaSharp, 0 lỗi. Đã bổ sung kiểm thử SQL/API đối chiếu biển hiện hành nhưng chưa chạy; chưa kiểm tra browser hoặc API thật. Cần kiểm thử dữ liệu có/không có biển, phân trang lịch sử và lỗi mạng.

### Kiểm tra trùng biển số và VIN khi rời ô
- IN_PROGRESS: thêm endpoint POST Admin/CSRF kiểm tra biển số hoặc VIN với cùng quy tắc chuẩn hóa khi tạo xe; phản hồi chỉ có duplicate, không đưa số định danh vào URL. Form kiểm tra khi blur, hiện lỗi dưới trường, bỏ phản hồi cũ khi đã sửa; lỗi trùng khi lưu cũng hiện dưới trường. Backend vẫn kiểm tra trong transaction và khóa để chống trùng đồng thời. Thêm liên kết aria-describedby cho lỗi Input. File: VehicleIntakeEndpoints.cs, VehicleIntakeService.cs, vehicle-intake.tsx, ui/input.tsx, VehicleIntakeValidationTests.cs; không thêm package/migration.
- Kiểm thử: typecheck, lint, diff check PASS; vehicle-intake-validation-only PASS (không SQL, gồm từ chối anonymous và chuẩn hóa); test SQL/API đã bổ sung cho duplicate, chữ hoa/thường, CSRF và quyền staff nhưng chưa chạy. Chưa kiểm thử browser, concurrent lookup/lưu, hoặc API đang chạy; cần chạy test SQL trong môi trường cho phép và cập nhật/khởi động API mới trước khi dùng. API cũ sẽ báo không thể kiểm tra và vẫn kiểm tra khi lưu.

### Tách khu vực ảnh và giấy đăng ký xe
- IN_PROGRESS: trang chi tiết hiển thị ba thẻ riêng cho ảnh đại diện, ảnh bổ sung và giấy đăng ký; ảnh chính không lặp trong danh sách bổ sung, giấy đăng ký tiếp tục mở qua liên kết private được kiểm soát/audit. Có trạng thái chưa có dữ liệu. File: vehicle-media.tsx, vehicle-detail.tsx; không thêm package.
- Typecheck, lint và diff check PASS; chưa kiểm tra trực quan browser/mobile hoặc dữ liệu ảnh thực tế. Tiếp theo kiểm tra ba thẻ có/không có ảnh, quyền và liên kết giấy tờ trên browser.

### Quản lý ảnh và giấy đăng ký xe vật lý
- IN_PROGRESS: thêm đổi ảnh đại diện, thêm/xóa mềm ảnh bổ sung, thay giấy đăng ký; giữ bản cũ và audit, quyền Admin, CSRF, If-Match/khóa đồng thời, giới hạn ảnh và cơ chế chặn gửi mới khi chưa rõ kết quả. Ảnh và giấy tờ tiếp tục lưu private. Thêm migration VehicleMediaHistory, không xóa dữ liệu. Các file chính: VehicleMediaCommandService.cs, VehicleIntakeEndpoints.cs, CatalogFleetEntities.cs, CatalogFleetModelConfiguration.cs, AdminEndpoints.cs, vehicle-media.tsx, vehicle-detail.tsx, VehicleIntakeValidationTests.cs, migration và snapshot; không thêm package.
- Người dùng duyệt và đã áp VoucherSoftDelete, VoucherUsageTracking, VehicleMediaHistory trên SangRentalAdminNextTest_20261206, không còn migration pending. SQL/API test PASS 51 (quyền, CSRF, thay/giữ lịch sử, audit, gửi lặp, version stale, đồng thời); test validation không SQL PASS; typecheck, lint, diff check PASS. TestServer không hỗ trợ feature kiểm tra giới hạn kích thước request, chưa kiểm tra Kestrel/proxy; chưa kiểm tra browser/mobile hoặc phục hồi lỗi mạng thực tế.
- API hiện dùng sangtest; DB này còn pending VoucherUsageTracking và VehicleMediaHistory. Đã hỏi người dùng cho phép áp hai migration đó và khởi động lại API; chưa áp dụng vào sangtest, chưa khởi động lại. Bước tiếp: chờ phê duyệt; xác minh lại đích và migration trước áp, sau đó khởi động API và kiểm tra phù hợp; không coi hoàn tất trước khi xác minh.

- Người dùng đã cho phép áp VoucherUsageTracking và VehicleMediaHistory trên sangtest và khởi động lại API. Đã xác minh tiến trình dùng sangtest tại 127.0.0.1:1436, áp đúng hai migration (không còn pending), xác nhận bảng/cột SQL và khởi động lại API Development theo scripts/run-api-sangtest.ps1. Qua proxy: CSRF 200, media khi chưa đăng nhập 401, dashboard 307.
- Hoàn tất phần code và kiểm thử API: SQL 51 checks PASS, validation không SQL PASS, typecheck/lint PASS. Trạng thái IN_PROGRESS: chưa kiểm tra thao tác trong browser/thiết bị nhỏ, xác nhận/khôi phục khi mất mạng thực, giới hạn request qua Kestrel/proxy và tệp private mồ côi nếu kết quả commit bất định. Không dùng dữ liệu khách hàng thật để kiểm thử; cần đối chiếu trên browser với dữ liệu giả trước nghiệm thu.

- Giao diện ảnh bổ sung: thay chữ Xóa ảnh bằng nút thùng rác trên ảnh; hiện khi hover/focus hoặc thiết bị không hỗ trợ hover, giữ xác nhận và xử lý xóa hiện có. File: vehicle-media.tsx; không thêm package. Typecheck và lint PASS; chưa kiểm tra trực quan trên browser hoặc cảm ứng.

- Ảnh bổ sung: thay form chọn/tải bằng ô dấu cộng cùng tỷ lệ/kích thước với ảnh; chọn một tệp sẽ tự gửi qua luồng upload hiện có, hỗ trợ bàn phím và giữ trạng thái chặn khi kết quả chưa rõ. Reset input sau lỗi từ chối để có thể chọn lại. File: vehicle-media.tsx; không thêm package. Typecheck và lint PASS; chưa kiểm tra browser hoặc thao tác chọn tệp thực tế.

- Giấy đăng ký xe: thay form chọn/tải bằng ô dấu cộng giống ảnh bổ sung; chọn tệp sẽ hỏi xác nhận trước khi thay, giữ liên kết xem giấy hiện tại và lịch sử. Hủy xác nhận sẽ reset ô chọn để có thể chọn lại cùng tệp. File: vehicle-media.tsx; không thêm package. Typecheck và lint PASS; chưa kiểm tra browser hoặc chọn tệp thực tế.

- Xem giấy đăng ký: thay mở tab mới bằng dialog ngay trên trang, có nút đóng, Escape theo dialog trình duyệt và báo lỗi tải ảnh; ảnh vẫn qua endpoint private kiểm tra quyền và audit. File: vehicle-media.tsx; không thêm package. Typecheck và lint PASS; chưa kiểm tra popup, Escape, focus và ảnh thực tế trên browser.

- Popup giấy đăng ký: nhấn vùng nền ngoài dialog sẽ đóng, vẫn giữ nút đóng và Escape; nhấn bên trong không đóng. File: vehicle-media.tsx; không thêm package. Typecheck và lint PASS; chưa kiểm tra tương tác thực tế trên browser.

- Xem ảnh xe: ảnh đại diện và từng ảnh bổ sung mở dialog xem đầy đủ, tái sử dụng popup giấy đăng ký; nút xóa riêng không mở ảnh, hỗ trợ đóng bằng nút, Escape hoặc nhấn ngoài. Tải ảnh vẫn qua endpoint private. File: vehicle-media.tsx; không thêm package. Typecheck và lint PASS; chưa kiểm thử tương tác, focus hoặc mobile trên browser.

### Điều tra lỗi media.invalid khi thêm xe
- IN_PROGRESS: phản hồi media.invalid là mã chung, chưa đủ xác định ảnh không hợp lệ hay lỗi lưu trữ. Mã nguồn hiện tại kiểm tra ảnh và trả mã chi tiết kèm trường/vị trí; exception ngoài bước xử lý ảnh vẫn bị chuyển thành media.invalid. Chưa xác minh phiên bản API đang chạy hoặc tệp người dùng đã chọn.
- Kiểm thử validation không SQL chưa chạy được: sandbox từ chối ghi obj; chạy ngoài sandbox bị tiến trình SangRental.Api PID 8904 khóa DLL. Chưa sửa code hoặc thay đổi database; cần thông tin định dạng/kích thước ảnh và phản hồi chi tiết, xác minh phiên bản API rồi tái hiện an toàn.
- Đã kiểm tra chữ ký và dung lượng hai tệp người dùng cung cấp: dkxe.jpg là JPEG, 45.050 byte; vario-bien-so.webp có nội dung JPEG nhưng mang đuôi .webp, 171.528 byte. ImageProcessingService yêu cầu đuôi khớp định dạng nên từ chối ảnh thứ hai với media.extension_mismatch; API cũ hoặc handler chung có thể chỉ hiện media.invalid. Chưa xác minh lại thao tác trên browser; đề nghị đổi đuôi bản sao ảnh thứ hai thành .jpg và thử lại. Không lưu nội dung ảnh hay dữ liệu giấy tờ trong checkpoint.

### Nhận diện định dạng ảnh xe theo nội dung
- IN_PROGRESS: tạo xe và quản lý ảnh xe dùng định dạng thực tế thay vì đuôi tên tệp; ảnh và giấy đăng ký vẫn được giữ nguyên byte và lưu private mã hóa. Đã hỗ trợ các codec hiện có JPEG, PNG, WebP, GIF, BMP; chưa hỗ trợ mọi định dạng như HEIC/AVIF. Bộ chọn dùng image/* và hiển thị các định dạng được hỗ trợ. Không thêm package hoặc migration.
- File: MediaContracts.cs, ImageProcessingService.cs, LocalMediaStorage.cs, R2MediaStorage.cs, VehicleIntakeEndpoints.cs, vehicle-intake.tsx, vehicle-media.tsx, MediaTests.cs, VehicleIntakeValidationTests.cs. Test media 49 checks PASS, validation không SQL PASS, typecheck và lint PASS. TestServer cảnh báo không hỗ trợ request size feature. Chưa kiểm tra browser, upload thực tế, SQL/API hoặc R2; API đang chạy cần build/khởi động lại để nhận code. git diff --check toàn repo báo dòng trống cuối file DEVELOPMENT.vi.md có sẵn, ngoài phạm vi.
- Tiếp theo: xác minh thay đổi với API mới và ảnh thử không nhạy cảm; bổ sung codec nếu có yêu cầu định dạng khác. Không khẳng định hỗ trợ mọi định dạng.
- Đã xác nhận API cũ chạy từ 13:35 trước bản sửa, khởi động lại API Development sangtest qua scripts/run-api-sangtest.ps1; DLL build lúc 15:22 và dịch vụ lắng nghe https://localhost:7261. HTTP cục bộ: CSRF 200, POST intake chưa đăng nhập 401. Không dùng ảnh giấy tờ hoặc tạo xe thử, chưa xác minh thao tác đăng nhập trên browser; người dùng cần thử lại với hai ảnh, nếu còn lỗi cần phản hồi mã mới.

### Cột và bộ lọc mẫu xe trong kho
- IN_PROGRESS: thêm cột Mẫu xe, đưa mã tài sản vào cột Xe thực tế; dùng chung HeaderFilter với danh sách mẫu xe để chọn nhiều mẫu. Bộ lọc gửi API và áp dụng trước phân trang; đổi bộ lọc về trang 1. Tìm kiếm và lọc trạng thái hiện vẫn áp dụng cho trang đang xem. Không thêm package/migration.
- File: fleet-list.tsx, model-list.tsx, ui/header-filter.tsx, AdminEndpoints.cs, VehicleIntakeValidationTests.cs. Build runner/API PASS 0 cảnh báo; typecheck, lint, diff check mục tiêu PASS. Đã bổ sung kiểm thử SQL lọc mẫu nhưng chưa chạy do chưa có phép ghi database test; chưa xác minh browser hoặc kết quả API có đăng nhập. Đã khởi động lại API Development sangtest; CSRF 200. Tiếp theo kiểm tra chọn nhiều mẫu, phân trang và bỏ lọc trên browser với dữ liệu phù hợp.
- Điều chỉnh theo yêu cầu: bảng kho chỉ còn Biển số, Mẫu xe, Trạng thái, Thao tác; ảnh xe đặt cạnh biển số, không hiển thị mã tài sản và cột Hồ sơ. Giữ bộ lọc mẫu xe. File fleet-list.tsx; typecheck, lint và diff check mục tiêu PASS. Chưa kiểm tra trực quan browser; phần kiểm thử bộ lọc mẫu ở checkpoint trên vẫn IN_PROGRESS.


### Bố cục danh sách kho xe
- IN_PROGRESS: ảnh 112x80, tách cột ảnh và biển số, thêm cột màu xe; API danh sách trả ColorName, giao diện dùng API chi tiết khi API cũ chưa có trường này. File: fleet-list.tsx, AdminEndpoints.cs, CatalogFleetContracts.cs; không thêm package.
- Kiểm thử: build API 0 lỗi/cảnh báo, typecheck, ESLint mục tiêu và diff check PASS. Chưa kiểm tra browser, API thật hoặc mobile; tiếp theo xác minh bố cục và dữ liệu màu trên browser. API cần khởi động lại để trả trường mới trực tiếp.

- Theo yêu cầu, chuyển cột Mẫu xe trước Biển số; chưa kiểm tra trực quan trên browser.

- In đậm dữ liệu cột Mẫu xe và Biển số theo yêu cầu; chưa kiểm tra trực quan browser.

- Dùng màu nhấn cho biển số để dễ nhận biết; chưa kiểm tra trực quan browser.

- Biển số có dữ liệu hiển thị nền vàng, viền và kiểu chữ theo mẫu người dùng; chưa kiểm tra browser.

- Căn giữa tiêu đề và nội dung cột biển số; chưa kiểm tra trực quan browser.


### Popup voucher
- IN_PROGRESS: chuyển biểu mẫu tạo/sửa voucher sang dialog hai cột, giữ các trường và API nghiệp vụ hiện có; không thêm các trường giá trị đơn, giảm tối đa và ngày. File: admin/sangrental-admin/components/voucher-manager.tsx; không thêm package.
- Backend chỉ hỗ trợ giảm phần trăm, chưa hỗ trợ giới hạn lượt dùng; chưa kiểm tra browser hoặc lưu API thực tế. Tiếp theo xác minh giao diện và làm rõ nghiệp vụ giới hạn lượt dùng.

### Giới hạn lượt sử dụng voucher
- IN_PROGRESS: admin nhập số nguyên dương hoặc để trống; API lưu UsageLimit nullable, kiểm tra giá trị và báo giá từ chối voucher đã đạt giới hạn theo VoucherUsages. Hiển thị số lượt / giới hạn; thêm thông báo hết lượt trên trang báo giá. Migration 20261219180000_VoucherUsageLimit thêm cột nullable và CHECK, chưa áp dụng database. Không thêm package.
- Build API và bộ kiểm thử PASS; voucher selection 24 checks và pricing guards 71 checks PASS không SQL; typecheck admin/frontend và lint admin PASS. Lint frontend toàn bộ FAIL vì quét frontend/.tmp-ui-verify chứa mã build có sẵn; lint file thay đổi kiểm tra riêng. Chưa kiểm tra browser, API/SQL hoặc migration trên database.
- Booking xác nhận và ghi VoucherUsage chưa triển khai. Vì vậy chưa thực thi được giới hạn nguyên tử khi nhiều booking đồng thời; báo giá không giữ lượt. Cần tích hợp transaction, khóa đồng thời và idempotency khi triển khai booking, sau đó kiểm thử SQL và concurrency. Không áp migration hoặc thay đổi database khi chưa được phép.
- Người dùng đã cho phép áp migration VoucherUsageLimit trên sangtest và khởi động lại API Development. Đã xác minh SQL cục bộ 127.0.0.1:1436, áp đúng migration 20261219180000_VoucherUsageLimit; kiểm tra EF không còn migration pending. Build API PASS, khởi động lại bằng scripts/run-api-sangtest.ps1, HTTPS localhost:7261 đang lắng nghe và /auth/csrf trả 200. Chưa kiểm tra thao tác tạo voucher qua browser/API có đăng nhập; giới hạn ở bước xác nhận booking vẫn chưa được triển khai.
- Điều tra lỗi lưu voucher: mã 7NGAY không tồn tại trong sangtest (kể cả xóa mềm); log hiện có chưa cho biết phản hồi lỗi nên chưa xác định nguyên nhân. Đã thêm thông báo theo mã lỗi/HTTP trong voucher-manager.tsx, typecheck và lint admin PASS. Cần người dùng tải lại giao diện và thử lại để lấy thông báo cụ thể; chưa ghi dữ liệu thử.

### Quản lý bài viết
- IN_PROGRESS: thêm bảng Articles và API quản trị tạo bài viết văn bản dạng nháp, danh sách và thay đổi thứ tự; giao diện có form và kéo thả/mũi tên. Tạo dùng ID yêu cầu để thử lại, sắp xếp kiểm tra phiên bản toàn danh sách, khóa giao dịch SQL và ghi audit. Bài nháp chưa có công bố ra website hay sửa/xóa. File: Article.cs, ArticleEndpoints.cs, Program.cs, SangRentalDbContext.cs, migration 20261219190000_Articles và snapshot, article-manager.tsx, articles/page.tsx, Program.cs kiểm thử; không thêm package.
- Migration tạo bảng và chỉ mục, chưa áp dụng database. SQL sinh ra và kiểm tra model EF khớp migration PASS; build API/test PASS, typecheck/lint admin PASS, kiểm thử HTTP ẩn danh 3 PASS; chưa kiểm thử browser, ghi SQL/API có đăng nhập, CSRF/đồng thời hoặc phục hồi sau mất kết nối. Chưa khởi động lại API với code mới.
- Cần được phép áp migration lên database test đã xác minh và khởi động lại API, sau đó kiểm thử tạo/lưu, thứ tự, đồng thời và thao tác browser với dữ liệu giả. Chưa đánh dấu hoàn thành hoặc cho rằng có thể công bố bài lên website.
- Người dùng đã cho phép áp migration Articles và khởi động lại API Development. Đã xác minh SQL cục bộ và database sangtest, áp dụng 20261219190000_Articles; EF xác nhận không còn migration pending. API khởi động lại bằng scripts/run-api-sangtest.ps1, HTTPS localhost:7261 lắng nghe, /auth/csrf trả 200 và GET bài viết ẩn danh trả 401. Chưa kiểm thử tạo bài, sắp xếp, CSRF có đăng nhập hoặc concurrency trên SQL; chưa tạo dữ liệu thử hay kiểm tra browser. Bài vẫn chỉ là bản nháp, chưa công bố website.
- Theo mẫu mới, bảng bài viết hiển thị các cột ảnh, tiêu đề, chuyên mục, tác giả/ngày tạo, nổi bật, kéo thả, trạng thái và thao tác; phân trang 15/25/50/100, giữ thứ tự toàn danh sách. Các trường/chức năng chưa hỗ trợ hiển thị dấu gạch, không tạo dữ liệu giả. File article-manager.tsx; typecheck và lint PASS, chưa kiểm tra browser hoặc kéo thả thực tế.

### Chi tiết bài viết và SEO
- IN_PROGRESS: form thêm tiêu đề, slug tự sinh, chủ đề, giới thiệu, CKEditor 5, SEO title/description; backend chuẩn hóa slug tiếng Việt, kiểm tra trùng, lọc HTML bằng CatalogRichText, mặc định title theo tiêu đề và description tối đa 155 ký tự văn bản. Migration 20261219200000_ArticleDetails thêm trường nullable/index; chưa áp dụng. UI khóa nút thêm nếu API chưa hỗ trợ các trường mới để tránh lưu thiếu dữ liệu.
- Build API/test PASS, 5 kiểm tra slug và quyền ẩn danh PASS, typecheck/lint PASS, EF model khớp migration. Chưa kiểm tra browser, CKEditor, YouTube, lưu SQL hay tính đúng của SEO thực tế. Chưa triển khai ảnh đại diện và tải ảnh/video từ máy cho bài viết; chưa xác minh toàn bộ biểu tượng, căn chỉnh video hoặc định dạng/hiển thị công khai. API đang chạy chưa cập nhật, form hiện bị khóa đến khi có API tương thích; cần hoàn thiện media trước khi đề nghị áp migration/khởi động lại và nghiệm thu.
- Đã khôi phục form tạo bài cũ nếu API hiện tại trả 404 cho capabilities: chỉ gửi tiêu đề và nội dung, không gửi ngầm các trường chưa được hỗ trợ; khi không xác minh được phiên bản API vì lỗi khác vẫn chặn gửi. Bản nháp chưa xác nhận có trường mới không được gửi lại vào API cũ. Typecheck/lint PASS; chưa kiểm tra tạo thực tế trên browser/API. Các yêu cầu media và SEO mới vẫn chưa hoàn tất hoặc triển khai.
- Theo yêu cầu chạy form mới, đã xác minh database sangtest trên SQL cục bộ, áp migration 20261219200000_ArticleDetails và khởi động lại API Development bằng scripts/run-api-sangtest.ps1. EF không còn migration pending; API localhost:7261 lắng nghe, CSRF 200 và capabilities ẩn danh 401. Form mới được chọn khi API xác nhận capabilities; chưa kiểm tra phiên đăng nhập, tạo bài hay giao diện browser. Ảnh đại diện và tải media từ máy chưa triển khai; không đánh dấu COMPLETED.
- Form thêm bài chuyển từ popup sang màn hình toàn chiều rộng vùng nội dung quản trị; nút hủy và lưu trở về danh sách. Typecheck/lint admin PASS; chưa kiểm tra trực quan hoặc thao tác browser.

### Icon menu quản trị
- COMPLETED: thay các icon menu bị trùng bằng icon phù hợp chức năng trong config/navigation.ts, dùng thư viện icon đang có; không thêm package hoặc đổi đường dẫn. Typecheck/lint PASS; chưa kiểm tra trực quan trên browser.

### Tải ảnh và video trong bài viết
- IN_PROGRESS: đã xác định CKEditor chỉ bật tải ảnh khi có chủ sở hữu mẫu/loại xe; endpoint content-media yêu cầu bản ghi chủ sở hữu tồn tại, còn bài viết mới chỉ được tạo khi bấm lưu. Không thể gắn trực tiếp bài viết mới vào endpoint hiện tại mà không bổ sung quản lý media bản nháp và quyền truy cập phù hợp.
- Chưa sửa chức năng hoặc thêm package, chưa chạy kiểm thử. Cần thiết kế và triển khai lưu media bản nháp cho bài viết, kiểm tra quyền/CSRF, liên kết nội dung sau lưu, hỗ trợ tải video và kiểm thử trước khi áp dụng migration được phê duyệt.
- IN_PROGRESS: đã thêm ArticleMedia gắn ID bản nháp và người tải, kiểm tra Admin/HTTPS/CSRF/loại và kích thước qua endpoint hiện có; xem media bài viết chỉ cho Admin đã tải, lưu bài kiểm tra mọi URL media nội bộ thuộc đúng bản nháp và người lưu. Thêm nút tải ảnh CKEditor và video MP4/WebM, chặn lưu khi đang tải. Media bài viết chưa công khai; tệp tải lên rồi hủy có thể còn lưu, chưa có chính sách thu dọn.
- Migration 20261219210000_ArticleMedia tạo bảng/index, chưa áp dụng. Build API và integration runner cấu hình ArticleMedia PASS 0 lỗi/cảnh báo; kiểm thử HTTP không SQL 6 PASS gồm từ chối tải media ẩn danh; typecheck/lint admin PASS; EF model khớp migration và script Up chỉ tạo bảng/index PASS. Chưa kiểm tra SQL, CSRF, quyền Admin khác, upload/lưu thực tế, video trong CKEditor hoặc browser; chưa khởi động API mới.
- File: ArticleMedia.cs, ContentMediaEndpoints.cs, CatalogFleetModelConfiguration.cs, ArticleEndpoints.cs, migration ArticleMedia và snapshot, rich-text-editor.tsx, article-manager.tsx, Program.cs kiểm thử, checkpoint. Không thêm package. Tiếp theo cần duyệt database cụ thể để áp migration, sau đó kiểm thử quyền, upload ảnh/video, lưu bài và browser với dữ liệu test; xác định cách xử lý media mồ côi trước vận hành.
- Người dùng cho phép áp riêng migration ArticleMedia và khởi động lại API Development. Đã xác minh SQL cục bộ 127.0.0.1:1436/database sangtest, chỉ ArticleMedia pending; áp 20261219210000_ArticleMedia thành công, EF xác nhận migration đã áp. API Development khởi động lại qua scripts/run-api-sangtest.ps1, HTTPS localhost:7261 lắng nghe, CSRF HTTP 200 và capabilities ẩn danh HTTP 401. Chưa kiểm thử upload/lưu bài có đăng nhập, quyền giữa các Admin, CSRF hoặc trình duyệt; chưa tạo dữ liệu thử. Trạng thái tính năng vẫn IN_PROGRESS.
- IN_PROGRESS: chuyển nút “Tải video từ máy” từ bên dưới vùng nhập lên thanh công cụ CKEditor, cạnh các nút media; vẫn giữ chèn video bằng liên kết. Khi tải hiện trạng thái, tiếp tục chặn lưu trong lúc xử lý. File rich-text-editor.tsx; typecheck và lint admin PASS. Chưa kiểm tra trực quan hoặc tải/lưu video thực tế trong browser.
- Đã sửa lỗi CKEditor không khởi tạo: plugin nút video dùng class Plugin thay cho hàm mũi tên không thể khởi tạo. Typecheck và lint admin PASS; kiểm tra Chrome trên trang thêm bài viết xác nhận trình soạn thảo hiển thị, nút tải ảnh và nút “Tải video từ máy” xuất hiện, nút video mở hộp chọn tệp. Chưa tải video hoặc lưu bài thực tế. File rich-text-editor.tsx; không thêm package, không sửa database.
- Đã đổi nút tải video trong CKEditor sang biểu tượng tải tệp có sẵn của CKEditor; giữ nhãn “Tải video từ máy” cho tooltip và trợ năng. Typecheck/lint admin PASS; chưa kiểm tra trực quan browser. Không thêm package.
- Đã đổi icon tải video thành máy quay kèm mũi tên tải lên; giữ tooltip và nhãn trợ năng. Typecheck/lint admin PASS; chưa kiểm tra trực quan browser. Không thêm package.

### Căn chỉnh video bài viết
- IN_PROGRESS: thêm lựa chọn căn trái/giữa/phải trên thanh công cụ CKEditor; định dạng áp dụng cho đoạn chứa video. Bộ lọc HTML cho phép các class căn tương ứng; CSS admin/frontend hiển thị và giới hạn video trong khung. API Development sangtest đã khởi động lại, cổng 7261 lắng nghe. Không thay database hoặc package.
- Build integration/API PASS; kiểm thử rich-text-only PASS gồm giữ ba class trong lưu/hiển thị; typecheck admin/frontend và lint admin PASS. Chrome xác nhận editor và menu ba lựa chọn hiển thị; chưa kiểm tra chọn video thật, lưu bài rồi mở lại hoặc hiển thị public. User đang có nội dung chưa lưu trong tab cũ; tránh tải lại tab đó trước khi lưu/sao chép.
- File: rich-text-editor.tsx, admin/app/globals.css, CatalogRichText.cs, frontend/src/app/rich-image.css, tests/SangRental.Identity.Integration/Program.cs, checkpoint.

### Chỉnh sửa và công bố bài viết
- IN_PROGRESS: thêm đọc chi tiết, sửa bài với kiểm tra rowversion và audit; công bố/ẩn có kiểm tra phiên bản, audit; giữ slug cũ khi sửa tiêu đề. Thêm API public chỉ trả bài công bố, trang chủ và trang chi tiết/SEO. Media bài công bố chỉ được truy cập công khai khi bài thực sự tham chiếu; admin có thể tải media khi sửa. Bài hiện có mặc định bản nháp, không tự công bố.
- Migration 20261219220000_ArticlePublication thêm Articles.IsPublished mặc định false, chưa áp dụng database. EF model khớp migration; SQL Up chỉ thêm cột. Build API/runner cấu hình ArticlePublication PASS; 8 kiểm tra HTTP ẩn danh và rich-text-only PASS; typecheck admin/frontend, lint admin và lint frontend mục tiêu PASS. Chưa chạy build production, kiểm thử SQL, đồng thời, CSRF/quyền đăng nhập, luồng upload/sửa/công bố/media hoặc browser/website; chưa cập nhật API đang chạy. Không thêm package.
- File: Article.cs, ArticleEndpoints.cs, ContentMediaEndpoints.cs, migration ArticlePublication và snapshot, article-manager.tsx, frontend/src/lib/catalog/api.ts, frontend/src/app/page.tsx, frontend/src/app/bai-viet/[slug]/page.tsx, frontend/src/messages/articles.json, Program.cs kiểm thử và checkpoint. Tiếp theo xin duyệt áp migration riêng trên sangtest và khởi động lại API, sau đó kiểm thử với dữ liệu test được phép; xác minh công bố/ẩn và media thực tế. Không đánh dấu COMPLETED.
- Người dùng cho phép áp migration, restart API và tạo dữ liệu giả. Đã xác minh SQL local 127.0.0.1:1436/sangtest, chỉ ArticlePublication pending; áp 20261219220000_ArticlePublication, EF xác nhận đã áp; API Development localhost:7261 lắng nghe, CSRF HTTP 200. Runner ArticlePublicationTests.cs trên sangtest PASS 23 kiểm tra: tạo/sửa, Staff bị từ chối, CSRF, phiên bản cũ và sửa đồng thời, công bố/ẩn, API công khai, ảnh chỉ truy cập khi công bố, HTML trang chủ/chi tiết. Các lượt thử đã đưa bài giả về bản nháp và vô hiệu tài khoản test; bài giả và audit được giữ, không xóa dữ liệu. Chưa kiểm tra thao tác sửa/công bố trực quan trên trình duyệt hoặc production build. Không thêm package.

### Ảnh giới thiệu bài viết
- IN_PROGRESS: thêm trường tải/xem trước/bỏ ảnh giới thiệu khi tạo và sửa; ảnh trong bảng quản trị và thẻ trang chủ. Dùng ArticleMedia, backend kiểm tra media thuộc bài và là ảnh; chỉ công khai ảnh giới thiệu khi bài đã công bố. Sửa của client cũ không tự xóa ảnh; ảnh bài hiện có để trống.
- Migration 20261219230000_ArticleCover thêm cột nullable, index và khóa ngoại bảo vệ media, chưa áp database. Build API/runner ArticleCover PASS 0 lỗi/cảnh báo; typecheck admin/frontend, lint admin và lint frontend mục tiêu PASS; EF model khớp migration, SQL Up được xem; HTTP ẩn danh 8 PASS. Đã chuẩn bị kiểm thử SQL ảnh giới thiệu nhưng chưa chạy, chưa browser/production build hoặc restart API. Tính năng sẽ chỉ bật khi API báo hỗ trợ.
- File: Article.cs, ArticleEndpoints.cs, ContentMediaEndpoints.cs, SangRentalDbContext.cs, migration ArticleCover/snapshot, article-manager.tsx, frontend/src/app/page.tsx, frontend/src/lib/catalog/api.ts, ArticlePublicationTests.cs và checkpoint. Không thêm package. Tiếp theo xin phép áp riêng migration lên sangtest và restart API, sau đó chạy kiểm thử ảnh giả, quyền/CSRF, tạo/sửa/công bố và trang chủ; không thay hoặc xóa dữ liệu cũ.
- Người dùng cho phép áp ArticleCover, restart API và kiểm thử dữ liệu giả. Đã xác minh chỉ migration 20261219230000_ArticleCover pending trên sangtest cục bộ, áp thành công và khởi động lại API Development; CSRF 200. Runner ArticlePublicationTests trên sangtest PASS 31 kiểm tra gồm tải ảnh trước khi tạo bài, lưu/thử lại, ảnh thuộc bài khác bị từ chối, ảnh bản nháp/đã công bố/đã ẩn và trang chủ. Bài và ảnh giả được giữ, tài khoản test vô hiệu; chưa xác minh UI bằng browser hoặc production build.

### Xóa và sửa tin tức
- IN_PROGRESS: thay nút sửa bằng biểu tượng như mẫu xe, giữ công bố/ẩn và thêm xóa mềm có xác nhận; chuẩn bị kiểm thử, migration và kiểm tra quyền. Chưa cập nhật database.
- IN_PROGRESS: thay nút sửa bằng biểu tượng EditIcon và thêm biểu tượng thùng rác giống mẫu xe; giữ công bố/ẩn. Xóa cần xác nhận SweetAlert2, kiểm tra Admin/CSRF/rowversion, ghi audit, ẩn bài và media khỏi website, giữ nguyên bản ghi và ảnh; gửi lặp xóa trả thành công. API cũ làm nút xóa vô hiệu cho đến khi cập nhật.
- Migration 20261220023536_ArticleSoftDelete thêm IsDeleted mặc định false, chưa áp database. Build API/test runner PASS 0 lỗi/cảnh báo; typecheck/lint admin PASS; EF model khớp migration và script Up chỉ thêm cột; 9 kiểm tra quyền HTTP ẩn danh PASS. Đã viết kiểm thử SQL quyền, CSRF, phiên bản cũ, idempotency, công bố/media và giữ audit, chưa chạy; chưa kiểm tra browser hoặc production build.
- File: Article.cs, ArticleEndpoints.cs, ContentMediaEndpoints.cs, migration ArticleSoftDelete/snapshot, article-manager.tsx, Program.cs và ArticlePublicationTests.cs, checkpoint. Không thêm package. Tiếp theo xin phép áp migration riêng lên sangtest và restart API, rồi kiểm thử bằng bài giả; không xóa bài thật.
- Người dùng yêu cầu xóa vĩnh viễn thay cho xóa mềm. Đã bỏ migration ArticleSoftDelete chưa áp; endpoint xóa bản ghi Articles và các bản ghi ArticleMedia của bài trong transaction, giữ audit thao tác, yêu cầu Admin/CSRF/rowversion và xác nhận SweetAlert2. Nội dung bài và metadata media không còn trong database; file media vật lý hiện chưa được xóa khỏi storage, cần cơ chế dọn an toàn có thể thử lại nếu muốn xóa triệt để file. Không gọi xóa file không có cơ chế phục hồi.
- Build API/runner PASS 0 lỗi/cảnh báo; typecheck/lint admin PASS; EF model khớp migration hiện tại, 9 kiểm tra ẩn danh PASS; kiểm thử sangtest bằng dữ liệu giả PASS 43 gồm xóa bản ghi thật, lặp lại, quyền/CSRF, phiên bản cũ, audit, media và trang chủ. API Development đã restart, localhost:7261 và CSRF 200. Chưa kiểm thử thao tác browser hoặc xóa file vật lý. Không thay schema, không xóa bài thật. File: ArticleEndpoints.cs, ContentMediaEndpoints.cs, Article.cs, snapshot, article-manager.tsx, Program.cs, ArticlePublicationTests.cs, checkpoint.

### Chọn và xóa nhiều bài viết
- IN_PROGRESS: thêm checkbox từng bài, chọn tất cả trên trang, giữ lựa chọn giữa các trang và nút xóa tối đa 100 bài/lần; SweetAlert2 xác nhận xóa vĩnh viễn. API Admin/CSRF kiểm tra các ID, rowversion và khóa giao dịch; chỉ xóa khi toàn bộ phiên bản hợp lệ, ghi audit, xóa bản ghi bài/media; gửi lại cùng lô đã xóa không lặp thao tác. File media vật lý vẫn chưa được dọn như giới hạn đã ghi trước đó.
- Build API/runner PASS 0 lỗi/cảnh báo, typecheck/lint admin PASS; kiểm thử sangtest bằng dữ liệu giả PASS 57 gồm Staff/ẩn danh, CSRF, phiên bản cũ, từ chối toàn lô, lặp yêu cầu và audit. API Development sangtest đã restart, localhost:7261 và CSRF 200; không thêm migration/package, không xóa bài thật. Chưa kiểm tra trực quan browser hoặc production build. File ArticleEndpoints.cs, article-manager.tsx, ArticlePublicationTests.cs, Program.cs và checkpoint.

### Hiển thị bài viết khi lưu
- IN_PROGRESS: bỏ dòng trạng thái nháp và nút công bố/ẩn ở danh sách; thêm checkbox “Hiển thị bài viết” trong form tạo/sửa, mặc định tắt, mở bài đang công bố hiển thị đúng trạng thái. API lưu nội dung và IsPublished trong cùng transaction với rowversion và audit công bố/ẩn; client cũ không gửi IsPublished giữ trạng thái cũ. API capability ngăn client mới gửi trạng thái vào backend cũ.
- Build API/runner PASS 0 lỗi/cảnh báo; typecheck/lint admin PASS; 10 kiểm tra ẩn danh PASS; runner dữ liệu giả sangtest PASS 70 gồm tạo công bố, ẩn/hiện khi sửa, stale version, audit, client cũ, xóa nhiều và website. API Development đã restart, localhost:7261, CSRF 200; không migration/package. Chưa kiểm tra trực quan browser hoặc production build. Dữ liệu thử được xóa/ẩn theo runner, tài khoản test vô hiệu; tệp media vật lý vẫn có giới hạn dọn đã ghi trước.
- File: ArticleEndpoints.cs, article-manager.tsx, ArticlePublicationTests.cs, checkpoint. Tiếp theo xác minh checkbox trong browser, lưu/đọc lại và trạng thái công khai trong môi trường thực tế được phép.
- Kiểm tra browser bị chặn ở màn hình đăng nhập do phiên quản trị không còn hiệu lực; không đăng nhập hoặc sửa bài thật. Quan sát tab cũ sau cập nhật cho thấy biểu mẫu đang mở đã trở về danh sách và báo không tải được danh sách; nội dung chưa lưu có thể bị mất do giao diện development tự tải lại. Không xác minh được checkbox trực quan, cần đăng nhập lại sau khi người dùng xử lý nội dung chưa lưu.

### Màu trạng thái bài viết
- COMPLETED: nhãn “Đã công bố” dùng màu success (nền và chữ xanh), bản nháp giữ màu trung tính. File article-manager.tsx; typecheck/lint admin PASS, chưa kiểm tra trực quan browser; không thêm package hoặc sửa API/database.

### Giao diện chọn ảnh giới thiệu
- COMPLETED: thay input tải ảnh mặc định bằng ô có viền, nút “Chọn ảnh”/“Thay ảnh”, hướng dẫn định dạng tiếng Việt; giữ input file có nhãn trợ năng, xem trước và nút bỏ ảnh. File article-manager.tsx; typecheck/lint admin PASS; chưa kiểm tra trực quan trên browser. Không thêm package hoặc đổi API/database.

### Thiết kế lại ô ảnh giới thiệu
- IN_PROGRESS: thay ô chọn file cũ bằng khung tải ảnh gọn có trạng thái chưa chọn và thẻ xem trước ảnh khi đã chọn; các thao tác Thay ảnh/Bỏ ảnh nằm cạnh ảnh, hỗ trợ bàn phím và trạng thái đang tải. File article-manager.tsx; typecheck/lint admin PASS. Chưa xác minh trực quan trên browser; không thay package/API/database.

### Sửa lưu bài viết có ảnh giới thiệu
- IN_PROGRESS: mã ảnh lấy từ URL 32 ký tự được chuyển sang GUID có dấu gạch trước khi gửi API; áp dụng cả bài mới đang chờ lưu từ phiên cũ. File article-manager.tsx; không thay package, API hoặc database.
- Kiểm tra định dạng GUID, typecheck và lint admin PASS. Chưa xác minh lưu/sửa thực tế trên browser và API có đăng nhập; cần giữ nội dung bài hiện tại và kiểm tra lại sau khi tải phiên bản giao diện mới.

### Đặt xe và thanh toán SePay
- BLOCKED: yêu cầu chọn mẫu xe, nhập thông tin, giấy tờ tùy chọn, thời gian/địa điểm, VietQR/SePay và tự phân bổ xe sau thanh toán; giữ chỗ 15 phút theo mẫu, không xác nhận khi thanh toán chưa xác minh hoặc không phân bổ được.
- Đã kiểm tra đặc tả, quyết định và mã liên quan: hiện có báo giá; chưa có booking, availability/allocation hoặc payment. Quyết định S-11 chưa chốt buffer trước/sau và thời điểm chọn policy; chưa có tỷ lệ trả trước được duyệt/cấu hình. Đã hỏi người dùng về buffer, snapshot policy, tỷ lệ trả trước và môi trường SePay; chờ trả lời.
- OPEN-01 yêu cầu thử SePay trước tiền thật; OPEN-07 chưa chốt retention giấy tờ. Tài liệu SePay cho biết một số loại tài khoản QR không hỗ trợ webhook; phải xác minh cấu hình thật. Không lưu giấy tờ, nhận tiền hoặc cập nhật database trong bước khảo sát.
- Chưa sửa code hoặc chạy kiểm thử. Tiếp theo sau khi chốt nghiệp vụ: thiết kế/triển khai availability và khóa đồng thời liên thông bảo trì, booking/giá snapshot, tài liệu private, webhook đối soát/idempotency và giao diện; kiểm thử SQL concurrency, quyền, thanh toán trễ/trùng/sai tiền trước khi bật.
- Người dùng đã chốt: đệm toàn hệ thống 30 phút trước giao và 60 phút sau trả; giao trong bán kính 10 km miễn phí, trên 10 đến 20 km phí 20.000 đồng, admin được thay đổi ngưỡng và giá; khách chọn trả toàn bộ hoặc trả trước 100.000 đồng, phần còn lại trả khi nhận; giấy tờ tải lên tùy chọn khi đặt, bắt buộc xuất trình và nhân viên/admin chụp cập nhật hợp đồng khi bàn giao. Chọn tích hợp SePay thật, chưa xác minh tài khoản và webhook.
- Đang chờ người dùng làm rõ xử lý trên 20 km, khoảng cách đường đi hay đường chim bay, địa chỉ cửa hàng/dịch vụ bản đồ, tổng đơn dưới 100.000 đồng và thời điểm thu phí giao với phương án trả trước. Chưa chốt policy thay đổi đối với hold đang hiệu lực. Chưa triển khai hoặc kiểm thử các quyết định mới; chưa cập nhật database.
- IN_PROGRESS: người dùng chốt trên 20 km tạm thời vẫn 20.000 đồng, sau này admin chỉnh mốc/phí; tính quãng đường như Google Maps; phí giao thanh toán cùng phần còn lại khi nhận; giữ nguyên chính sách lúc tạo đơn; người dùng xác nhận không phát sinh đơn dưới 100.000 đồng. Yêu cầu thêm cài đặt hệ thống gồm logo, tên công ty, Facebook/YouTube/Instagram, hotline/Zalo/email, giờ mở cửa và địa chỉ; địa chỉ hiển thị bản đồ trang chủ và làm điểm tính quãng đường. Không tự suy diễn xử lý đơn dưới 100.000; phải fail closed nếu thực tế xảy ra.
- Đã thêm DeliveryFeePolicy và kiểm thử ranh giới: 10 km miễn phí, trên 10 km kể cả trên 20 km là 20.000 đồng với cấu hình được nêu; hỗ trợ các bậc cấu hình, chặn cấu hình sai. Build integration thành công với 6 cảnh báo sao chép tệp phải thử lại; runner --delivery-fee-only PASS, không SQL. Policy chưa nối vào API/báo giá/admin, chưa có chức năng đặt xe hoặc tính đường thực tế. Không package/migration/database.
- Còn cần triển khai cài đặt và lưu cấu hình, bản đồ/quãng đường phía server, booking/giữ chỗ/phân bổ bảo đảm đồng thời, lưu giấy tờ private, tích hợp SePay thật, admin và frontend cùng kiểm thử SQL/HTTP/browser. Cần xác nhận tài khoản Google Maps/SePay, địa chỉ cửa hàng và cấu hình bí mật trước kiểm thử tích hợp thật; không yêu cầu gửi secrets qua chat.
- Người dùng xác nhận chưa có tài khoản Google Cloud/Google Maps và SePay; chưa thể xác minh kết nối thật. Đã bổ sung BookingPaymentPlan tính trả toàn bộ hoặc trả trước 100.000 đồng, phí giao nằm trong phần còn lại với phương án trả trước; từ chối đơn dưới ngưỡng chưa có quy tắc, không tự thu vượt. Build runner trong thư mục riêng PASS 0 lỗi/cảnh báo; kiểm thử payment plan và delivery fee PASS không SQL. Chưa tích hợp vào API hay giao diện; chưa có thay đổi database/package.
- Tiếp tục: thêm RentalTimeWindow tính khoảng UTC nửa mở có buffer chụp theo đơn, kiểm tra giao nhau; build integration PASS 0 cảnh báo/lỗi, kiểm thử buffer/ranh giới/liền kề và dữ liệu sai PASS không SQL. Chưa nối lịch, hold hoặc bảo trì; khóa bảo trì đang có phải được phối hợp trong cùng giao thức giao dịch, chưa có kiểm thử concurrency SQL. Trang cài đặt, form, booking và SePay chưa triển khai. Không thay package/database. Tiếp theo thiết kế giao dịch giữ chỗ/phân bổ và bảo trì, sau đó triển khai và kiểm thử SQL concurrency; đồng thời hoàn thiện cài đặt và form.
- IN_PROGRESS: thêm menu/trang cài đặt hệ thống với tên, URL logo, mạng xã hội, hotline, Zalo, email, giờ và địa chỉ; API GET/PUT AdminAccess, CSRF, kiểm tra URL HTTPS, rowversion và audit. Migration 20261220052737_SystemSettings chỉ tạo bảng singleton; đã tạo nhưng chưa áp database. Build API/integration PASS 0 lỗi/cảnh báo, typecheck/lint admin PASS, HTTP ẩn danh 12 kiểm tra PASS gồm GET/PUT cài đặt; chưa kiểm thử đăng nhập, SQL/concurrency/CSRF, giao diện hoặc chạy migration. URL logo chưa phải upload, chưa hiển thị cài đặt/map trên website và chưa có cấu hình phí; không tuyên bố hoàn thành cài đặt. Không thêm package.
- File mới SystemSettings.cs, SystemSettingsEndpoints.cs, SystemSettings migration/designer, system-settings.tsx và route admin; sửa DbContext/snapshot, Program.cs API, navigation và integration runner. Cần tiếp tục triển khai upload logo, cấu hình phí, public website/map, holding/allocation, form và kiểm thử liên quan; cần duyệt áp migration sau khi hoàn thiện/review, không tự thay database.
- Người dùng cho phép áp migration đã tạo: đã xác minh server 127.0.0.1:1436/database sangtest, chỉ SystemSettings pending; áp 20261220052737_SystemSettings thành công, EF xác nhận đã áp. Không khởi động lại API hiện chạy; API process cũ chưa có endpoint mới.
- Thêm GET public /api/site-settings chỉ trả trường công khai, trang chủ đọc và hiển thị tên/địa chỉ/hotline/email/giờ và liên kết Google Maps khi có dữ liệu; chưa có bản đồ nhúng, tính quãng đường, logo/mạng xã hội hiển thị hoặc kiểm thử browser/SQL đăng nhập. Build API Release PASS 0 lỗi/cảnh báo, typecheck frontend và lint hai file liên quan PASS. Chưa cài package, chưa kết nối Google Maps/SePay, chưa triển khai giữ chỗ/form/thu tiền; tiếp tục các phần này trước khi báo hoàn thành.
- IN_PROGRESS: thêm adapter Google Routes gọi computeRoutes bằng API key phía server, đường đi DRIVE, trả null khi không cấu hình/không có đường hoặc provider lỗi; chưa nối vào báo giá hoặc đặt xe. Trang chủ nhúng Maps Embed khi có địa chỉ và GOOGLE_MAPS_EMBED_KEY; khóa embed hiển thị trong trang, phải giới hạn theo domain/API. Không nhúng khóa thật. Build integration PASS 0 lỗi/cảnh báo; mock HTTP Google Routes PASS; typecheck và lint frontend PASS. Chưa kiểm thử Google thật, browser, phí giao cấu hình, concurrency, form hay SePay; không thay database/package. Tiếp theo cấu hình bậc phí admin, nối route vào báo giá server và hoàn thiện booking/hold an toàn.
- Sửa lỗi không tải cài đặt: API cũ trả 404 do chưa được khởi động lại sau triển khai; build API Release PASS 0 lỗi/cảnh báo, thay đúng API Development localhost:7261 bằng bản mới trỏ sangtest. GET cài đặt ẩn danh 401 (endpoint tồn tại, yêu cầu đăng nhập), GET public settings 200 và CSRF 200. Đã Việt hóa breadcrumb; typecheck/lint admin PASS. Chưa kiểm tra đăng nhập, mở/lưu cài đặt trên browser; không sửa dữ liệu hoặc áp migration mới.
- IN_PROGRESS: yêu cầu icon và upload logo: thêm Font Awesome (core, solid, brands, react), icon theo trường và ô chọn/thay/bỏ ảnh với xem trước. API tải JPG/PNG/WebP qua media storage hiện có, Admin/HTTPS/CSRF, giới hạn kích thước, kiểm tra nội dung; chỉ công khai URL ảnh sau khi lưu vào cài đặt, giữ URL HTTPS cũ. Lưu đường dẫn trong LogoUrl hiện có, không migration. File system-settings.tsx, SystemSettingsEndpoints.cs, package.json/lock và integration runner.
- Build API/integration PASS 0 lỗi/cảnh báo; typecheck/lint admin PASS; 13 kiểm tra HTTP ẩn danh PASS gồm upload bị chặn. Đã khởi động lại API Development sangtest; upload ẩn danh 401, settings 401, public settings/CSRF 200. Chrome hiển thị form và nút chọn logo; chưa thử tải/lưu ảnh có đăng nhập hoặc kiểm tra quyền/CSRF thực tế, URL logo công khai sau lưu, R2, browser trực quan ảnh. Tệp upload nhưng không lưu có thể còn trong storage, chưa có dọn mồ côi. Chưa hoàn tất mục tiêu booking ở trên.
- IN_PROGRESS: cho phép nhập địa chỉ hoặc liên kết chia sẻ Google Maps trong trường địa chỉ, giải mã liên kết maps.app.goo.gl bằng HEAD không tự theo redirect, chỉ chấp nhận đích Google Maps, lấy tọa độ điểm đến; tạo khung bản đồ tự động và liên kết Google, không yêu cầu nhập iframe. Khi có GOOGLE_MAPS_EMBED_KEY dùng Maps Embed API, nếu không dùng URL nhúng Google không chính thức; nếu link không phân giải giữ liên kết để mở thủ công. Không đổi database/package; thay frontend google-map.ts, page.tsx, admin system-settings.tsx và test.
- Kiểm thử node link/ngăn redirect ngoài Google PASS; liên kết người dùng cung cấp phân giải thật PASS; HTML trang chủ localhost:3000 có iframe đúng tọa độ PASS; typecheck frontend/admin và lint liên quan/admin PASS. Chưa kiểm thử trực quan bản đồ trong browser; cách nhúng không khóa không phải API chính thức và Google có thể thay đổi. Chưa nối vị trí vào tính phí giao hoặc booking.

- 20/12/2026 — Người dùng tiếp tục yêu cầu hoàn thành đặt xe trang chủ. Kiểm tra lại: CatalogCard vẫn vô hiệu hóa Đặt ngay; backend chưa có API booking/hold, phân bổ hay thanh toán. Tài khoản Google Routes và SePay trước đó chưa có; đang chờ xác nhận tình trạng hiện tại. Chưa triển khai hoặc kiểm thử thêm, chưa sửa database. Bước tiếp: triển khai booking/hold và phối hợp khóa với bảo trì, snapshot giá/chính sách, giao diện, thanh toán và các kiểm thử SQL concurrency/authorization/idempotency; chỉ bật thu tiền sau khi xác minh provider và môi trường được phép.

- Người dùng xác nhận đã kết nối TPBank cá nhân với SePay và thấy hỗ trợ webhook; đã bật Google Routes API và tạo khóa, chưa xác nhận Billing/Demo Key. Yêu cầu tiếp tục hoàn thành booking. Đã kiểm tra lại: bảo trì hiện khóa theo xe nhưng không kiểm tra booking; báo giá chưa tạo hold, chưa có payment webhook. Trạng thái IN_PROGRESS; chưa sửa code hay kiểm thử mới. Cần triển khai đồng bộ giữ chỗ/maintenance, thanh toán và kiểm thử bắt buộc trước khi bật đặt xe; không lưu khóa vào checkpoint.

- IN_PROGRESS: thêm BookingPaymentDecision phân loại webhook chưa xác thực, giao dịch trùng, thanh toán cần đối soát (sai tài khoản/mã/tiền, hết hold, không phân bổ) hoặc đủ điều kiện xác nhận. Đây mới là quy tắc domain độc lập, chưa nối webhook, lưu giao dịch hay khóa SQL và không thể bật thanh toán. Test --booking-payment-decision-only PASS 8 kiểm tra không SQL; lần chạy sandbox đầu bị từ chối ghi obj, chạy ngoài sandbox thành công. File BookingPaymentDecision.cs, tests/SangRental.Identity.Integration/Program.cs; không package/migration/database. Tiếp theo triển khai lưu booking/hold và khóa đồng bộ bảo trì, rồi payment idempotency/đối soát, giao diện và kiểm thử SQL/HTTP.

- IN_PROGRESS 20/12: thêm BookingHold, BookingInventoryService giữ xe theo model 15 phút với khoảng đệm, kiểm tra xe Ready và bảo trì dưới application lock theo xe; ScheduleMaintenanceAsync kiểm tra xung đột hold còn hạn hoặc đã xác nhận dưới cùng khóa. Chưa có API/booking snapshot/payment/checkout; chưa đăng ký service cho endpoint. Build API --no-restore PASS 0 lỗi/cảnh báo ngoài sandbox. EF tạo migration 20261220114958_BookingHolds và snapshot; chưa áp database, chưa test SQL/concurrency. Migration đồng thời sinh bảng Inquiries do model trước đó chưa có trong snapshot, cần đối chiếu database và tách/xử lý trước khi áp, không chạy migration này nguyên trạng. Vì maintenance code mới đọc BookingHolds, không restart API bản mới trước khi schema được xử lý. Giữ chỗ chưa được kiểm thử và chưa dùng vận hành. File BookingHold.cs, BookingInventoryService.cs, CatalogFleetCommandService.cs, SangRentalDbContext.cs, migration/designer/snapshot; không thêm package. Tiếp theo kiểm tra schema Inquiry trên database được phép, chuẩn bị migration an toàn và test SQL, hoàn thiện booking, payment và giao diện.

- IN_PROGRESS: kiểm tra chỉ đọc sangtest (127.0.0.1:1436): Inquiries và BookingHolds đều chưa có, chỉ migration 20261220114958_BookingHolds đang pending; migration tạo cả hai bảng và indexes, chưa áp. Bổ sung guard chặn chuyển mẫu khi xe có hold/booking còn hiệu lực và kiểm tra lại model sau khi khóa. Đã viết BookingInventoryTests chạy trên sangtest bằng dữ liệu giả: hai hold đồng thời, buffer/ranh giới, hết hạn, xung đột bảo trì và race giữ chỗ/bảo trì; chưa chạy do thiếu schema. Build runner PASS 0 lỗi/cảnh báo, kiểm tra schema chỉ đọc PASS; chưa chạy test SQL/HTTP hay áp database. Không restart API trước migration. Cần được phép áp migration trên sangtest và tạo/giữ fixture giả để chạy test; còn phải hoàn thiện API, thanh toán, giao diện.

- Người dùng cho phép áp riêng migration BookingHolds trên sangtest và yêu cầu xóa dữ liệu giả sau test. Đã xác minh chỉ 20261220114958_BookingHolds pending, áp thành công trên 127.0.0.1:1436/sangtest; tạo bảng BookingHolds và Inquiries, không áp database khác. Runner --booking-inventory-sangtest PASS các trường hợp hai hold đồng thời, 15 phút, buffer/liền kề, bảo trì xung đột, hết hạn, race hold/bảo trì; cleanup finally xóa đúng mẫu, xe, hold, bảo trì và audit giả theo ID/actor, xác minh không còn PASS. Build runner PASS 0 lỗi/cảnh báo. Bổ sung guard đổi mẫu khi có hold; chưa kiểm thử HTTP, SePay hoặc end-to-end; chưa restart API và chưa triển khai booking/API/payment/UI. Tiếp theo tiếp tục các phần còn thiếu; không đánh dấu COMPLETED.

- IN_PROGRESS: bổ sung model Booking và EF migration 20261220122840_BookingSnapshots (chưa áp) cho thông tin khách, địa điểm, snapshot giá/giảm/phí, phương án và số tiền thanh toán; chưa có service tạo booking, chưa xác minh snapshot hoặc bảo vệ dữ liệu hoàn chỉnh. Sửa BookingInventoryService tham gia transaction Serializable hiện có, chỉ tự commit transaction do service tạo. Runner SQL sangtest PASS, gồm rollback transaction xóa hold cùng giao dịch; fixture giả đã xóa và xác minh PASS. Build integration PASS 0 lỗi/cảnh báo. Migration BookingSnapshots chỉ tạo bảng Bookings, chưa được phép áp database; API booking, SePay, phân bổ khi xác nhận, UI/HTTP/browser chưa làm. Tiếp theo xây dựng tạo booking/quote snapshot/fee server trong transaction, payment/webhook idempotency và UI trước khi duyệt schema/test tích hợp.

- IN_PROGRESS: thêm BookingCreationService bước đầu: kiểm tra thông tin, lấy phí qua interface server (chưa có implementation), tính báo giá/tiền trả trước trên server, giữ xe và lưu snapshot booking trong cùng transaction Serializable. Service chưa đăng ký DI hay công bố API; chưa có idempotency tạo đơn, hạn dùng voucher/concurrency, kiểm thử SQL/HTTP, payment, delivery provider, hoặc UI; không dùng vận hành. Backend build --no-restore PASS 0 lỗi/cảnh báo. Migration BookingSnapshots chưa áp; không database/package. Tiếp theo hoàn thiện provider phí có cấu hình, idempotency/voucher và payment, kiểm thử đầy đủ rồi mới mở API.

- IN_PROGRESS: thêm DeliveryDistanceQuoteService tính phí từ khoảng cách Google Routes và bậc phí do server cung cấp, lưu snapshot khoảng cách/bậc phí; trả không có báo giá khi route hoặc chính sách không hợp lệ, không tự đặt phí. Mở rộng --google-routes-only kiểm tra phí 10.001 m, snapshot, policy lỗi và provider lỗi; PASS qua mock HTTP. Chưa nối cấu hình admin/service đặt đơn, chưa thử Google thật, chưa thay database/package hoặc bật API. File DeliveryDistanceQuoteService.cs, GoogleRoutesDistanceTests.cs. Các phần idempotency, voucher, SePay, UI và kiểm thử đầu cuối vẫn còn.

- Quyết định người dùng: chỉ tính phí giao xe lúc nhận; địa điểm trả không cộng phí. Tiếp tục triển khai, chưa bật thu tiền hoặc API đặt xe khi chưa kiểm thử.

- IN_PROGRESS 20/12: rà soát lại code mới thấy API booking, webhook SePay, trang đặt xe, danh sách đơn và danh sách giao dịch cần đối soát đã được nối; vẫn bị khóa bằng cấu hình. Voucher bị từ chối có chủ đích, chưa có xử lý đối soát, hồ sơ giấy tờ, hủy/bàn giao/thu tiền còn lại đầy đủ. OPEN-07 vẫn chặn giấy tờ và production pháp lý; chưa xác minh Google Routes hoặc SePay thật, browser/mobile hay end-to-end thật. Chưa bật nhận tiền thật.
- Được người dùng cho phép áp riêng migration và test dữ liệu giả trên sangtest: xác minh trước đó chỉ pending 20261220124842_PaymentReconciliationReason; đã áp thành công trên 127.0.0.1:1436/sangtest. Thêm chế độ runner kiểm tra chính xác host/database và danh sách migration. Lần thử EF CLI đầu thất bại do cú pháp connection name, không cập nhật database; runner áp thành công.
- Build integration PASS 0 lỗi/cảnh báo; --booking-http-security-only, --google-routes-only (mock), --booking-payment-decision-only, --booking-inventory-sangtest, --sepay-payments-sangtest và --booking-creation-sangtest PASS. Kiểm thử SQL xác minh cleanup dữ liệu giả PASS. TestServer cảnh báo không hỗ trợ giới hạn kích thước body; chưa thay thế kiểm tra với HTTP server thực.
- Sửa BookingCreationService cho phép retry đơn đã tồn tại sau thời điểm nhận xe, vẫn từ chối tạo đơn mới trong quá khứ; bổ sung test SQL cho cả hai trường hợp, PASS. File: BookingCreationService.cs, BookingCreationTests.cs, Program.cs kiểm thử và checkpoint. Không thêm package. Tiếp theo hoàn thiện voucher có giữ hạn mức đồng thời, đối soát có quyền/audit, luồng hủy/bàn giao/thu tiền và giấy tờ theo quyết định được duyệt; kiểm thử provider thật và browser trước khi bật.

### Voucher khi đặt xe
- IN_PROGRESS: biểu mẫu đặt xe cho nhập mã hoặc xem/chọn các mã từ báo giá; chọn tối đa một mã mỗi nhóm, backend kiểm tra điều kiện thực tế khi tạo đơn. Booking giữ hạn mức trong thời gian hold; hạn hết hoặc bị hủy không chiếm lượt. Thanh toán được xác minh ghi VoucherUsage một lần trong cùng transaction; mã voucher và giá được snapshot, dùng ID để không mất liên kết khi admin sửa mã. Khóa SQL cùng giao thức sửa voucher để kiểm soát đồng thời. Không thêm migration/package.
- Build integration PASS 0 lỗi/cảnh báo; SQL sangtest PASS hai đơn tranh lượt cuối, hết hạn giải phóng, thanh toán xác nhận và webhook trùng không ghi hai lần, hạn mức đã dùng chặn đơn mới; cleanup dữ liệu giả PASS. Regression SePay SQL và HTTP security PASS; frontend typecheck và lint mục tiêu PASS. TestServer cảnh báo không hỗ trợ kiểm tra giới hạn body. Chưa kiểm tra browser/mobile, nhà cung cấp SePay thật hoặc bật chức năng đặt xe; báo giá hiển thị hạn mức đã xác nhận và kiểm tra lại hạn mức thực gồm hold khi tạo đơn, nên mã có thể hết giữa lúc xem và đặt.
- File: BookingCreationService.cs, BookingVoucherReservations.cs, PublicPricingQueryService.cs, SePayPaymentService.cs, BookingCreationTests.cs, booking-form.tsx, booking.json và checkpoint. Cần kiểm thử trực quan trang đặt xe và hoàn thành các điều kiện bật booking tổng thể trước vận hành.

### Xử lý giao dịch cần đối soát
- IN_PROGRESS: thêm lịch sử đối soát append-only với Admin, CSRF, khóa đồng thời, phiên bản theo giao dịch và request ID chống ghi trùng; ghi tiến độ/đã xử lý/mở lại kèm người thực hiện, thời gian và nội dung. Giao diện quản trị xem lịch sử và ghi xử lý; không tự xác nhận thanh toán, hoàn tiền hay thay đổi booking. Thêm migration 20261220135630_PaymentReconciliationHistory chỉ tạo bảng lịch sử; chưa áp database, đã yêu cầu người dùng cho phép áp riêng trên sangtest và test dữ liệu giả.
- API/integration build PASS, EF model khớp migration sau build, admin typecheck/lint PASS, booking HTTP security regression PASS. Đã chuẩn bị test HTTP/SQL gồm quyền, CSRF, đồng thời, idempotency và giữ nguyên giao dịch tài chính; chưa chạy vì migration chưa áp. Chưa test browser/mobile hoặc SePay thật. Không thêm package.
- File: PaymentReconciliationEvent.cs, PaymentReconciliationService.cs, SangRentalDbContext.cs, DependencyInjection.cs, SePayWebhookEndpoints.cs, migration/designer/snapshot, payment-reconciliations.tsx, PaymentReconciliationTests.cs, Program.cs và checkpoint. Tiếp theo sau khi được phép: áp migration trên sangtest, chạy test và xác minh cleanup, xử lý lỗi; kiểm tra browser khi có phiên admin phù hợp.
- Người dùng đã cho phép áp riêng migration và test dữ liệu giả trên sangtest; runner xác minh đúng máy chủ/database và chỉ migration 20261220135630_PaymentReconciliationHistory pending, áp thành công. HTTP/SQL PASS: anonymous/Staff bị chặn, CSRF, hai ghi đồng thời chỉ một thành công, replay, request ID sai nội dung, danh sách/lịch sử, trạng thái tiếp theo, audit append-only và giao dịch gốc không đổi; cleanup fixture giả PASS. Booking HTTP security regression PASS. Chưa kiểm thử trực quan browser/mobile hoặc môi trường production; thao tác chỉ ghi lịch sử nghiệp vụ, không thực hiện phân bổ tiền, xác nhận thủ công hay hoàn tiền. Trạng thái IN_PROGRESS chờ xác minh giao diện và các chức năng tài chính riêng theo đặc tả.

### Giấy tờ khách và bàn giao
- BLOCKED: OPEN-07 chưa chốt retention/cơ sở pháp lý/quyền riêng tư; chưa có luồng xác thực khách gắn với đơn và chưa có module bàn giao. Đã hỏi người dùng về chính sách được phê duyệt và phương án xác thực; không mở thu thập giấy tờ thật hoặc tự chọn thời hạn lưu. Quyết định yêu cầu giữ nguyên raw bytes/metadata, mã hóa private và audit mọi truy cập; primitives hiện có chưa thay thế authorization/audit hoặc quy trình bàn giao.
- Bổ sung kiểm thử sửa dữ liệu mã hóa bị từ chối và khôi phục đúng byte gốc cho bốn mục đích tài liệu riêng tư trong MediaTests.cs; runner --media-only PASS 57 kiểm tra không SQL. Build thành công 0 lỗi, 3 cảnh báo sao chép phải thử lại. Không thêm package/migration, không thay database và không thu thập giấy tờ. Tiếp theo sau khi xác định chính sách và xác thực: khóa hợp đồng API, triển khai upload/download private có xác thực/phân quyền/audit/idempotency, liên kết và kiểm tra giấy tờ khi bàn giao, rồi kiểm thử bảo mật và vòng đời.

### Tiếp tục đặt xe — chờ quyết định chính sách
- IN_PROGRESS: đã rà soát checkpoint, đặc tả và quyết định ưu tiên; đã hỏi chính sách giấy tờ/retention và xác thực khách, điều kiện hủy/hoàn. Chờ câu trả lời trước khi triển khai các phần phụ thuộc; không thu thập giấy tờ hoặc tự đặt tỷ lệ hoàn.
- Quyết định 18/11/2026 hoãn tra cứu trạng thái khách, gia hạn/thay xe, tranh chấp/hoàn tiền và ngoại tuyến đến sau chức năng chính; cần đối chiếu với phạm vi người dùng chốt. Chưa thay code, database hoặc chạy kiểm thử trong lượt rà soát này.
- Tiếp theo: ghi nhận quyết định người dùng, xác định phạm vi ưu tiên, triển khai và kiểm thử các luồng được chốt; giữ booking/thanh toán khóa cho đến khi đủ điều kiện xác minh.
- Quyết định người dùng: chỉ xóa bản sao giấy tờ khách (CCCD, GPLX, hộ chiếu và bản sao liên quan) sau 60 ngày kể từ ngày hợp đồng thực sự kết thúc; lịch sử booking, giao dịch và chứng từ bắt buộc giữ. Chưa xác định cơ chế ghi nhận kết thúc hợp đồng, thực thi/xác minh xóa, căn cứ pháp lý, nơi lưu hoặc xác thực khách; chưa triển khai xóa hay thu thập giấy tờ. Chờ quyết định xác thực khách và hủy/hoàn.
- Người dùng chọn xác thực khách bằng tài khoản đăng nhập hoặc Google; hủy và hoàn tiền tạm xử lý thủ công, không tự tính mức hoàn. Đã hỏi có bắt buộc đăng nhập trước khi đặt, phương thức tài khoản thường và liên kết đơn cũ an toàn. Hiện booking tạo ẩn danh, chưa gắn tài khoản; chưa thấy hệ thống đăng ký khách/Google. Các quyết định này chưa giải quyết các mục OPEN-07 khác hoặc xác minh provider.
- Người dùng chốt: booking ẩn danh phải nhập email; đăng ký tài khoản khách có email, mật khẩu và xác nhận email qua liên kết gửi mail; đăng nhập bằng username/mật khẩu hoặc Google. Sau đăng nhập, tìm lịch sử theo email và số điện thoại cùng khớp tài khoản. Email phải được xác nhận trước khi sử dụng liên kết; email/số điện thoại trong booking ẩn danh chưa được xác minh tại thời điểm đặt, không coi khớp chuỗi là bằng chứng số điện thoại đã xác thực. Hiện chỉ có Admin Identity, chưa có customer identity/outbox/Google hoặc email trong booking; chưa triển khai. Cần khóa hợp đồng, bảo vệ ghép tài khoản/đơn và kiểm thử authorization, concurrency, idempotency; cấu hình provider thực phải được xác minh trước sử dụng.
- Người dùng xác nhận không cần OTP hoặc xác minh số điện thoại; dự kiến tìm đơn theo email tài khoản đã xác nhận và số điện thoại cùng khớp. Không tự nhận số điện thoại đã được xác minh; điều kiện này không chứng minh quyền sở hữu số điện thoại và có rủi ro lộ lịch sử khi dữ liệu đặt ẩn danh bị nhập sai/giả. Chưa triển khai lịch sử, email booking hay xác thực khách. Cần thiết kế giới hạn thông tin và kiểm thử phân quyền trước khi mở.

### Email đặt xe — tiếp tục chức năng đặt xe
- IN_PROGRESS: form đặt xe bắt buộc nhập email; API/service kiểm tra email, lưu vào Booking và đưa vào fingerprint để từ chối replay thay đổi email. Migration 20261220220000_BookingEmail thêm cột nullable để giữ nguyên booking cũ; đơn cũ không có email nên không tự ghép lịch sử. Chưa triển khai tài khoản khách, xác nhận email, Google, liên kết lịch sử, hủy/bàn giao/thu tiền hoặc xóa giấy tờ.
- Người dùng cho phép áp riêng migration trên 127.0.0.1:1436/sangtest và kiểm thử dữ liệu giả. Kiểm tra đúng host và duy nhất migration pending, áp thành công; --booking-creation-sangtest PASS gồm lưu email, email sai, replay thay email, đồng thời và cleanup fixture PASS. --booking-http-security-only PASS gồm email rỗng/sai trước SQL; TestServer không xác minh được giới hạn kích thước body. Integration build PASS không cảnh báo; frontend typecheck và lint form PASS. Chưa test browser/mobile hay provider thật, chưa restart API, không package mới.
- File: Booking.cs, BookingCreationService.cs, BookingEndpoints.cs, SangRentalDbContext.cs, migration BookingEmail/designer/snapshot, booking-form.tsx, booking.json, BookingCreationTests.cs, BookingHttpSecurityTests.cs, Program.cs kiểm thử. Tiếp theo triển khai customer Identity tách quyền admin, xác nhận email qua Brevo outbox, OAuth Google và lịch sử có kiểm tra quyền; chuẩn bị schema và kiểm thử; provider thật và pháp lý OPEN-07 còn chưa xác minh. Lưu ý client cũ gửi lại request không có email sẽ bị từ chối sau khi API mới được bật.

### Email liên hệ trong quản trị booking
- IN_PROGRESS: API danh sách booking AdminAccess trả email đã lưu; giao diện quản trị hiển thị email khi có, vẫn hỗ trợ đơn cũ không có email. Không thay đổi trạng thái booking, package hay database. File: BookingEndpoints.cs, booking-list.tsx, BookingCreationTests.cs.
- Build integration PASS 0 cảnh báo/lỗi; kiểm thử SQL/HTTP sangtest PASS gồm Admin xem email, tạo booking và cleanup fixture giả; --booking-http-security-only PASS kiểm tra ẩn danh/Staff bị từ chối; admin typecheck và lint mục tiêu PASS. TestServer không kiểm tra giới hạn body thực; chưa xem browser hoặc khởi động lại API.
- Người dùng cho biết chưa có Brevo và Google OAuth Client. Không gửi email hoặc đăng nhập Google thật; vẫn cần triển khai customer identity, outbox, Google OAuth, lịch sử, hoàn thiện hủy/bàn giao và kiểm thử. Không coi thiếu provider là lý do bỏ các phần độc lập; không bật nhận tiền thật.

### Cấu hình Brevo trong quản trị
- IN_PROGRESS: người dùng yêu cầu thêm chỗ nhập Brevo API key trong cài đặt hệ thống. Đã rà soát: SystemSettings hiện trả toàn bộ entity cho Admin, không phù hợp chứa secret; dự án yêu cầu user-secrets/environment/secret manager và chưa có Brevo adapter hay outbox. Đã hỏi cần Development hay cả môi trường vận hành để chọn nơi lưu secret phù hợp; không lưu key vào database, log, checkpoint hoặc giao diện public. Chưa sửa code, chưa chạy test. Tiếp theo xác định nơi lưu được phép, thiết kế API chỉ ghi/hiển thị trạng thái với quyền Admin/CSRF/audit/concurrency, sau đó triển khai và kiểm thử; gửi email còn cần provider/outbox.
- Người dùng chọn trước mắt chỉ dùng trên máy phát triển, lưu theo user-secrets. Đã xác định API và Admin dùng UserSecretsId SangRental-Api-development chung với cấu hình SQL hiện có; mọi thao tác ghi phải giữ nguyên các secret khác, chống ghi đè đồng thời và không lộ key. Chưa có secret store có API ghi an toàn; chưa triển khai UI/API hay gửi email. Tiếp theo xây dựng và kiểm thử cơ chế ghi an toàn vào user-secrets, quyền Admin/HTTPS/CSRF/audit và trạng thái chỉ đọc, rồi nối Brevo qua outbox.
- IN_PROGRESS: đã thêm ô Brevo key cho Development trong system-settings.tsx và API GET trạng thái/PUT key chỉ Admin, HTTPS/CSRF cho PUT; không trả key về client. Key lưu trong user-secrets ID riêng SangRental-Brevo-development, tách SQL secrets; optimistic version, khóa file giữa process, từ chối file có dữ liệu lạ; audit ghi yêu cầu thay key không chứa secret. Key chưa được sử dụng để gửi mail; chưa triển khai Brevo adapter/outbox/đăng ký khách. Không áp database hay restart API, không thêm package.
- Build integration PASS không cảnh báo; --brevo-secret-store-only PASS với file giả: cập nhật đồng thời, stale, chặn file lạ, chặn production; --booking-http-security-only PASS gồm ẩn danh/Staff từ chối, Admin xem trạng thái không lộ key và PUT thiếu CSRF bị chặn. Admin typecheck và lint mục tiêu PASS. Chưa kiểm thử API ghi có đăng nhập và CSRF với database thật, audit, chạy browser, key thực hoặc gửi email; TestServer không hỗ trợ kiểm tra giới hạn body. Chưa xác nhận cơ chế phân quyền filesystem user-secrets ngoài mặc định nền tảng; không dùng production. Tiếp theo test API ghi với fixture và user-secrets giả, thiết kế outbox/worker và Brevo adapter, xác thực sender/domain, test email thật được người dùng cho phép.

### Brevo adapter / outbox / email tài khoản khách
- IN_PROGRESS: đã thêm BrevoEmailSender gửi transactional email qua HTTPS API với sender cấu hình, key Development từ user-secrets riêng, production từ cấu hình bí mật, idempotency UUID theo message; không tự gửi hoặc đăng ký worker. Adapter phân biệt Accepted (provider trả 201 và message ID), Rejected, Retryable, Unknown và NotConfigured; Accepted không khẳng định email đã tới hộp thư. Phản hồi 400/409 và 5xx, lỗi mạng, phản hồi thành công thiếu message ID được coi Unknown; không tự retry. Không lưu hay log key/nội dung thư. Chỉ code adapter, chưa có outbox hoặc tài khoản khách.
- Integration build --no-restore PASS 0 cảnh báo/lỗi; --brevo-adapter-only PASS mock HTTP xác minh endpoint, key giả, UUID, 201, 429, 401, 500, 400, response thiếu ID và email sai; --brevo-secret-store-only PASS. Chưa gọi Brevo thật, chưa cấu hình/kiểm chứng sender/domain, chưa test outbox/đăng ký/SQL/concurrency/browser. Không migration/package/database.
- Brevo docs mô tả idempotency có TTL hữu hạn; tài liệu batch hiện nêu 30 phút, changelog cũ nêu 15 phút, chưa xác minh áp dụng thực tế cho request của dự án. Không dựa TTL này để khẳng định exactly-once. Tiếp theo thiết kế và triển khai transactional outbox với claim/lease, retry có giới hạn, trạng thái unknown/reconciliation, bảo vệ nội dung liên kết xác minh; tạo customer identity tách Admin, đăng ký/xác nhận và kiểm thử SQL/HTTP/security trước bật.
- File: BrevoEmailSender.cs, DependencyInjection.cs, BrevoEmailSenderTests.cs, Program.cs và checkpoint.

### Outbox thông báo và đối soát
- IN_PROGRESS: thêm NotificationOutbox với payload mã hóa Data Protection, trạng thái Pending/Sending/Accepted/Rejected/Unknown, lease và rowversion; service sử dụng SQL application lock/transaction Serializable, mỗi lần chỉ một worker nhận, retry có backoff và giới hạn với 429/chưa cấu hình, kết quả không rõ hoặc lease hết hạn chuyển Unknown, không gửi lại tự động. Worker được thêm nhưng mặc định tắt (Notifications:OutboxEnabled). API Admin liệt kê thư Unknown và ghi kết quả đối soát có lý do, version, request ID chống ghi trùng và audit; không trả nội dung thư. Không triển khai UI đối soát hoặc nối booking/tài khoản, không bật worker.
- Người dùng cho phép riêng migration 20261220230000_NotificationOutbox trên 127.0.0.1:1436/sangtest và test dữ liệu giả; xác minh chỉ migration này pending, áp thành công. SQL test PASS: worker đồng thời, payload mã hóa, 429/backoff, kết quả Unknown không retry, lease hết hạn, hai đối soát đồng thời, replay và request ID khác nội dung; cleanup bản ghi/audit giả PASS. HTTP security PASS chặn ẩn danh/Staff và thiếu CSRF; TestServer không xác minh giới hạn body. Build PASS 0 lỗi/cảnh báo; EF model khớp migration. Chưa test HTTP đối soát có đăng nhập/CSRF thật, worker chạy nền thực, lỗi crash/restart, provider thật, browser hoặc end-to-end.
- Chưa triển khai customer identity, đăng ký, xác nhận email, đăng nhập Google hoặc kết nối outbox vào tài khoản; không coi yêu cầu đã hoàn tất. Identity hiện dùng AdminUser và cookie Admin trong cùng DbContext, cần thiết kế customer identity/cookie độc lập mà không cấp quyền quản trị và kiểm thử authorization, concurrency, idempotency. Chưa bật gửi thư. File: NotificationOutbox.cs, NotificationOutboxService.cs, NotificationOutboxWorker.cs, NotificationEndpoints.cs, migration/designer/snapshot, DependencyInjection.cs, Program.cs API/tests, NotificationOutboxTests.cs, BookingHttpSecurityTests.cs. Không thêm package.


### C?u h?nh Brevo v? g?i th? th?
- IN_PROGRESS: th?m c?u h?nh email/t?n ng??i g?i c?ng key trong user-secrets Development, API Admin/CSRF, giao di?n nh?p v? g?i th? th? qua NotificationOutbox; m?i l?n g?i th? ???c audit, gi?i h?n t?n su?t v? d?ng request ID. G?i th? x? l? ngay m?t th?; worker chung v?n m?c ??nh t?t, n?n tr?ng th?i Pending kh?ng t? ti?n tri?n khi worker t?t. Kh?ng k?t n?i c?c s? ki?n booking ho?c t?i kho?n.
- Ki?m th?: build integration PASS 0 c?nh b?o/l?i; Brevo adapter mock, secret store v? HTTP security PASS; admin TypeScript v? ESLint m?c ti?u PASS. Ch?a ki?m th? SQL/HTTP ??u-cu?i cho endpoint m?i, browser, API Brevo th?t ho?c th? ??n h?p nh?n; TestServer kh?ng h? tr? ki?m tra gi?i h?n body. Kh?ng ?p migration, kh?ng s?a database, kh?ng g?i email th?t, kh?ng th?m package.
- File: DevelopmentBrevoSecretStore.cs, BrevoEmailSender.cs, SystemSettingsEndpoints.cs, Program.cs API, system-settings.tsx, BrevoSecretStoreTests.cs, BookingHttpSecurityTests.cs v? checkpoint. B??c ti?p theo: ki?m th? endpoint v?i database test v? Brevo gi? l?p, ki?m tra browser; c?u h?nh sender ?? x?c minh v? key th?t r?i g?i th? ??n h?p th? ???c ph?p.

### Brevo visibility - 2026-12-21
- API process on port 7261 is running .tmp-logo-api-run/SangRental.Api.dll built 12:48 on 20/12; both Brevo endpoints return 404 while system settings returns 401 without authentication. The newer Debug API binary was built 23:51 on 20/12. Existing API was not restarted because its database environment is unknown; restart the updated API with the same approved connection configuration, then verify.
- IN_PROGRESS: fixed hidden Brevo card on API failure and repaired Vietnamese text. TypeScript and ESLint PASS. Browser, running API version and real email remain unverified. Next: run updated API in Development and check admin page.

### Tiếp tục chức năng đặt xe
- IN_PROGRESS: người dùng báo đã gửi được email thử qua Brevo; chưa tự xác minh log hoặc hộp thư. Đã đối chiếu checkpoint và code: tài khoản khách, xác nhận email, đăng nhập Google và liên kết lịch sử đơn chưa triển khai; booking và thanh toán chưa đủ điều kiện mở vận hành. Chưa sửa code hoặc chạy kiểm thử trong lượt rà soát này.
- Tiếp theo: thiết kế và triển khai customer identity tách quyền Admin, xác nhận email qua outbox, kiểm thử bảo mật và đồng thời; sau đó kết nối Google và lịch sử đơn theo các quyết định đã ghi. Không tự áp migration hoặc bật thanh toán thật.
- IN_PROGRESS: tạo CustomerUser và CustomerIdentityDbContext riêng, ánh xạ bảng sang schema customer_identity, không có bảng role và đặt unique index email chuẩn hóa. Chưa đăng ký context, tạo migration, API, cookie, email hay giao diện; chưa dùng vận hành. Không thêm package hay cập nhật database.
- Build Infrastructure --no-restore thất bại MSB3491 do không có quyền ghi file trung gian trong backend/SangRental.Domain/obj/Debug/net10.0; chưa xác minh biên dịch hoặc chạy kiểm thử. dotnet ef hiện báo cần tool restore; chưa restore. Tiếp theo xử lý quyền build an toàn, tạo migration, nối Identity/cookie riêng và kiểm thử bảo mật trước khi nối xác nhận email.
- Đã build Infrastructure thành công 0 lỗi/cảnh báo trong bản sao cô lập tại artifacts/customer-identity-isolated: sao chép source và obj hiện có, build --no-restore. Build gốc vẫn bị từ chối ghi obj; restore cô lập bị từ chối đọc NuGet.Config người dùng. Chưa chạy kiểm thử, chưa có migration hoặc chức năng đăng ký; cần tiếp tục triển khai và kiểm thử trước khi dùng.
- IN_PROGRESS: thêm design-time factory và migration EF CustomerIdentityInitial cho CustomerIdentityDbContext, schema customer_identity, không áp database. Build API cô lập PASS 0 lỗi/cảnh báo; EF has-pending-model-changes sau build PASS. Lệnh kiểm tra đầu chạy trước khi build migration báo có thay đổi; build lại rồi kiểm tra PASS. Chưa đăng ký context hoặc API/cookie, chưa có đăng ký, gửi xác nhận, Google hay kiểm thử SQL/HTTP/security. Tiếp theo nối context và tài khoản khách với giao dịch outbox an toàn, kiểm thử trước khi đề nghị áp migration.
- IN_PROGRESS: thêm CustomerRegistrationService chưa đăng ký hoặc public: tạo user và bản ghi outbox chứa thư mã hóa trong cùng transaction; tạo và kiểm tra token xác nhận email bằng Identity. Build API cô lập PASS 0 lỗi/cảnh báo; EF sinh SQL migration thành công và kiểm tra sơ bộ chỉ tạo schema/tables customer_identity cùng unique indexes. Chưa test SQL, rollback, concurrency, quyền, token/replay hay gửi mail; không coi service sẵn sàng sử dụng. Không áp migration/database, không thêm package. Cần thiết kế DI Identity tách tùy chọn/token provider Admin, cấu hình URL xác nhận tin cậy, cookie/CSRF, giới hạn tốc độ và triển khai API/UI; sau đó kiểm thử SQL và security trước khi bật.
- IN_PROGRESS: thêm CustomerIdentityServices tách UserManager options, provider xác nhận email, cookie và authorization scheme khách; kiểm tra trạng thái email, lockout và security stamp khi xác thực cookie. Chưa gọi đăng ký DI nên không thay đổi runtime. Build API cô lập PASS 0 lỗi/cảnh báo sau sửa lỗi biên dịch Options bị che khuất. Chưa kiểm thử DI runtime, xác thực cookie/token, admin regression hoặc SQL; cần kiểm thử và hoàn thiện API/UI, đăng nhập và hạn chế lạm dụng trước khi bật. Không áp migration hoặc thay database.
