## Kiểm tra lỗi lưu đánh giá — 25/12/2026

- Trạng thái: BLOCKED chờ đăng nhập lại để kiểm tra kết quả lần lưu của người dùng. Đã kiểm tra nút tải lại danh sách qua browser: API trả HTTP 401; trang vẫn giữ nội dung và ảnh người dùng chọn. API công khai vẫn trả HTTP 200.
- Thông báo hiện tại gộp nhiều lỗi nên không nêu rõ phiên đăng nhập không còn hợp lệ; không xác định được trạng thái của lần POST trước đó từ dữ liệu đã quan sát. Chưa gửi lại nội dung khách hàng, chưa sửa code hoặc database; không thêm package.
- Bước tiếp theo: người dùng đăng nhập lại trong tab khác, giữ tab biểu mẫu, tải lại danh sách và kiểm tra đánh giá trước khi thử lưu. Có thể cải thiện thông báo 401 sau khi nội dung đang nhập đã được bảo toàn.

## Khôi phục lưới ảnh khách hàng — 25/12/2026

- Trạng thái: COMPLETED. Khôi phục cách căn đáy và khoảng cách ban đầu của lưới album khách hàng theo yêu cầu; giữ nguyên dữ liệu ảnh và các thay đổi khác.
- File: frontend/src/components/home/customer-album.tsx và checkpoint. Không thêm package.
- Kiểm thử: ESLint mục tiêu PASS; chưa kiểm tra trực quan trên trình duyệt. Không còn bước bắt buộc.

## Công bố đánh giá ngay khi lưu — 25/12/2026

- Trạng thái: COMPLETED. Đánh giá mới được tạo ở trạng thái công bố trong cùng transaction lưu và ghi audit tạo/công bố; trang chủ hiển thị tối đa 5 đánh giá mới nhất. Các đánh giá cũ đang ẩn giữ nguyên trạng thái.
- Giao diện đổi nút thành “Lưu đánh giá”, thông báo thành công đúng trạng thái và nêu rõ nếu ảnh tải lên chưa xác minh được; vẫn có thể ẩn hoặc công bố lại đánh giá cũ. Không migration hoặc package mới.
- File: backend/SangRental.Api/CustomerReviewEndpoints.cs; admin/sangrental-admin/components/customer-reviews.tsx; tests/SangRental.Identity.Integration/CustomerReviewTests.cs; checkpoint.
- Kiểm thử: build API/integration, ESLint và TypeScript admin PASS; HTTP/SQL sangtest PASS cho công bố ngay, audit, ảnh, ẩn/công bố lại, quyền, CSRF, validation và phiên bản cũ; fixture giả còn 0. API cục bộ đã khởi động lại và trả HTTP 200; browser xác nhận nút “Lưu đánh giá”. Chưa kiểm tra gửi một đánh giá thực qua browser để tránh tạo dữ liệu khách hàng giả trong danh sách.
- Không còn bước bắt buộc.

## Bỏ hai trường xác minh đánh giá — 25/12/2026

- Trạng thái: COMPLETED. Người dùng đã yêu cầu rõ bỏ cả điều kiện nguồn xác minh và xác nhận, thay thế yêu cầu trước trong đặc tả cho chức năng này.
- Đã bỏ hai trường khỏi form, nguồn khỏi danh sách và xác nhận tính xác thực khi công bố; API cho phép tạo và công bố không có hai thông tin. Giữ dữ liệu nguồn cũ, validation nội dung/điểm, quyền, CSRF, kiểm tra phiên bản và audit; không migration hay thêm package.
- File: admin/sangrental-admin/components/customer-reviews.tsx; backend/SangRental.Api/CustomerReviewEndpoints.cs; tests/SangRental.Identity.Integration/CustomerReviewTests.cs, Program.cs; checkpoint.
- Kiểm thử: build API/integration, ESLint và TypeScript admin PASS; HTTP/SQL sangtest PASS cho tạo/công bố không cần trường, validation, quyền, CSRF, ảnh và concurrency; dữ liệu giả còn 0. API phát triển đã khởi động lại, endpoint trả HTTP 200. Kiểm tra trang admin trên browser thấy chỉ còn tên, điểm, nội dung, ảnh và nút lưu.
- Không còn bước bắt buộc. Tab cũ của người dùng có nội dung chưa lưu nên đã giữ nguyên; nếu trang chưa cập nhật, sao chép nội dung trước khi tải lại.

## Đổi nhãn nút trang chủ — 25/12/2026

- Trạng thái: COMPLETED. Đã đổi nhãn nút thành “Xem các xe” trong frontend/src/messages/home-hero.json; liên kết giữ nguyên. Không thêm package.
- Kiểm tra: xác nhận JSON hợp lệ và giá trị nhãn; chưa kiểm tra trực quan trên trình duyệt. Không còn bước bắt buộc.

## Responsive trang chủ mobile và tablet — 25/12/2026

- Trạng thái: COMPLETED. Mục tiêu: chỉnh trang chủ theo bố cục mobile.html, tránh tràn và vỡ nút từ 320px đến tablet.
- Đã làm: menu thu gọn mobile/tablet; điều chỉnh hero, nút và form tính giá; thẻ xe một cột trên điện thoại, lưới phù hợp tablet, nút đủ kích thước; điều chỉnh ưu đãi, danh mục, album, đánh giá và tư vấn/liên hệ; sửa chữ tiếng Việt bị lỗi trong nhãn album; giữ nguyên dữ liệu và luồng nghiệp vụ.
- File: frontend/src/app/page.tsx; frontend/src/components/home/home-mobile.css, home-header.tsx, home-hero.tsx, home-fleet.tsx, home-offers.tsx, home-contact.tsx, customer-reviews.tsx, customer-album.tsx; frontend/src/components/catalog/catalog-card.tsx, inquiry-link.tsx, inquiry-form.tsx; frontend/src/messages/album.json; checkpoint. Không thêm package.
- Kiểm thử: ESLint mục tiêu, TypeScript và production build frontend PASS. Kiểm tra trực quan Chrome responsive tại 320, 375, 390, 640, 768 và 1024px; kiểm tra menu đóng/mở, chọn loại xe, thẻ xe, form và album. Chưa kiểm tra trên thiết bị vật lý hoặc trình duyệt khác.
- Không còn bước bắt buộc; có thể kiểm tra thêm trên thiết bị thật khi có sẵn.

## Ảnh đại diện đánh giá khách hàng — 25/12/2026

- Trạng thái: COMPLETED. Mục tiêu: cho phép thêm, thay ảnh đại diện đánh giá và hiển thị ảnh đã công bố trên trang chủ.
- Đã triển khai: chọn ảnh khi tạo nháp, tải hoặc thay ảnh cho đánh giá có sẵn; xử lý ảnh bằng dịch vụ media, kiểm quyền, CSRF, phiên bản và audit; chỉ công khai ảnh của đánh giá đã công bố. Đã áp dụng migration hai cột nullable vào sangtest theo cho phép của người dùng.
- File: admin/sangrental-admin/components/customer-reviews.tsx; frontend/src/components/home/customer-reviews.tsx, frontend/src/lib/catalog/api.ts, frontend/src/app/media/customer-review/[id]/route.ts; backend/SangRental.Api/CustomerReviewEndpoints.cs, backend/SangRental.Domain/CatalogFleet/CustomerReview.cs, backend/SangRental.Infrastructure/Persistence/SangRentalDbContext.cs và Migrations/SangRentalDbContextModelSnapshot.cs, Migrations/20261227000000_CustomerReviewAvatar.cs; checkpoint. Không thêm package.
- Kiểm thử: build API và integration thành công; ESLint mục tiêu và TypeScript admin/frontend thành công. HTTP/SQL sangtest PASS: quyền, CSRF, ảnh không hợp lệ, tải ảnh, phiên bản cũ, ảnh nháp, công bố và ẩn; fixture giả còn 0. Đã khởi động lại API phát triển, cổng 7261 lắng nghe và API đánh giá trả HTTP 200. Chưa kiểm tra trực quan trên browser do công cụ không truy cập được browser.
- File kiểm thử bổ sung: tests/SangRental.Identity.Integration/Program.cs và CustomerReviewTests.cs. Không cập nhật database khác; không còn bước bắt buộc trong phạm vi sangtest.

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
- IN_PROGRESS: đã đăng ký DI khách và thêm endpoint register/confirm/login/logout/session sau cờ CustomerIdentity:Enabled mặc định tắt; login kiểm tra mật khẩu, xác nhận email, lockout và cookie tách Admin; logout đổi security stamp. Thêm kiểm thử DI tách options/scheme PASS và HTTP không SQL PASS: mặc định tắt, phiên ẩn danh bị chặn, thiếu CSRF bị chặn; regression booking/webhook HTTP PASS. TestServer không hỗ trợ kiểm tra body size thực. Build integration cô lập PASS 0 lỗi/cảnh báo. Chưa áp migration hay test SQL, concurrency, idempotency, token/replay, cookie thực, browser, Google hoặc provider; chưa có UI/lịch sử/ghép booking; không bật tính năng. Cần xử lý chống lộ thông tin và giới hạn quyền lịch sử đơn ẩn danh trước khi triển khai lịch sử.
- IN_PROGRESS: thêm UI đăng ký/đăng nhập/xác nhận email và proxy API cùng origin có kiểm tra origin HTTPS, giới hạn body, cookie allowlist và CSRF; mặc định tắt qua CUSTOMER_IDENTITY_UI_ENABLED. Sửa trường hợp hai đăng ký đồng thời gặp unique constraint để không công khai tài khoản trùng. Frontend typecheck và ESLint mục tiêu PASS; build backend integration cô lập PASS 0 lỗi/cảnh báo. Chưa test browser, proxy/cookie thực, SQL, token, concurrency và chưa có lịch sử/ghép đơn; không bật tính năng. Đã đề nghị người dùng cho phép áp migration CustomerIdentityInitial và test dữ liệu giả trên 127.0.0.1:1436/sangtest; chờ trả lời trước khi ghi database.
- Kiểm thử node frontend/tests/customer-proxy.test.mjs PASS cờ tắt, origin sai, giới hạn kích thước, route và lọc cookie; typecheck và ESLint mục tiêu PASS sau chỉnh proxy. Chưa kiểm thử browser/cookie/TLS thực hoặc proxy end-to-end.
- IN_PROGRESS: người dùng cho phép áp riêng CustomerIdentityInitial và test dữ liệu giả trên 127.0.0.1:1436/sangtest. Kiểm tra đúng endpoint, database và duy nhất migration này pending; áp thành công. SQL test PASS hai yêu cầu đăng ký đồng thời, outbox mã hóa, từ chối token sai và replay, chặn đăng nhập chưa xác nhận, login, cookie khách không cấp quyền Admin, logout thu hồi cookie; dọn fixture giả PASS. Giữ SQL application lock outbox khi test để không gửi thư. Sửa xác nhận email chạy trong transaction và đổi security stamp nhằm từ chối token replay. Hai lần thử cookie đầu thất bại do test dùng chung DI scope cho nhiều request; đổi sang scope riêng và PASS. Build integration cô lập PASS 0 lỗi/cảnh báo. Chưa test HTTP/browser/proxy/TLS đầu cuối, gửi xác nhận thật, lockout đồng thời, Google, gắn đơn/lịch sử, booking/payment toàn luồng; tính năng vẫn tắt. Không áp migration khác.
- IN_PROGRESS: thêm CustomerId nullable cho Booking, gắn từ cookie khách đã xác thực kèm CSRF, ràng buộc fingerprint với chủ tài khoản; API và giao diện lịch sử chỉ hiển thị đơn gắn ID đó. Đơn ẩn danh cũ chưa ghép theo email/điện thoại vì chưa xác minh được quyền sở hữu. Thêm migration 20261221020635_BookingCustomerOwnership gồm cột nullable, index và FK sang customer_identity.Users; Down xóa cột, không chạy Down. Kiểm tra chỉ đọc đã xác nhận đúng sangtest và duy nhất migration này pending; đã hỏi riêng quyền áp và test fixture booking giả, chờ trả lời. Không khởi động lại API bằng code mới trước khi migration được áp vì query Booking cần cột mới.
- Build integration cô lập PASS 0 lỗi/cảnh báo; EF model khớp snapshot; frontend typecheck, ESLint mục tiêu, proxy node test PASS; booking/webhook HTTP security không SQL PASS, TestServer không xác minh giới hạn body. Đã chuẩn bị SQL test cho retry đổi chủ, hai tài khoản, chặn CSRF và lịch sử cách ly nhưng chưa chạy do migration chưa áp. Chưa test browser/HTTPS thực, SePay thật, tài khoản Google hoặc ghép đơn cũ; không bật booking/identity.
- IN_PROGRESS: người dùng cho phép áp riêng BookingCustomerOwnership lên 127.0.0.1:1436/sangtest và yêu cầu xóa dữ liệu giả sau test. Đã kiểm tra đúng endpoint/database và duy nhất migration đó pending, áp thành công. --booking-creation-sangtest PASS: tạo/giữ xe đồng thời, retry đổi chủ, CSRF, quyền lịch sử hai tài khoản và đơn ẩn danh, thanh toán/webhook giả, voucher và idempotency. Test xác minh xóa fixture booking, xe, giá, voucher, thanh toán và hai tài khoản giả PASS. TestServer cảnh báo không kiểm tra giới hạn body thực. Chưa xác minh browser/HTTPS thật, nhà cung cấp SePay/Google thật, ghép đơn cũ hoặc bật chức năng.
- IN_PROGRESS: kiểm thử Chromium qua HTTPS cục bộ với Next/proxy thật và API hoàn toàn giả PASS: đăng ký, xác nhận, login, đặt xe, lịch sử, mobile, logout và xóa cookie; không truy cập DB/provider. Phát hiện token trong query bị ghi log Next; chuyển liên kết xác nhận sang fragment, client xóa fragment sau khi đọc. Đã sửa lỗi React Strict Mode trong kiểm thử đầu, chạy lại browser PASS và xác minh access log không chứa token. Thêm UI đăng xuất. SQL customer registration sangtest PASS sau sửa fragment và cleanup fixture PASS; frontend typecheck/ESLint mục tiêu và proxy unit PASS; build integration cô lập PASS 0 lỗi/cảnh báo. Dừng proxy/mock/Next tạm và xóa thư mục test cùng CA tạm, không cài chứng chỉ vào hệ thống. Chưa kiểm thử browser với API/DB thật, Brevo xác nhận tài khoản thật, SePay thật, Google hoặc ghép đơn ẩn danh; các cờ vẫn tắt.

### Chuẩn bị kiểm thử đặt xe từ trang chủ
- IN_PROGRESS: chạy lại binary integration cô lập với --booking-creation-sangtest trên database thử đã được phép: PASS, xác minh dọn fixture giả PASS. Lần chạy sandbox đầu thất bại do không truy cập được cấu hình kết nối; chạy có quyền truy cập cấu hình thành công. TestServer không kiểm tra giới hạn body HTTP thực.
- Đã xác minh trang chủ chỉ bật nút khi BOOKING_UI_ENABLED=true; API tạo đơn yêu cầu bật booking, webhook và cấu hình tài khoản SePay, đồng thời trả URL QR. Chưa bật các cờ hoặc tạo phiên bản thử có thể nhầm với tài khoản thanh toán thật. Chưa có URL thử tương tác và chưa kiểm tra browser với backend/database thật. Tiếp theo cần dựng môi trường thử cô lập, dữ liệu giả và cấu hình thanh toán giả có nhận diện rõ, kiểm thử từ trang chủ đến backend và dọn dữ liệu theo phạm vi được duyệt.

### Đường hầm SePay tạm thời
- IN_PROGRESS: người dùng yêu cầu đường hầm HTTPS tới backend đang chạy. Tải cloudflared chính thức vào artifacts, chữ ký Authenticode hợp lệ; chạy Cloudflare Quick Tunnel và Caddy chỉ chuyển tiếp POST /api/payments/webhooks/sepay tới 127.0.0.1:7261. URL tạm https://read-enhancement-sim-pork.trycloudflare.com/api/payments/webhooks/sepay; kiểm tra công khai đường dẫn khác 404, webhook 503 do backend chưa cấu hình hoặc chưa bật SePay. Đường hầm phụ thuộc tiến trình và URL có thể đổi khi khởi động lại; chưa kết nối tài khoản SePay hoặc bật đặt xe, chưa kiểm thử giao dịch. Không ghi secrets/database. File tạm artifacts/sepay-tunnel.Caddyfile và logs.
- Tiếp theo: người dùng tạo webhook SePay và cấu hình key an toàn trên máy, xác minh API đang dùng database nào và đã chạy code mới, thiết lập account/bank/key và bật webhook/booking theo phạm vi được phép; kiểm thử gửi thử SePay rồi mở frontend và kiểm thử đơn.

### HMAC webhook SePay
- IN_PROGRESS: triển khai lựa chọn SePay:WebhookAuthMode=HmacSha256 và SePay:WebhookSecret, xác thực timestamp ±5 phút và chữ ký trên raw body theo tài liệu SePay; giới hạn body 16 KiB, giữ chế độ ApiKey cũ. Điều kiện tạo booking nhận secret tương ứng theo phương thức. Chưa cấu hình secret hoặc khởi động lại backend hiện chạy; webhook thực qua tunnel vẫn dùng phiên bản cũ.
- Build integration vào artifacts/sepay-hmac-build PASS 0 cảnh báo/lỗi; HTTP security PASS chữ ký hợp lệ/sai, nội dung thay đổi, timestamp cũ/tương lai, thiếu chữ ký và API Key cũ. SQL sangtest PASS xác nhận booking bằng HMAC, webhook gửi lặp và cleanup fixture giả. TestServer không kiểm tra giới hạn body của server thực. Build mặc định thất bại do API đang chạy khóa DLL; build tách thư mục thành công. Chưa kiểm thử webhook SePay thật hoặc hành vi ký lại khi retry, chưa kiểm chứng nhận diện payment reference, chưa mở nút. Không migration/package.
- File: SePayWebhookEndpoints.cs, BookingEndpoints.cs, BookingHttpSecurityTests.cs, BookingCreationTests.cs, checkpoint. Tiếp theo lưu secret qua user-secrets, cấu hình tài khoản/phương thức, xác minh database và khởi động phiên bản mới; kiểm thử SePay trước khi bật booking.

### Kiểm tra cấu hình SePay sau tạo webhook
- IN_PROGRESS: user-secrets đã có WebhookSecret và WebhookAuthMode=HmacSha256; chưa có AccountNumber, BankCode, WebhookEnabled hoặc Booking:Enabled. Không đọc hay ghi secret ra log. Đường hầm hoạt động, đường dẫn khác trả 404. Backend hiện đang chạy phiên bản cũ, kết nối cấu hình localhost:1436/SangRentalDb; kiểm tra SQL chỉ đọc thấy chưa có Bookings, BookingHolds hoặc customer_identity.Users, lịch sử EF chỉ có InitialCreate; còn 23 migration SangRentalDbContext và một migration CustomerIdentity. Chưa áp migration, chưa restart backend, chưa bật booking hay webhook. Cần rà soát migration và xung đột schema/dữ liệu hiện tại trước khi đề nghị quyền cập nhật database cụ thể; cần xác định chế độ SePay và tài khoản/ngân hàng người dùng chọn.
- Người dùng xác nhận SePay chế độ tài khoản thật. Rà soát chỉ đọc SangRentalDb: 2 mẫu xe, 0 xe vật lý và 0 giá ngày; SystemSettings chưa có bảng. Đã sinh SQL review 23 migration tại artifacts/sepay-pending-migrations-review.sql (có thay index và thêm bảng/cột, cần CustomerIdentityInitial trước FK cuối); chưa xác minh toàn bộ xung đột schema, backup hoặc áp migration. Đang chờ tên ngân hàng; không yêu cầu số tài khoản hay secret qua chat.

### Đính chính database ứng dụng đang chạy
- Người dùng phản hồi admin có 5 mẫu và 2 mẫu có xe vật lý. Đã xác minh chuỗi tiến trình: PowerShell chạy scripts/run-api-sangtest.ps1, script ghi đè ConnectionStrings__SangRental sang 127.0.0.1:1436/sangtest trước khi chạy API 7261. Nhận định trước rằng API đang dùng SangRentalDb là sai: đó chỉ là database trong user-secrets khi không có biến môi trường ghi đè.
- SQL chỉ đọc trực tiếp sangtest xác nhận 5 mẫu đang hoạt động, mỗi mẫu có 1 bản ghi giá; Vision 110 và Vario 150 mỗi mẫu có 1 xe vật lý, 3 mẫu còn lại chưa có. Bảng Bookings có 0 bản ghi, migration mới nhất BookingCustomerOwnership đã áp. Chưa sửa dữ liệu, migration, cấu hình hay tiến trình. Tiếp theo tiếp tục cấu hình SePay và kiểm tra tài khoản/ngân hàng, không áp migration sang SangRentalDb theo kết luận sai trước đó.

### SePay TPBank
- Người dùng xác nhận ngân hàng TPBank. Đã lưu SePay:BankCode=TPBank vào user-secrets, không bật webhook/booking hoặc restart. Tài liệu SePay xác nhận bank=TPBank và một số cách liên kết sử dụng mã TKP; cần biết tài khoản người dùng có yêu cầu TKP hay không. Mã đặt xe đang là tiền tố SR và 20 ký tự chữ-số; SePay cần cấu trúc nhận diện tương ứng để gửi trường code cho backend. Chưa kiểm thử SePay, chưa lưu số tài khoản; người dùng tự nhập vào user-secrets, không gửi qua chat.
- Đã kiểm tra user-secrets có AccountNumber, BankCode, WebhookSecret và WebhookAuthMode, không in giá trị tài khoản/key. Chưa xác minh số tài khoản trùng webhook, cấu hình mã SR trên SePay hoặc yêu cầu TKP; backend hiện vẫn chưa cập nhật/bật. Theo tài liệu SePay, cấu hình nhận diện mã áp dụng toàn tài khoản; hướng dẫn thêm mẫu SR riêng (20 ký tự số và chữ), giữ mẫu sẵn có, và kiểm thử trước giao dịch thật.

### Mã đơn XE theo ngày Việt Nam
- COMPLETED cho thay đổi mã: booking mới dùng XE + yyMMdd theo UTC+7 + số thứ tự tối thiểu 3 chữ số, sau 999 là 1000; khóa ứng dụng SQL theo ngày trong transaction, giữ unique index và idempotency. Mã được dùng làm tham chiếu thanh toán, hiển thị kết quả và lịch sử tài khoản; SePay tiếp tục hỗ trợ mã SR cũ. Không migration/package, không sửa đơn cũ.
- Build integration tách thư mục PASS 0 cảnh báo/lỗi; --booking-creation-sangtest PASS gồm 2 yêu cầu khác nhau đồng thời, đổi ngày 00:00 Việt Nam, 999→1000, webhook HMAC, retry và xác minh cleanup dữ liệu giả; --sepay-payments-sangtest PASS mã SR cũ/cleanup. Frontend typecheck và ESLint mục tiêu PASS, git diff --check PASS (cảnh báo CRLF). Chưa kiểm thử trực quan trình duyệt, SePay thật hoặc giới hạn body trên Kestrel. Sau kiểm thử đã restart API 7261 bằng scripts/run-api-sangtest.ps1, xác minh catalog trả HTTP 200 với 5 mẫu; tunnel root 404, webhook 503 vì chưa bật, booking chưa bật.
- File: BookingCreationService.cs, SePayPaymentService.cs, BookingEndpoints.cs, BookingCreationTests.cs, Program.cs kiểm thử, booking-form.tsx, booking-history.tsx, booking.json, customer-auth.json. Cần cấu hình SePay nhận diện tiền tố XE (hậu tố tối thiểu 9 số gồm ngày 6 + thứ tự 3, tối đa 25 số), xác minh TKP, webhook và luồng thật trước bật thanh toán.

### Tiếp tục kết nối webhook SePay
- IN_PROGRESS: người dùng cho biết đã lưu cấu trúc mã XE trên SePay, chưa tự xác minh trên SePay. Đã bật SePay:WebhookEnabled trong user-secrets và khởi động lại API qua scripts/run-api-sangtest.ps1, vẫn dùng sangtest; API catalog HTTP 200. Tunnel root 404, webhook không chữ ký 401, yêu cầu thử có chữ ký HMAC đúng và id=0 trả 400 xác nhận đi qua xác thực rồi bị chặn trước database. Chưa xác minh chữ ký do SePay thực gửi, code được nhận diện, tài khoản TPBank/TKP hoặc giao dịch thật; booking và nút UI vẫn tắt. Webhook đang công khai và bật, có thể ghi giao dịch SePay thật phù hợp vào sangtest; cần theo dõi đối soát, không tự nhận tiền. SePay Gửi thử thường dùng id=0 nên API trả 400 theo validation và không có nghĩa kết nối hỏng.

### Chẩn đoán SePay gửi thử 401
- IN_PROGRESS: SePay gửi thử trả 401; giờ UTC máy khớp đồng hồ phiên, API hoạt động và mode HMAC có cấu hình. Thêm log phân loại nguyên nhân từ chối HMAC chỉ gồm lý do tổng quát, không ghi secret, chữ ký, header hoặc nội dung; build cô lập PASS 0 lỗi/cảnh báo, HTTP security PASS sau cố định chế độ ApiKey trong fixture để không phụ thuộc user-secrets. Đã restart API sangtest và kiểm tra 401 không header tạo log phân loại. Cần người dùng bấm Gửi thử lần nữa rồi xem log phân loại mới; chưa xác định được nguyên nhân SePay 401, chưa xác minh provider thật hoặc bật booking.
- Người dùng gửi lại: backend ghi nhận sai chữ ký, các header hiện diện và đúng khuôn dạng. Secret trong user-secrets có độ dài 91, khác độ dài 64 của key đã hướng dẫn tạo; khả năng clipboard đã bị thay trước khi lưu. Không ghi giá trị secret, nội dung hay chữ ký. Cần tạo key mới, lưu trên máy rồi dán cùng key vào cấu hình SePay, restart API và gửi thử; chưa kết luận chắc chắn trước kiểm tra.
- Người dùng đã lưu key mới trên SePay và gửi thử trước khi backend được restart. Kiểm tra user-secrets có key đúng dạng 64 ký tự hex (không in key); đã restart API qua script sangtest, catalog HTTP 200, webhook không chữ ký 401 như mong đợi. Chờ người dùng gửi thử lại sau restart; chưa xác minh key SePay trùng hoặc xử lý thành công.
- Người dùng gửi thử sau restart nhận HTTP 400; endpoint chỉ trả 400 sau khi HMAC được xác thực hoặc dữ liệu JSON/transaction không hợp lệ, không có log HMAC reject mới. Theo SePay, payload thử thường id=0 và endpoint từ chối id<=0; chưa quan sát payload nên chưa khẳng định chính xác nguyên nhân 400. Đã mở giao diện bằng frontend/.env.local BOOKING_UI_ENABLED=true; trang chủ hiện link, trang form Vision HTTP 200. Backend Booking:Enabled vẫn tắt: chỉ xem/nhập form, gửi đơn chưa hoạt động; chưa thanh toán thật. SQL sangtest chỉ đọc có địa chỉ cửa hàng và 2 xe sẵn sàng. Cần xác minh tài khoản TPBank/TKP, payload provider, cho phép tạo đơn khi đủ điều kiện và kiểm thử toàn luồng.

### Bật đặt xe Development theo yêu cầu
- IN_PROGRESS: người dùng yêu cầu mở backend đặt xe. Đã đặt Booking:Enabled=true trong user-secrets Development và restart API 7261 bằng scripts/run-api-sangtest.ps1; database là sangtest, SePay live TPBank và webhook HMAC vẫn bật. Catalog HTTP 200; POST qua proxy frontend với phương án thanh toán giả không hợp lệ trả HTTP 400 (không còn 503), không tạo đơn hoặc chuyển tiền. Giao diện đã bật từ trước. Lần kiểm tra đầu dùng tham số PowerShell 7 không có trong Windows PowerShell thất bại, đã sửa lệnh kiểm tra và nhận 400.
- Chưa kiểm thử tạo booking thật qua browser/backend, SePay với giao dịch thực, tài khoản TPBank/TKP, Google Routes thật hoặc code từ provider. Mã QR khi tạo đơn sử dụng tài khoản thật; cần người dùng tự kiểm tra, chưa chuyển tiền trong bước này. Không migration/package hoặc tạo dữ liệu mới trong database. Tiếp theo người dùng thử tạo đơn trên trang chủ, quan sát lỗi/giá/mã; xác minh luồng chuyển tiền trước khi coi là sẵn sàng.
 
### Xem trước ảnh giấy đăng ký xe — 21/12/2026
- COMPLETED trong phạm vi giao diện: vùng chọn ảnh có ảnh thu nhỏ, tên tệp, nút thay và bỏ ảnh; giữ cách gửi tệp hiện có và giải phóng URL xem trước. File: admin/sangrental-admin/components/vehicle-intake.tsx; không thêm package.
- Kiểm thử: ESLint file mục tiêu PASS; admin typecheck PASS. Chưa kiểm thử trực quan trên trình duyệt hoặc gửi ảnh tới backend. Không thay đổi database.
 
### Bộ chọn thời gian nhận xe — 21/12/2026
- IN_PROGRESS: đã thay trường nhận xe bằng lịch tiếng Việt, chọn giờ/phút theo GMT+7, vô hiệu hóa ngày giờ đã qua; kiểm tra lại khi gửi và xem voucher. Backend đã có kiểm tra thời gian nhận mới trong tương lai. File: frontend/src/components/catalog/pickup-picker.tsx, booking-form.tsx, messages/booking.json. Không thêm package.
- Kiểm thử: frontend typecheck và ESLint mục tiêu PASS trước bổ sung đồng hồ cập nhật; chưa kiểm thử trình duyệt hoặc gửi booking thật. Bước tiếp theo: kiểm thử giao diện và các trường hợp qua phút/ngày trên browser.
 
### Xác thực thông tin liên hệ đặt xe — 21/12/2026
- IN_PROGRESS: bổ sung kiểm tra và lỗi inline cho số điện thoại/email trong biểu mẫu đặt xe, chặn gửi khi không hợp lệ; số điện thoại theo quy tắc backend hiện có, email theo kiểm tra của trình duyệt và backend. File: frontend/src/components/catalog/booking-form.tsx, frontend/src/messages/booking.json. Không thêm package.
- Kiểm thử: frontend typecheck, ESLint mục tiêu và git diff --check PASS. Chưa kiểm thử tương tác trình duyệt hoặc gửi đơn thật. Bước tiếp theo: xác minh nhập sai/sửa lại và gửi biểu mẫu trên browser.
 
### Sắp xếp trường đặt xe — 21/12/2026
- COMPLETED: đưa địa điểm nhận xe sau email, đặt thời gian nhận và trả cạnh nhau trên màn hình từ kích thước sm; màn hình nhỏ vẫn xếp dọc. File: frontend/src/components/catalog/booking-form.tsx; không thêm package.
- Kiểm thử: ESLint mục tiêu và git diff --check PASS. Chưa kiểm tra trực quan trên trình duyệt.
 
### Bộ chọn thời gian trả xe — 21/12/2026
- IN_PROGRESS: dùng cùng giao diện lịch và giờ cho thời gian trả xe, vô hiệu hóa thời điểm trước hoặc bằng thời gian nhận; thay đổi giờ nhận sẽ xóa lựa chọn trả cũ. File: frontend/src/components/catalog/pickup-picker.tsx, booking-form.tsx, messages/booking.json. Không thêm package.
- Kiểm thử: frontend typecheck, ESLint mục tiêu và git diff --check PASS. Chưa kiểm thử trực quan hoặc qua browser; cần kiểm tra chọn ngày, giờ và thay đổi thời gian nhận.
### Ngày sinh và bố cục địa điểm đặt xe — 21/12/2026
- IN_PROGRESS: thêm ngày sinh tùy chọn vào form, API, booking và migration bổ sung cột nullable; giữ fingerprint cũ khi không có ngày sinh. Địa điểm nhận/trả cạnh nhau trên màn hình đủ rộng. Đã thêm kiểm tra tích hợp ngày sinh và xung đột yêu cầu. Không thêm package.
- Frontend typecheck và ESLint mục tiêu PASS. Backend build Release ngoài sandbox PASS 0 lỗi/cảnh báo sau khi sandbox từ chối ghi obj. Migration chưa áp dụng, không ghi database; chưa kiểm thử SQL hoặc browser. Cần kiểm thử tích hợp trên database được phép sau khi migration được duyệt và kiểm tra giao diện.
- File: Booking.cs, BookingEndpoints.cs, BookingCreationService.cs, snapshot, migration BookingDateOfBirth, BookingCreationTests.cs, booking-form.tsx, booking.json, checkpoint.

### Giờ nhận xe từ 07:00 — 21/12/2026
- IN_PROGRESS: bộ chọn và backend chặn giờ nhận trước 07:00 giờ Việt Nam; kiểm tra khi xem voucher/gửi đơn, giữ khả năng thử lại đơn đã tạo. Không giới hạn thêm giờ trả. File: pickup-picker.tsx, booking-form.tsx, booking.json, BookingCreationService.cs, BookingCreationTests.cs. Không thêm package hoặc migration.
- Build integration Release PASS 0 lỗi/cảnh báo; frontend typecheck và ESLint mục tiêu PASS. Đã thêm kiểm thử biên 06:59/07:00 nhưng chưa chạy SQL do migration ngày sinh trước đó chưa được phép áp dụng; chưa kiểm thử browser hoặc restart backend đang chạy. Cần kiểm thử sau khi database được cập nhật có phép.

### Giao diện chọn giờ — 21/12/2026
- IN_PROGRESS: thay danh sách mặc định bằng hai bảng nút chọn giờ/phút có cuộn, trạng thái chọn và vô hiệu hóa; giữ giới hạn giờ hiện có cho nhận/trả. File: frontend/src/components/catalog/pickup-picker.tsx; không thêm package.
- Kiểm thử: frontend typecheck, ESLint mục tiêu và git diff --check PASS. Chưa kiểm thử trực quan, bàn phím hoặc thiết bị di động trên browser.

### Giao diện form đặt xe theo mẫu — 21/12/2026
- IN_PROGRESS: dựa trên docs/form-booking, bố trí form thành các nhóm lịch trình, thông tin liên hệ và thanh toán, kèm tóm tắt xe/lịch trình cập nhật theo nhập liệu; giữ luồng API, validation và kết quả hiện có. Không đưa giá, phụ phí, chính sách hay xác nhận giả từ mẫu vào sản phẩm. File: frontend/src/components/catalog/booking-form.tsx, frontend/src/app/dat-xe/[code]/page.tsx, frontend/src/messages/booking.json. Không thêm package.
- Kiểm thử: frontend typecheck, ESLint mục tiêu và git diff --check PASS. Chưa kiểm thử trực quan, responsive, bàn phím hoặc gửi đơn trên browser. Migration ngày sinh trước đó vẫn chưa áp dụng; cần kiểm thử tích hợp trên database được phép.

### Sửa lỗi trang đặt xe đọc ảnh — 21/12/2026
- COMPLETED: API chi tiết trả images thay vì primaryImage; trang lấy ảnh đầu tiên an toàn và sửa kiểu dữ liệu chi tiết, tránh crash khi thiếu ảnh. File: frontend/src/app/dat-xe/[code]/page.tsx, frontend/src/lib/catalog/types.ts; không thêm package.
- Kiểm thử: frontend typecheck, ESLint mục tiêu, git diff --check PASS; trang đặt xe một mẫu hiện có trên localhost:3000 HTTP 200, HTML có form và tóm tắt. Chưa kiểm thử gửi đơn hoặc trực quan trên browser. Migration ngày sinh vẫn chưa áp dụng.

### Lịch chọn nhận và trả theo mẫu — 21/12/2026
- IN_PROGRESS: thiết kế lịch hai cột với giờ nhanh, giờ/phút, phút tùy chọn, xác nhận/hủy và bố cục di động; giữ giờ nhận từ 07:00 và trả sau nhận. File: frontend/src/components/catalog/pickup-picker.tsx, frontend/src/messages/booking.json; không thêm package.
- Kiểm thử: frontend typecheck, ESLint mục tiêu, git diff --check PASS; trang localhost HTTP 200. Chưa kiểm thử tương tác browser, bàn phím và di động; cần xác minh trước hoàn tất.

### Giờ nhận xe từ 06:00 — 21/12/2026
- IN_PROGRESS: đổi giới hạn giờ nhận sang 06:00 trên UI và backend; bảng giờ nhận ẩn 00–05, giờ trả giữ nguyên; cập nhật kiểm thử biên 05:59/06:00. File: pickup-picker.tsx, booking-form.tsx, booking.json, BookingCreationService.cs, BookingCreationTests.cs. Không thêm package/migration.
- Kiểm thử: backend integration build Release PASS 0 lỗi/cảnh báo; frontend typecheck và ESLint mục tiêu PASS. Chưa chạy test SQL vì migration ngày sinh chưa được phép áp dụng; chưa kiểm thử browser hoặc khởi động lại backend đang chạy.

### Làm nổi bật ngày giờ đã chọn — 21/12/2026
- IN_PROGRESS: trình bày ngày, giờ đã xác nhận nổi bật cùng biểu tượng lịch, đồng hồ và múi giờ Việt Nam cho cả nhận và trả xe. File: frontend/src/components/catalog/pickup-picker.tsx; không thêm package.
- Kiểm thử: frontend typecheck, ESLint mục tiêu và git diff --check PASS. Chưa kiểm thử trực quan hoặc tương tác browser.

### Chẩn đoán thông báo đặt xe — 21/12/2026
- IN_PROGRESS: thông báo cũ gộp mọi lỗi 4xx thành hết xe; chưa có mã lỗi lần người dùng gặp trong log. Proxy nay chỉ chuyển tiếp mã lỗi cho phép, giao diện phân biệt xe không trống, lỗi tính phí giao, dữ liệu, mẫu và xung đột. File: frontend/src/app/api/booking-submit/route.ts, booking-form.tsx, booking.json, frontend/tests/booking-errors.test.mjs, next-server-loader.mjs. Không package/migration.
- Kiểm thử: typecheck, ESLint mục tiêu PASS; kiểm thử proxy lỗi/không lộ nội dung PASS (Node cảnh báo experimental loader). Chưa xác định nguyên nhân yêu cầu cụ thể, chưa thử tạo đơn hoặc truy cập/sửa database; cần người dùng thử lại và đọc thông báo mới. Lỗi phí giao có thể xảy ra khi địa chỉ nhận khác địa chỉ cửa hàng và không tính được khoảng cách; không khẳng định đây là lỗi thực tế.

### Hiển thị mã ưu đãi tự động — 21/12/2026
- IN_PROGRESS: API chỉ đọc danh sách mã công khai theo mẫu, form tự tải và khóa chọn trước khi có lịch; sau khi có lịch tự tải điều kiện qua quote, vô hiệu mã không hợp lệ và bỏ lựa chọn khi đổi lịch. Mỗi nhóm chỉ chọn một mã; backend vẫn kiểm tra lại khi tạo đơn. File: PublicPricingQueryService.cs, PublicPricingEndpoints.cs, frontend/src/app/api/catalog/[code]/vouchers/route.ts, booking-form.tsx, booking.json, BookingCreationTests.cs. Không thêm package/migration.
- Kiểm thử: backend integration build Release PASS 0 lỗi/cảnh báo, frontend typecheck, ESLint mục tiêu và git diff --check PASS. Đã thêm test danh sách/điều kiện nhưng chưa chạy SQL vì migration ngày sinh còn chờ duyệt; chưa kiểm thử browser hoặc restart backend. API đang chạy cũ chưa có endpoint mới; restart phiên bản mới trước khi xử lý migration có thể làm lỗi booking do thiếu cột DateOfBirth. Quote chỉ kiểm tra sơ bộ lượt đã dùng, đặt đơn kiểm tra thêm lượt đang giữ và đồng thời; không cam kết mã còn lượt khi gửi.

### Sửa lỗi tải mã ưu đãi trên backend hiện tại — 21/12/2026
- IN_PROGRESS: xác định endpoint danh sách mới trả 404 do backend đang chạy bản cũ; proxy dùng quote hiện có để lấy danh sách khi gặp 404, luôn vô hiệu các mã đến khi kiểm tra lịch thực. File: frontend/src/app/api/catalog/[code]/vouchers/route.ts, frontend/tests/voucher-list.test.mjs. Không restart backend, không thay DB/package.
- Kiểm thử: endpoint localhost danh sách HTTP 200, trả 2 mã và đều khóa trước chọn lịch; quote lịch giả lập HTTP 200 trả 2 mã; test fallback/không lộ eligibility PASS, frontend typecheck và ESLint mục tiêu PASS. Chưa kiểm thử tương tác browser hoặc gửi đơn; migration ngày sinh vẫn chưa áp dụng.


### Gi? l?m vi?c nh?n v? tr? xe ? 21/12/2026
- IN_PROGRESS: gi?i h?n c? nh?n v? tr? t? 06:00 ??n 20:00 gi? Vi?t Nam, bao g?m 20:00; UI kh?a l?a ch?n ngo?i khung, backend ki?m tra y?u c?u m?i v? gi? retry ??n c?. ?? b? sung test bi?n SQL nh?ng ch?a ch?y. Kh?ng th?m package ho?c migration.
- Typecheck v? ESLint frontend PASS; build integration Release PASS v?i 7 c?nh b?o sao ch?p file ??ng th?i. Ch?a ki?m th? browser ho?c SQL; backend hi?n ch?y b?n c?, ch?a restart v? migration ng?y sinh ch?a ?p d?ng. git diff --check to?n repo b?o whitespace c? s?n trong checkpoint. B??c ti?p theo: x? l? migration ?? ch? duy?t, kh?i ??ng backend m?i v? ki?m th? SQL/browser.
- File: pickup-picker.tsx, booking-form.tsx, booking.json, BookingCreationService.cs, BookingCreationTests.cs, checkpoint.

### Lịch chọn ngày sinh — 21/12/2026
- IN_PROGRESS: thay ô ngày mặc định bằng lịch chọn tháng/năm và ngày, hiển thị định dạng ngày/tháng/năm, cho phép xóa và chặn ngày tương lai; ngày sinh vẫn không bắt buộc. Không thay đổi database hay package.
- Kiểm thử: frontend TypeScript và ESLint mục tiêu PASS. Chưa kiểm thử trực quan, bàn phím hoặc trình duyệt di động; cần xác minh các tương tác này. Migration ngày sinh vẫn chưa áp dụng.
- File: frontend/src/components/catalog/birth-date-picker.tsx, booking-form.tsx, frontend/src/messages/booking.json, checkpoint.

### Giao diện thẻ voucher — 21/12/2026
- IN_PROGRESS: trình bày voucher dạng vé có phần trăm giảm giá, mã, nhóm, điều kiện và dấu chọn; giữ nguyên điều kiện chọn và xử lý mã. Không thêm package hoặc thay đổi database.
- Kiểm thử: frontend TypeScript và ESLint mục tiêu PASS. Chưa kiểm tra trực quan, tương tác trình duyệt hoặc thiết bị di động.
- File: frontend/src/components/catalog/booking-form.tsx, checkpoint. Bước tiếp theo: kiểm tra giao diện và trạng thái chọn trên browser.

### Voucher theo ảnh tham khảo — 21/12/2026
- IN_PROGRESS: đổi thẻ sang bố cục vé với nền chuyển màu, mức giảm lớn, viền răng cưa, thông tin và biểu tượng; giữ nguyên dữ liệu, điều kiện và trạng thái chọn, không thêm nhãn quảng bá giả. Không thêm package hoặc sửa database.
- TypeScript và ESLint mục tiêu PASS. Chưa kiểm thử trực quan hoặc tương tác trên browser và di động. Tiếp theo kiểm tra hiển thị, chọn và trạng thái không khả dụng.
- File: frontend/src/components/catalog/booking-form.tsx, frontend/src/messages/booking.json, checkpoint.

### Sửa mép và chữ trên thẻ voucher — 21/12/2026
- IN_PROGRESS: bỏ chi tiết mép tròn chồng lên mức giảm, tăng vùng hiển thị và sửa đường răng cưa ở ranh giới hai phần thẻ. Giữ nguyên điều kiện và xử lý voucher; không thêm package.
- TypeScript và ESLint mục tiêu PASS; chưa kiểm tra trực quan hoặc tương tác browser, di động. Tiếp theo kiểm tra hiển thị với các mức giảm và độ rộng màn hình khác nhau.
- File: frontend/src/components/catalog/booking-form.tsx, checkpoint.

### Ảnh CCCD và giấy phép lái xe khi đặt — 21/12/2026
- BLOCKED: người dùng yêu cầu hai ảnh tùy chọn hoặc bổ sung khi nhận xe. OPEN-07 tại docs/decisions/OPEN_QUESTIONS.md vẫn chặn module giấy tờ do chưa chốt cơ sở pháp lý và thời hạn lưu; API booking chưa có upload hồ sơ khách. Không thêm ô tải giả hoặc thu thập ảnh, không đổi database/package.
- Cần chốt chính sách OPEN-07 và thông báo xử lý dữ liệu; sau đó triển khai lưu private mã hóa, phân quyền, audit, chống gửi trùng và luồng bổ sung lúc bàn giao, kèm kiểm thử bảo mật/SQL/browser. Chưa chạy kiểm thử vì chưa sửa code.
- Người dùng xác nhận lưu 60 ngày tính từ ngày khách trả xe. Chưa thể thực thi chính xác vì chưa có luồng ghi nhận trả xe thực tế và xử lý tài liệu khách; các trường hợp đơn hủy/không trả xe và căn cứ xử lý dữ liệu vẫn chưa được chốt. Chưa thu thập ảnh hoặc thay đổi database.
- Người dùng xác nhận thêm: đơn hủy lưu 60 ngày từ ngày hủy. Đã kiểm tra storage có primitive ảnh private mã hóa, nhưng booking chưa có upload hồ sơ, truy xuất được phân quyền/audit, ngày trả/hủy thực tế hay cơ chế xóa file đã cam kết; storage hiện chỉ có DeleteUncommittedAsync. Cần triển khai và kiểm thử toàn bộ trước khi thu thập, không coi xác nhận thời hạn là đã hoàn thành. Chưa sửa code hay database.
- Người dùng bổ sung: đơn hết hạn giữ chỗ/không đến nhận lưu 60 ngày từ ngày hết hạn. IN_PROGRESS: thêm quy tắc tính 60 ngày theo sự kiện trả thực tế, hủy hoặc hết hạn, từ chối các mốc xung đột; thêm primitive xóa idempotent chỉ dành cho ảnh CCCD/GPLX vào cả storage local và R2, không được gọi tự động hoặc tiếp nhận giấy tờ hiện tại.
- Kiểm thử: build integration Release PASS 0 cảnh báo/lỗi; test quy tắc lưu PASS; 65 kiểm tra media không SQL PASS (local và R2 giả lập, có kiểm tra phạm vi xóa và lặp lại). Chưa tạo bảng, migration, API upload/xem, audit, worker hết hạn, sự kiện trả/hủy thực tế, UI hay kiểm thử SQL/browser; chưa thay đổi database. Tiếp theo triển khai metadata gắn booking và hợp đồng upload/an toàn truy cập, tạo worker đối soát xóa, gắn mốc trả/hủy thực tế và kiểm thử trước khi bật.
- File mới: backend/SangRental.Domain/CatalogFleet/BookingDocumentRetention.cs, tests/SangRental.Identity.Integration/BookingDocumentRetentionTests.cs. File sửa: MediaContracts.cs, LocalMediaStorage.cs, R2MediaStorage.cs, MediaTests.cs, R2MediaTests.cs, Program.cs kiểm thử, checkpoint. Không thêm package.

### Gợi ý địa điểm nhận và trả — 21/12/2026
- IN_PROGRESS: thêm gợi ý cố định các địa danh Đà Nẵng cho hai ô, lọc từ một ký tự có hoặc không dấu, hỗ trợ bàn phím và cho phép nhập địa chỉ khác. Giá trị gửi API giữ dạng chuỗi, không đổi logic phí. Các địa danh rộng vẫn cần khách ghi rõ điểm hẹn.
- TypeScript và ESLint mục tiêu PASS. Chưa kiểm thử tương tác browser, cảm ứng, trình đọc màn hình, Google Routes hay tính phí thực tế; chưa xác minh từng điểm hẹn trên bản đồ. Không thêm package hoặc thay đổi database.
- File: frontend/src/components/catalog/location-input.tsx, booking-form.tsx, frontend/src/messages/booking.json, checkpoint. Tiếp theo kiểm thử chọn/nhập tự do và tính phí thực tế.

### Không chọn hai voucher cùng loại — 21/12/2026
- IN_PROGRESS: chọn 3NGAY rồi 7NGAY sẽ thay mã cũ vì cùng EligibilityKind; vẫn loại trừ cùng GroupName và cho chọn loại khác. Backend cũng từ chối gửi đồng thời hai mã cùng loại dù tên nhóm khác nhau; không đổi database/package.
- Test voucher backend 25 checks PASS, gồm hai mã Duration khác nhóm; test frontend thay mã cùng loại/nhóm, bỏ chọn và giữ loại khác PASS. Build integration/API, TypeScript và ESLint PASS. Đã restart API Development sangtest, HTTP anonymous 401 xác nhận API lắng nghe; chưa kiểm thử browser hoặc tạo booking SQL sau thay đổi.
- File: VoucherSelection.cs, PricingTests.cs, booking-form.tsx, voucher-selection.ts, voucher-selection.test.mjs, booking.json, checkpoint.

### Màu voucher theo loại điều kiện — 21/12/2026
- IN_PROGRESS: API danh sách và báo giá trả EligibilityKind; frontend dùng màu cố định theo loại Duration, ReturningCustomer, OnlinePayment, không dựa vào thứ tự hoặc số ngày. Proxy fallback giữ tương thích API cũ. Không thêm package hoặc migration.
- TypeScript, ESLint, test fallback proxy PASS; build integration Release PASS 0 lỗi/cảnh báo. Chưa chạy SQL hoặc browser. Backend đang chạy phiên bản cũ chưa trả loại điều kiện, nên màu theo loại chưa có hiệu lực cho đến khi cập nhật backend; migration ngày sinh trước đó vẫn chưa áp dụng, không restart tùy tiện.
- File: PublicPricingContracts.cs, PublicPricingQueryService.cs, frontend/src/app/api/catalog/[code]/vouchers/route.ts, frontend/src/components/catalog/booking-form.tsx, checkpoint. Tiếp theo xử lý migration chờ duyệt, chạy API mới và kiểm thử các loại voucher thực tế.

### Kích hoạt màu voucher theo loại — 21/12/2026
- IN_PROGRESS: theo phê duyệt, kiểm tra 127.0.0.1:1436/sangtest, áp riêng BookingDateOfBirth bằng SQL tương đương migration trong transaction và ghi EF history; xác minh cột nullable và history. Khởi động lại API Development bằng scripts/run-api-sangtest.ps1.
- Kiểm tra HTTP thực tế: catalog thành công, API và proxy danh sách trả 3NGAY/7NGAY là Duration, KHACHCU là ReturningCustomer; quote 9 ngày cũng trả loại chính xác. Frontend quy định Duration màu cam, ReturningCustomer màu xanh. Chưa kiểm tra trực quan hoặc tương tác browser; chưa kiểm thử thanh toán hay tạo đơn. Không thêm package.
- File: checkpoint; database sangtest thay đổi schema theo phê duyệt. Tiếp theo tải lại trang và kiểm tra màu trong trình duyệt.

### Ảnh minh họa GPLX — 21/12/2026
- IN_PROGRESS: dùng GPLX.jpg người dùng cung cấp làm ảnh mặc định; ảnh khách chọn thay hình minh họa để xem trước cục bộ, không gửi ảnh minh họa. Hai trường dùng cùng logic xem trước.
- TypeScript và ESLint mục tiêu PASS; SHA-256 ảnh sao chép khớp nguồn, HTTP localhost trả 200. Chưa kiểm tra trực quan browser hoặc upload thật. Không thêm package/database.
- File: frontend/public/images/driving-license-placeholder.jpg, frontend/src/components/catalog/booking-document-fields.tsx, frontend/src/messages/booking.json, checkpoint.

### Ảnh minh họa CCCD — 21/12/2026
- IN_PROGRESS: dùng ảnh frontid.jpg do người dùng cung cấp làm hình minh họa khi chưa chọn CCCD; khi chọn ảnh hiển thị xem trước ngay trong trình duyệt, không gửi ảnh minh họa như giấy tờ. FileReader được hủy khi đổi ảnh/thoát.
- TypeScript, ESLint mục tiêu PASS; ảnh trong public có SHA-256 khớp ảnh nguồn và HTTP localhost trả 200. Chưa kiểm tra tương tác trực quan browser hoặc upload thật. Không thêm package/database.
- File: frontend/public/images/identity-card-placeholder.jpg, frontend/src/components/catalog/booking-document-fields.tsx, frontend/src/messages/booking.json, checkpoint.

### Bật hai trường giấy tờ trên sangtest — 21/12/2026
- IN_PROGRESS: theo yêu cầu bật lại của người dùng sau khi đã nêu sangtest/Development, bật NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED cho frontend và Admin, BookingDocuments:Enabled và RetentionEnabled trong scripts/run-api-sangtest.ps1; đã restart API. Không thay production hoặc database.
- Kiểm tra thực tế: API upload thiếu token trả 401 (thay vì 503); proxy frontend gửi token giả tới API và nhận 401; chưa tải giấy tờ thật, chưa xác minh trực quan browser hoặc toàn luồng trên runtime. Test SQL/HTTP với ảnh giả trước đó PASS.
- Cảnh báo: đang dùng database test sangtest và lưu local Development; chưa xác minh khóa/backup vận hành hoặc chốt OPEN-07, không coi đây là production-ready. Đơn hủy thủ công chưa có luồng, chỉ đã kiểm thử hết hold và trả xe. Không thêm package hoặc migration.
- File: scripts/run-api-sangtest.ps1, frontend/.env.local, admin/sangrental-admin/.env.local, checkpoint. Tiếp theo xác minh browser với ảnh giả, storage và legal trước production.

### Yêu cầu bật upload giấy tờ thật — 21/12/2026
- BLOCKED: người dùng yêu cầu bật thu thập thật; API đang chạy qua scripts/run-api-sangtest.ps1, script ép database sangtest và Development dùng LocalMediaStorage. Đây là môi trường test, chưa xác minh nơi lưu và khóa cho dữ liệu thật, chưa hoàn tất duyệt pháp lý OPEN-07 hoặc kiểm thử end-to-end browser trên cấu hình vận hành. Không bật upload thật trên test; không đổi config/database trong bước này.
- Cần xác định môi trường/database vận hành và hoàn tất các điều kiện lưu trữ/khóa, pháp lý; kiểm thử end-to-end ảnh giả trước bật. Hai field giao diện đã có sẵn sau feature flag.

### Kiểm thử upload CCCD/GPLX — 21/12/2026
- IN_PROGRESS: SQL sangtest với hai ảnh giả PASS tải đồng thời/lặp, đọc nguyên bản, xóa sau 60 ngày hết hold và xóa lặp; HTTP TestServer + SQL + storage local giả PASS upload hai ảnh, chặn anonymous xem danh sách, Admin xem từng ảnh, audit hai lần xem. Fixture SQL và các file ảnh giả đã xóa theo phạm vi. Runner --booking-documents-sangtest PASS; build integration, proxy test, HTTP security và 70 media checks không SQL PASS.
- Chưa kiểm thử xuyên suốt browser → Next proxy → API thật → storage cấu hình thực; chưa xác minh Kestrel/proxy giới hạn request (TestServer cảnh báo không hỗ trợ); chưa xác minh R2/provider và khóa lưu trữ vận hành, OPEN-07 vẫn yêu cầu rà soát pháp lý. Chưa bật thu thập ảnh thật và chưa thay đổi cấu hình runtime.
- File: BookingDocumentHttpSqlTests.cs, BookingDocumentSqlTests.cs, BookingCreationTests.cs, Program.cs, checkpoint; không thêm package hoặc migration. Tiếp theo hoàn tất test browser với dữ liệu giả, xác minh storage/keys và pháp lý trước bật.

### Kiểm thử và bật thu hồi xe trên sangtest — 21/12/2026
- IN_PROGRESS: đã bật BookingReturns chỉ trong scripts/run-api-sangtest.ps1; nút hiển thị trong Admin development (production vẫn cần NEXT_PUBLIC_BOOKING_RETURNS_ENABLED). Đã khởi động lại API Development qua script, port 7261 lắng nghe, endpoint Admin không đăng nhập trả 401; Admin dev port 3001 trả redirect. Không deploy production, không thay database thật.
- Bộ test --booking-return-sangtest PASS: từ chối Staff, từ chối thiếu CSRF, 2 yêu cầu đồng thời thành công idempotent, đúng 1 audit và 1 history, xe ReturnInspection, hạn xóa giấy tờ 60 ngày từ thời điểm xác nhận; cleanup fixture xác nhận PASS. Booking HTTP security không SQL trước đó PASS anonymous, build integration PASS. ESLint mục tiêu PASS trước chỉnh điều kiện hiển thị cuối cùng; chưa kiểm tra browser thực hoặc end-to-end với đăng nhập thật.
- Đã thêm BookingReturnTests.cs và chế độ runner riêng, fixture chỉ scoped dữ liệu giả; scripts/run-api-sangtest.ps1, booking-list.tsx và checkpoint. Chưa xác minh trạng thái tiền thực tế; thông báo nói rõ số tiền theo đơn và chỉ nhắc kiểm tra/thu. Chưa bật upload giấy tờ thật.
- Tiếp theo: kiểm tra Admin đăng nhập thật và SweetAlert2 trên đơn phù hợp; kiểm tra allocation và các ca ngoại lệ trước production. Fixture giả cũ từ runner tổng hợp trước đó có thể còn trong sangtest, không tự xóa khi chưa kiểm kê.

### Xác nhận thu hồi xe — 21/12/2026
- IN_PROGRESS: đã thêm nút Admin và SweetAlert2 nhắc khoản còn lại theo đơn; endpoint Admin yêu cầu HTTPS/CSRF, ghi audit dưới khóa SQL, trả kết quả idempotent, chuyển xe sang ReturnInspection, tính hạn xóa giấy tờ 60 ngày; không xác nhận đã thu tiền. Banner không đếm đơn đã ghi nhận thu hồi.
- Chức năng chưa bật: API cần BookingReturns:Enabled, nút cần NEXT_PUBLIC_BOOKING_RETURNS_ENABLED. Cần migration BookingDocuments trên database đích; sangtest đã có, không áp vào database khác. Chưa kiểm thử SQL/concurrency/idempotency/CSRF quyền Admin hoặc browser; còn fixture giả từ runner trước cần kiểm tra. Không dùng vận hành trước khi hoàn thành kiểm thử và kiểm tra ảnh hưởng allocation.
- Build API và integration PASS; TypeScript, ESLint PASS; HTTP security không SQL PASS có kiểm tra chặn anonymous. Chưa kiểm thử nút trên browser. Không thêm package hoặc migration.
- File: BookingEndpoints.cs, booking-list.tsx, BookingHttpSecurityTests.cs, checkpoint. Tiếp theo bổ sung SQL/HTTP tests kiểm tra đồng thời, phân quyền, CSRF, audit, trạng thái xe, hạn xóa và số tiền; giải quyết fixture test, xác minh browser trước bật.

### Nhắc thu hồi xe và xác nhận trả — 21/12/2026
- IN_PROGRESS: theo yêu cầu mới, thêm API Admin đếm đơn Confirmed đến giờ trả và banner trong danh sách đơn, cập nhật 60 giây. Đây là cảnh báo trong trang, chưa phải thông báo toàn Admin; hiện đếm theo giờ dự kiến, chưa loại xe đã trả vì chưa có mốc xác nhận.
- Build API, TypeScript và ESLint mục tiêu PASS; chưa kiểm thử HTTP authorization/browser. Chưa có nút SweetAlert2, endpoint xác nhận, lưu/audit/idempotency/concurrency, cập nhật mốc xóa giấy tờ hoặc số dư thu thực tế. DueAtPickup là số tiền dự kiến, không chứng minh còn nợ; không báo đã thu tiền. Chưa áp migration hoặc bật ảnh thật.
- File: BookingEndpoints.cs, admin/sangrental-admin/components/booking-list.tsx, checkpoint. Tiếp theo xây dựng xác nhận thu hồi theo yêu cầu, bảo đảm khóa đồng thời/audit và không nhầm khoản dự kiến với số dư đối soát, nối hạn xóa giấy tờ và kiểm thử.

### Mốc trả xe — 21/12/2026
- IN_PROGRESS: bổ sung quy tắc domain phân biệt nhận xe thực tế (Active → ReturnInspection) và hoàn tất kiểm tra (ReturnInspection → UsageCompleted), từ chối thời điểm tương lai và trường hợp thiếu kiểm tra/bằng chứng/xác nhận hoặc ngoại lệ xử lý. Đây mới là quy tắc độc lập, chưa lưu mốc, chưa có API/UI, chưa gắn xóa giấy tờ, không thay đổi database.
- Build integration PASS; kiểm thử quy tắc và retention không SQL PASS. Chưa có luồng bàn giao Active, biên bản, chứng cứ/xác nhận hai bên, authorization/audit/idempotency hoặc kiểm thử SQL/concurrency; chưa được dùng vận hành và upload giấy tờ vẫn khóa.
- File: VehicleReturnMilestones.cs, BookingDocumentRetentionTests.cs, checkpoint; không thêm package. Tiếp theo xây dựng bàn giao/biên bản và hồ sơ trả xe theo đặc tả, ghi mốc thực tế có kiểm quyền/audit rồi gắn retention; xử lý fixture test còn lại từ lần trước.

### Tiếp tục kiểm thử giấy tờ trên sangtest — 21/12/2026
- BLOCKED: đã áp migration BookingDocuments trên sangtest theo yêu cầu, không bật upload thật. SQL test ảnh giả PASS upload đồng thời, xung đột, lưu/đọc byte và xóa sau hết hạn; phát hiện và sửa lỗi EF dùng entity cũ giữa hai transaction bằng cách reload trong khóa.
- Runner tổng hợp FAIL SqlException trong cleanup BookingCreationTests.cs dòng 291, transaction cleanup rollback; có thể còn fixture giả trong sangtest. Không tiếp tục xóa khi chưa xác định chính xác; cần điều tra lỗi và kiểm kê fixture trước khi xử lý. Build PASS trước khi bỏ in stack tạm; chưa kiểm thử HTTP upload, phân quyền, R2 thật hoặc browser.
- Chưa có luồng trả xe/hủy đáp ứng biên bản và xác nhận theo đặc tả, nên chưa thể gắn sự kiện hoặc bảo đảm hạn xóa với đơn hoàn tất/hủy; không giả lập hoàn tất. OPEN-07 vẫn yêu cầu chủ dự án và tư vấn pháp lý rà soát cơ sở xử lý, thông báo và lưu/chuyển dữ liệu; Luật 91/2025/QH15 và Nghị định 356/2025/NĐ-CP cần được đối chiếu.
- File: BookingDocumentUploadService.cs, tests/SangRental.Identity.Integration/Program.cs, docs/CURRENT_TASK.md; không thêm package. Tiếp theo sửa runner/cleanup an toàn, hoàn thiện luồng trả/hủy theo đặc tả và xét duyệt pháp lý trước bật thu thập.

### Xác minh backend giấy tờ — 21/12/2026
- BLOCKED: đã xác minh `sangtest` chỉ đọc, migration `20261221124755_BookingDocuments` đang chờ; chưa áp dụng migration hoặc bật upload. Không có sự kiện trả xe/hủy để thiết lập DeleteAfterUtc; worker chỉ tự tính hạn cho hold hết hạn. Do đó không thể cam kết xóa ảnh sau 60 ngày đối với đơn hoàn tất/hủy. OPEN-07 vẫn yêu cầu rà soát cơ sở pháp lý.
- Build integration PASS 0 lỗi/cảnh báo sau khi được cấp quyền ghi; retention/token PASS; 70 kiểm tra media không SQL PASS; proxy upload PASS. Kiểm tra test DB thất bại InvalidOperationException; chưa chạy SQL upload/concurrency, authorization và end-to-end/browser. Kiểm tra SQL chỉ đọc ban đầu trong sandbox thất bại SqlException, chạy ngoài sandbox PASS.
- Tiếp theo: hoàn thiện luồng ghi nhận trả xe/hủy đã được phê duyệt và gắn hạn xóa, xử lý điều kiện pháp lý, xác minh database test và quyền cập nhật migration trước kiểm thử SQL; kiểm thử toàn luồng trước khi bật.
- File: docs/CURRENT_TASK.md; không thay code, package hoặc database trong bước xác minh này.

### Hai trường ảnh giấy tờ khi đặt xe — 21/12/2026
- IN_PROGRESS: đổi giao diện thành hai ô chọn ảnh CCCD và GPLX trực tiếp, tùy chọn; có thể bổ sung khi nhận xe. Không thêm package hoặc thay database.
- Cấu hình `NEXT_PUBLIC_BOOKING_DOCUMENTS_ENABLED` vẫn chặn hiển thị; API còn yêu cầu bật lưu trữ và retention. Chưa xác minh migration, cấu hình thực tế, bảo mật/vòng đời hoặc upload end-to-end nên chưa bật thu thập ảnh thật.
- TypeScript và ESLint mục tiêu PASS; chưa kiểm thử browser và upload thực. Tiếp theo xác minh điều kiện backend, migration trên database được phép và toàn luồng trước khi bật.
- File: frontend/src/components/catalog/booking-document-fields.tsx, docs/CURRENT_TASK.md.

### Hiển thị số voucher — 21/12/2026
- IN_PROGRESS: form thêm/sửa voucher loại bỏ số 0 thập phân dư khi mở và khi rời ô giảm giá hoặc số ngày; giữ phần thập phân có giá trị. Danh sách đã định dạng không có số 0 dư. Không thay đổi API, database hoặc package.
- Kiểm thử: admin TypeScript, ESLint file mục tiêu và git diff --check file mục tiêu PASS. Chưa kiểm thử trực quan hoặc thao tác lưu trên browser; tiếp theo xác minh thêm, sửa và giá trị thập phân.
- File: admin/sangrental-admin/components/voucher-manager.tsx, checkpoint.

### Bỏ dấu trừ trên thẻ voucher — 21/12/2026
- COMPLETED: thẻ hiển thị “Giảm 20%” thay cho “Giảm −20%”, chỉ thay đổi giao diện. ESLint file mục tiêu PASS; chưa kiểm tra trực quan trên browser. Không thêm package hoặc thay đổi database.
- File: frontend/src/components/catalog/booking-form.tsx, checkpoint.
### Icon bỏ địa điểm — 22/12/2026
- COMPLETED: thay chữ “Bỏ” bằng icon thùng rác Font Awesome trên trang booking-locations, giữ thao tác hiện tại và nhãn truy cập cho từng địa điểm.
- File: admin/sangrental-admin/components/booking-locations.tsx; không thêm package.
- Kiểm thử: ESLint file mục tiêu PASS; chưa kiểm tra trực quan trên browser.

### Thống nhất icon thùng rác — 22/12/2026
- COMPLETED: icon xóa trong giao diện nghiệp vụ Admin tại booking-locations dùng Font Awesome faTrash màu đỏ; giữ nguyên hành vi và nhãn truy cập. Các trang demo bị chặn vẫn chứa icon mẫu.
- Kiểm thử: ESLint file mục tiêu PASS; chưa kiểm tra trực quan trên browser. Không thêm package.
- File: admin/sangrental-admin/components/booking-locations.tsx, docs/CURRENT_TASK.md.

### Thu gọn nút chọn ảnh giấy tờ — 22/12/2026
- COMPLETED: ẩn giao diện input file mặc định và bỏ dòng bổ sung khi nhận xe trong từng ô; giữ một nút chọn ảnh, ảnh xem trước và thông báo lưu trữ.
- Kiểm thử: ESLint file mục tiêu PASS; chưa kiểm tra trực quan trên browser. Không thêm package.
- File: frontend/src/components/catalog/booking-document-fields.tsx, docs/CURRENT_TASK.md.

### Phí giao theo địa điểm gợi ý — 22/12/2026
- IN_PROGRESS: admin thêm địa điểm với phí VND, trống/0 là miễn phí và có thể sửa phí trong danh sách. Backend dùng phí cấu hình tại nơi nhận, giữ phí theo khoảng cách với địa chỉ khác, không tính nơi trả; snapshot và kiểm tra phiên bản cấu hình khi tạo đơn. Dữ liệu địa điểm cũ đọc thành phí 0, không đổi schema hoặc thêm package.
- Đã build API PASS 0 cảnh báo; build runner PASS 6 cảnh báo do copy file bị khóa tạm; test đọc cấu hình cũ/mới PASS; ESLint và TypeScript admin PASS. Chưa kiểm thử SQL, đồng thời, authorization/CSRF, idempotency hoặc browser; chưa xác minh việc hiển thị phí trước khi tạo đơn. Không chạy cập nhật database.
- File: BookingLocationPolicy.cs, BookingLocationEndpoints.cs, BookingDeliveryQuoteProvider.cs, BookingCreationService.cs, booking-locations.tsx, BookingLocationTests.cs, tests/SangRental.Identity.Integration/Program.cs, checkpoint.
- Tiếp theo: kiểm thử SQL/HTTP và tạo đơn đồng thời trên database test được phép; xác minh hiển thị phí trước khi tạo đơn và browser trước khi sử dụng.

### Khôi phục hiển thị danh sách địa điểm — 22/12/2026
- IN_PROGRESS: giao diện nhận cả dữ liệu API cũ dạng chuỗi và API mới dạng đối tượng; hiển thị địa điểm cũ với phí 0 và khóa lưu kèm thông báo khởi động lại backend để tránh lưu phí vào API chưa hỗ trợ. Chưa xác minh phiên bản backend đang chạy hoặc browser.
- Kiểm thử: ESLint và TypeScript admin PASS. Không thay package hoặc database.
- File: admin/sangrental-admin/components/booking-locations.tsx, checkpoint. Tiếp theo khởi động backend mới, tải lại trang và kiểm tra lưu phí, báo giá và tạo đơn.

### Bố cục danh sách địa điểm — 22/12/2026
- COMPLETED: chuyển danh sách sang bảng ba cột Địa điểm, Phí giao xe và Thao tác; giữ hành vi chỉnh phí và bỏ địa điểm.
- ESLint file mục tiêu PASS; chưa kiểm tra trực quan trên browser. Không thêm package.
- File: admin/sangrental-admin/components/booking-locations.tsx, checkpoint.

### Hiển thị phí giao xe trong danh sách — 22/12/2026
- COMPLETED: đưa cột phí gần địa điểm, hiển thị tiền dạng chỉ đọc; vẫn nhập phí khi thêm địa điểm. ESLint file mục tiêu PASS; chưa kiểm tra browser. Không thêm package.
- File: admin/sangrental-admin/components/booking-locations.tsx, checkpoint.

### Kiểm tra migration sangtest — 22/12/2026
- Đã kiểm tra chỉ đọc database sangtest trên SQL Server cục bộ bằng runner `--booking-schema-read-only`: không có migration đang chờ theo bản build hiện tại. Không áp dụng migration hay sửa database. Chưa kiểm tra database khác.

### Giao diện kết quả đặt xe — 22/12/2026
- IN_PROGRESS: dựa trên checkout-result.php, bố trí thẻ thanh toán QR và số tiền bên trái, mã đơn và thông tin khách/lịch trình/tổng tiền bên phải; trạng thái theo backend, không báo thanh toán thành công khi chưa xác minh. Giữ nút cập nhật trạng thái và xử lý lỗi ảnh giấy tờ.
- Kiểm thử: frontend production build, TypeScript, ESLint mục tiêu PASS; test booking-errors PASS với loader Next (lần chạy thiếu loader lỗi module). Chưa kiểm tra trực quan desktop/mobile, QR thực tế, luồng backend/thanh toán hoặc trạng thái hết hạn trên browser; chưa xác nhận giống hoàn toàn mẫu. Không thêm package, không sửa database.
- File: frontend/src/components/catalog/booking-form.tsx, frontend/src/messages/booking.json, checkpoint. Tiếp theo kiểm thử trực quan với dữ liệu giả và xác minh luồng thanh toán qua backend được phép.

### Đồng hồ đếm ngược kết quả đặt xe — 22/12/2026
- IN_PROGRESS: bổ sung đếm ngược theo expiresAtUtc backend, cảnh báo khi gần/đến hạn, hiệu ứng đồng hồ cát lắc và kiểu thẻ thanh toán gần mẫu; không tự xác nhận/hủy đơn khi đồng hồ về 0, cảnh báo không chuyển lại nếu đã thanh toán. Hỗ trợ giảm chuyển động.
- Kiểm thử: frontend production build, TypeScript, ESLint mục tiêu PASS; chưa kiểm tra trực quan hoặc đồng hồ/QR trên browser, chưa kiểm thử backend thanh toán. Không package/database.
- File: frontend/src/components/catalog/booking-form.tsx, frontend/src/messages/booking.json, checkpoint. Tiếp theo xác minh desktop/mobile, đếm ngược và trạng thái backend bằng dữ liệu giả.

### Áp dụng CSS gốc kết quả đặt xe — 22/12/2026
- IN_PROGRESS: sao chép CSS các thẻ và đồng hồ từ docs/design/checkout-result.php, sử dụng lớp/markup tương ứng, bổ sung lưới responsive và hiệu ứng đồng hồ cát; hiển thị dữ liệu đơn xe thực và giữ kiểm tra trạng thái thanh toán của backend.
- Build frontend, TypeScript và ESLint mục tiêu PASS. Chưa kiểm tra trực quan browser hoặc đối chiếu pixel; API không trả thông tin ngân hàng, ngày tạo hay số tiền bằng chữ nên các phần này chưa thể khớp mẫu. Không thêm package hoặc sửa database.
- File: frontend/src/components/catalog/checkout-result.css, booking-form.tsx, checkpoint. Tiếp theo đối chiếu desktop/mobile với dữ liệu giả và xác minh dữ liệu ngân hàng từ nguồn backend được phép.

### Nền toàn chiều ngang trang kết quả — 22/12/2026
- COMPLETED: nền trang kết quả phủ toàn chiều ngang và vùng chính, hai khung giữ căn giữa; CSS trong checkout-result.css. Frontend production build PASS; chưa kiểm tra trực quan trên browser. Không thêm package.

### Sửa tràn ngang trang kết quả — 22/12/2026
- COMPLETED: bỏ chiều rộng 100vw gây tràn khi có thanh cuộn, nền toàn trang vẫn áp dụng trên main; cho phép hai cột co theo vùng hiển thị. Frontend production build PASS; chưa xác minh trực quan browser. Không thêm package.

### Thu gọn thông tin đơn đặt xe — 22/12/2026
- COMPLETED: nhóm thông tin khách vào khung riêng, rút gọn thông tin mẫu xe và tách lịch nhận/trả thành hai thẻ; giữ dữ liệu và tổng tiền. Build frontend, TypeScript và ESLint PASS; chưa kiểm tra trực quan trên browser. Không thêm package.
- File: frontend/src/components/catalog/booking-form.tsx, checkout-result.css, checkpoint.

### Ẩn tiêu đề trang đặt xe — 22/12/2026
- COMPLETED: bỏ tiêu đề và mô tả hiển thị trên trang đặt xe, giữ tiêu đề ẩn cho trình đọc màn hình. ESLint file mục tiêu PASS; chưa kiểm tra browser. Không thêm package.
- File: frontend/src/app/dat-xe/[code]/page.tsx, checkpoint.

### Thông tin tài khoản trên bill — 22/12/2026
- IN_PROGRESS: bill hiển thị ngân hàng, tên tài khoản, số tài khoản và nội dung với icon; API trả mã ngân hàng/số tài khoản từ cấu hình QR và tên từ SePay:AccountName, thiếu thông tin hiển thị rõ; số còn lại chuyển sang tóm tắt đơn. Không đổi dữ liệu thanh toán, schema hoặc package.
- Build frontend và API, ESLint file mục tiêu PASS; chưa kiểm thử HTTP/thực tế, chưa kiểm tra browser hay cấu hình SePay:AccountName. Cần khởi động lại API mới và xác minh thông tin cùng QR trước khi dùng.
- File: BookingEndpoints.cs, booking-form.tsx, booking.json, checkpoint.

### Bố cục và bộ lọc đơn đặt xe — 22/12/2026
- IN_PROGRESS: đổi danh sách Admin theo mẫu, thêm tìm kiếm/trạng thái/sắp xếp phía API trước phân trang, số lượng theo tìm kiếm và chi tiết mở rộng; giữ thu hồi và giấy tờ. Dùng trạng thái thực và ghi rõ số tiền còn lại theo đơn, không khẳng định đã thu tiền hoặc tự suy đoán trạng thái thuê.
- Build API, build Admin, TypeScript và ESLint mục tiêu PASS; build Admin trong sandbox thất bại tải Google Fonts, chạy lại ngoài sandbox PASS. Chưa kiểm thử truy vấn SQL, phân quyền HTTP hoặc browser, chưa xác minh cùng dữ liệu thực. Không thêm package/migration hoặc thay đổi database.
- File: backend/SangRental.Api/BookingEndpoints.cs, admin/sangrental-admin/components/booking-list.tsx, checkpoint. Tiếp theo kiểm thử API tìm kiếm/lọc/đếm trên database được phép và kiểm tra giao diện; cần khởi động lại API để bật bộ lọc.

### Thu nhỏ QR thanh toán — 22/12/2026
- COMPLETED: thu nhỏ khung QR tối đa 240px và ảnh tối đa 210px, giữ tỷ lệ vuông. Frontend build PASS; chưa kiểm tra trực quan hoặc quét QR trên thiết bị. Không thêm package.
- File: frontend/src/components/catalog/checkout-result.css, checkpoint.

### Trang chi tiết và in đơn đặt xe — 22/12/2026
- BLOCKED MỘT PHẦN: đã thêm trang /orders/[id], API Admin lấy đơn, thông tin khách/xe/lịch/chi phí, hai ô CCCD/GPLX, xem ảnh qua API riêng tư khi feature bật, in trình duyệt và giữ nút thu hồi. Chưa có tải ảnh từ Admin; API hiện chỉ hỗ trợ khách bằng token, OPEN-07 và vòng đời giấy tờ chưa được phê duyệt/xác minh đầy đủ.
- Kiểm thử: build API, runner, Admin PASS; TypeScript và ESLint PASS; HTTP security không SQL PASS gồm từ chối truy cập chi tiết ẩn danh (lần đầu lỗi do fixture CSRF địa điểm theo định dạng cũ, đã sửa). Chưa kiểm tra SQL, Admin thực, ảnh/print browser hay phân quyền ảnh thực tế. Không thêm package, migration hoặc cập nhật database.
- File: BookingEndpoints.cs, BookingHttpSecurityTests.cs, booking-list.tsx, booking-detail.tsx, booking-detail-print.css, app/(admin)/orders/[id]/page.tsx, checkpoint. Tiếp theo hoàn thiện API upload Admin có authorization/CSRF/audit/idempotency/retention và kiểm thử an toàn, giải quyết OPEN-07 trước bật ảnh thật; kiểm thử trực quan in.

### Tóm tắt lịch thuê — 22/12/2026
- IN_PROGRESS: thiết kế lại bảng tóm tắt để làm nổi bật thời gian thực tế, ngày tính phí và tạm tính từ API báo giá, hai thẻ ngày/giờ và địa điểm nhận/trả; trạng thái chưa chọn và lỗi báo giá được hiển thị riêng. Không tự tính tiền hoặc số ngày tính phí.
- Frontend build, TypeScript và ESLint file mục tiêu PASS. Chưa kiểm tra browser responsive hoặc báo giá backend thực tế. Không thêm package hay thay database.
- File: frontend/src/components/catalog/booking-form.tsx, frontend/src/messages/booking.json, checkpoint.

### Điều tra trang chi tiết không tải — 22/12/2026
- IN_PROGRESS: API đang chạy khởi động 14:01, DLL lúc 14:00, trước lần sửa BookingEndpoints.cs lúc 14:07 có endpoint chi tiết; backend nhiều khả năng chưa cập nhật. Chưa quan sát được phản hồi HTTP có đăng nhập hoặc SQL nên chưa khẳng định đây là nguyên nhân duy nhất. Giao diện nay phân biệt 404, lỗi quyền và lỗi kết nối; ESLint PASS. Cần khởi động lại backend và kiểm tra thực tế.

### Admin bổ sung CCCD / GPLX — 22/12/2026
- BLOCKED MỘT PHẦN: đã xây dựng API upload Admin có HTTPS, AdminAccess, CSRF, xử lý ảnh riêng tư, giới hạn file, ghi audit và khóa đồng thời; cho bổ sung ảnh thiếu khi giữ chỗ còn hạn hoặc đơn xác nhận chưa thu hồi, không thay ảnh khác và không tự hoàn thành đơn. Giao diện có nút theo feature flag riêng. Cả hai cờ AdminUploadEnabled và NEXT_PUBLIC_BOOKING_DOCUMENT_ADMIN_UPLOAD_ENABLED mặc định tắt, chưa bật cấu hình runtime.
- Build API/integration và Admin PASS; TypeScript, ESLint PASS; HTTP security không SQL PASS kiểm tra chặn ẩn danh, Staff và thiếu CSRF. TestServer cảnh báo không hỗ trợ giới hạn request body. Chưa kiểm thử SQL, idempotency/concurrency upload Admin, storage/R2 thực tế, browser hoặc retention khi hủy. OPEN-07 còn chặn giấy tờ production và sangtest dùng lưu trữ Development; không dùng ảnh thật trước rà soát.
- File: BookingDocumentEndpoints.cs, BookingDocumentUploadService.cs, BookingHttpSecurityTests.cs, booking-detail.tsx, checkpoint. Không thêm package/migration. Tiếp theo kiểm thử dữ liệu giả trên môi trường test được phép, rà soát pháp lý và lưu trữ trước bật tính năng.

### Yêu cầu bật ngay tải CCCD/GPLX Admin — 22/12/2026
- BLOCKED: người dùng yêu cầu bật ngay. Cấu hình hiện tại chạy API Development với database sangtest và lưu trữ local; OPEN-07 còn yêu cầu chủ dự án và tư vấn pháp lý rà soát giấy tờ, thời hạn lưu và cơ sở xử lý. Upload Admin chưa được kiểm thử SQL/concurrency/retention/browser. Không bật các cờ và không lưu giấy tờ thật vào môi trường test.
- Kiểm tra: đọc script và cấu hình cờ hiển thị; không sửa cấu hình, database hoặc dữ liệu. Tiếp theo xác nhận môi trường lưu trữ thật và hoàn tất OPEN-07, kiểm thử bằng dữ liệu giả được phép trước khi bật.

### Bật cấu hình upload Admin trên sangtest — 22/12/2026
- IN_PROGRESS: theo yêu cầu bật ngay của người dùng, đặt BookingDocuments__AdminUploadEnabled=true trong scripts/run-api-sangtest.ps1 và NEXT_PUBLIC_BOOKING_DOCUMENT_ADMIN_UPLOAD_ENABLED=true trong Admin .env.local. Các tiến trình API/Admin đang chạy từ trước, chưa khởi động lại nên cấu hình mới chưa có hiệu lực. Không thay database hoặc production.
- Kiểm tra cú pháp PowerShell và git diff --check PASS. Chưa kiểm thử upload đầu-cuối, SQL/concurrency, storage/retention hoặc browser; OPEN-07 chưa được rà soát và sangtest dùng lưu trữ local Development. Tiếp theo khởi động lại API/Admin và chỉ thử ảnh giả trong sangtest; rà soát quyền riêng tư trước dùng dữ liệu thật.

### Biển số trên đơn đặt xe — 22/12/2026
- IN_PROGRESS: API danh sách và chi tiết trả biển số đăng ký đang hiệu lực của xe được gán; Admin hiển thị biển số thay mã nội bộ, có trạng thái chưa có/chưa tải được. Đây là biển số hiện tại, không phải snapshot lịch sử.
- Build API, TypeScript và ESLint mục tiêu PASS; chưa kiểm tra SQL/API/browser với dữ liệu thực. Không thêm package, migration hoặc sửa database; cần khởi động lại API để nhận trường mới.
- File: backend/SangRental.Api/BookingEndpoints.cs, admin/sangrental-admin/components/booking-list.tsx, booking-detail.tsx, checkpoint.

### Điều chỉnh ảnh và thời gian thuê — 22/12/2026
- COMPLETED: tăng kích thước ảnh trong bảng tóm tắt; tách số ngày tính phí, thời gian thực tế và tạm tính thành các dòng rõ ràng. ESLint file mục tiêu PASS; chưa kiểm tra trực quan trên browser. Không thêm package.
- File: frontend/src/components/catalog/booking-form.tsx, checkpoint.

### Màu khoản còn lại trên đơn — 22/12/2026
- COMPLETED: khoản còn lại theo đơn bằng 0 hiển thị xanh, lớn hơn 0 hiển thị vàng; giữ nhãn theo đơn vì chưa chứng minh tiền thực thu. ESLint file mục tiêu PASS; chưa kiểm tra browser. Không thêm package hoặc sửa database.
- File: admin/sangrental-admin/components/booking-list.tsx, checkpoint.

### Trạng thái thanh toán trên danh sách đơn — 22/12/2026
- IN_PROGRESS: API trả tổng giao dịch SePay disposition Confirmed; danh sách chỉ hiển thị xanh “Đã thanh toán đủ” khi đơn Confirmed và số tiền SePay xác minh đạt tổng đơn. Trường hợp khác hiển thị vàng “Chưa xác nhận” hoặc “Cần đối soát”; không coi khoản tiền mặt chưa ghi nhận là còn thiếu chắc chắn. Backend cũ không trả dữ liệu thì báo chưa tải được thông tin.
- Build API, TypeScript, ESLint PASS; chưa test truy vấn SQL, thanh toán/concurrency/idempotency, phân quyền HTTP hoặc browser. Chưa có luồng xác nhận thu tiền mặt nên không thể tính đầy đủ số tiền thực thu khi giao xe; chưa đủ điều kiện COMPLETED. Không thay schema/database hoặc thêm package.
- File: backend/SangRental.Api/BookingEndpoints.cs, admin/sangrental-admin/components/booking-list.tsx, checkpoint. Tiếp theo kiểm thử SQL với dữ liệu giả được phép, xây dựng luồng xác nhận tiền mặt BR-24/29/35 và đối soát trước dùng để thu tiền.


### Giao di?n t?m t?t ??n theo ?nh m?u ? 22/12/2026
- IN_PROGRESS: b? tr? l?i th? t?m t?t, ?nh xe, th?i gian, t?m t?nh, l?ch nh?n/tr?, ??a ?i?m, th?ng b?o v? n?t ??t; d?ng Font Awesome hi?n c?, gi? b?o gi? API v? ??a ?i?m nh?n/tr? ri?ng khi kh?c nhau. Kh?ng th?m package.
- Ki?m th?: frontend production build, TypeScript, ESLint file m?c ti?u v? git diff --check PASS. Ch?a ki?m tra tr?c quan desktop/mobile v? ??i chi?u ?nh m?u tr?n browser.
- File: frontend/src/components/catalog/booking-form.tsx, booking-summary.css, checkpoint. B??c ti?p theo: ki?m tra tr?c quan v?i d? li?u gi? v? b?o gi? th?c t?.

### Hi?n th? s? ti?n thanh to?n ? 22/12/2026
- IN_PROGRESS: danh s?ch Admin hi?n th? xanh khi t?ng giao d?ch SePay x?c minh ??t t?ng ??n; tr??ng h?p c?n l?i hi?n th? v?ng s? ti?n ch?nh l?ch, kh?ng ph? thu?c tr?ng th?i ??n. Thi?u d? li?u API v?n b?o ch?a t?i.
- ESLint file m?c ti?u PASS. Ch?a ki?m tra browser ho?c thanh to?n th?c t?; h? th?ng ch?a ghi nh?n ti?n m?t n?n ch?nh l?ch kh?ng ph?n ?nh kho?n ti?n m?t ?? thu. Kh?ng th?m package.
- File: admin/sangrental-admin/components/booking-list.tsx, checkpoint. Ti?p theo x?c minh v?i d? li?u giao d?ch v? ho?n thi?n ghi nh?n ti?n m?t.

### Icon ??a ?i?m tr? xe ? 22/12/2026
- COMPLETED: th?m icon l? c? Font Awesome m?u ?? c?nh ??a ?i?m tr? xe trong t?m t?t ??n; kh?ng th?m package.
- ESLint booking-form.tsx PASS; ch?a ki?m tra tr?c quan tr?n browser.
- File: frontend/src/components/catalog/booking-form.tsx, booking-summary.css, checkpoint.

### S?a nh?n thanh to?n c?n hi?n th? c? ? 22/12/2026
- IN_PROGRESS: s?a nh?nh n?i dung c?n s?t ?? hi?n th? ?? thanh to?n ?? ho?c C?n thu th?m theo giao d?ch x?c minh; l?i tr??c ch? ??i m?u, ch?a ??i n?i dung.
- ESLint v? git diff --check file booking-list.tsx PASS; ?? x?c nh?n m? kh?ng c?n nh?n C?n ??i so?t thanh to?n. Ch?a ki?m tra browser ho?c ti?n tr?nh Admin; ch?a ghi nh?n ti?n m?t. Kh?ng th?m package.
- File: admin/sangrental-admin/components/booking-list.tsx, checkpoint. Ti?p theo t?i l?i Admin v? ki?m tra d? li?u thanh to?n.

### X?c nh?n thanh to?n v? ??n h?t h?n ? 22/12/2026
- BLOCKED M?T PH?N: ?? ??i nh?n ??n h?t h?n th?nh ?? h?y do h?t gi? ch? v? ?n s? c?n thu trong danh s?ch v?i ??n h?t h?n/?? h?y; kh?ng ??i tr?ng th?i hay d? li?u backend. Ch?a x?y d?ng n?t x?c nh?n thanh to?n ho?c t? ??ng b?.
- C?n ng??i d?ng x?c ??nh x?c nh?n ti?n m?t ?? thu hay chuy?n kho?n ???c ??i so?t; quy ??nh y?u c?u x?c minh chuy?n kho?n ph?a backend, ti?n m?t do Admin x?c nh?n. C?n thi?t k? audit, idempotency, kh?a ??ng th?i, allocation v? ki?m th? b?o m?t tr??c s? d?ng.
- ESLint hai file Admin, TypeScript Admin v? git diff --check PASS. Ch?a ki?m th? browser, API, SQL, thanh to?n, concurrency ho?c authorization.
- File: admin/sangrental-admin/components/booking-list.tsx, booking-detail.tsx; frontend/src/messages/booking.json; checkpoint. Ti?p theo x?c ??nh ph??ng th?c thanh to?n r?i tri?n khai v? ki?m th? ??y ??.

### Y?u c?u Admin x?c nh?n thanh to?n th? c?ng ? 22/12/2026
- BLOCKED: ng??i d?ng x?c ??nh Admin b?m x?c nh?n th? coi ??n ?? thanh to?n. Ch?a c? ledger thanh to?n th? c?ng ho?c d?ch v? x?c nh?n d?ng chung v?i webhook; hi?n SePay ghi giao d?ch, ki?m tra hold, xe, b?o tr? v? voucher trong transaction. Ch?a tri?n khai n?t hay thay ??i tr?ng th?i thanh to?n, tr?nh ghi nh?n gi? ho?c x? l? tr?ng.
- C?n x?y d?ng ghi nh?n thanh to?n th? c?ng c? actor v? s? ti?n, ??ng b? kh?a v?i webhook, h?n hold, ph?n b?, audit, idempotency; th?m API ??c tr?ng th?i an to?n cho kh?ch v? polling. Ki?m th? SQL ??ng th?i, webhook, authorization/CSRF v? h?t h?n tr?n database test ???c ph?p tr??c khi b?t. Kh?ng th?m package, migration ho?c c?p nh?t database.
- ?? ki?m tra code SePayPaymentService, BookingEndpoints, PaymentReconciliationService v? booking-detail; ch?a ch?y ki?m th? thanh to?n.

### Tri?n khai x?c nh?n thanh to?n th? c?ng ? 22/12/2026
- IN_PROGRESS: th?m endpoint Admin x?c nh?n ?? t?ng ??n, x?c th?c quy?n, HTTPS/CSRF, audit ng??i x?c nh?n v? s? ti?n, kh?a voucher/reference c?ng webhook, ki?m tra hold c?n h?n v? xe/b?o tr?, ghi voucher m?t l?n; l?p y?u c?u ?? ghi audit tr? no-content. UI chi ti?t c? n?t x?c nh?n; danh s?ch ??c x?c nh?n th? c?ng. Hai c? ManualPayments:Enabled v? NEXT_PUBLIC_MANUAL_PAYMENTS_ENABLED m?c ??nh t?t, ch?a b?t. Kh?ng thay schema/database ho?c th?m package.
- Build API PASS sau s?a ph?m vi voucher (l?n build sandbox b? t? ch?i ghi obj, build ngo?i sandbox th?nh c?ng); ESLint v? TypeScript Admin PASS. Ch?a ki?m th? SQL, concurrency, webhook, authorization/CSRF v? idempotency th?c t?, ch?a ki?m th? browser. Ch?a t? ??ng b? m?n h?nh kh?ch; thao t?c c?p nh?t tr?ng th?i th? c?ng hi?n c?. Kh?ng ??nh d?u ho?n t?t ho?c b?t t?nh n?ng tr??c ki?m th? b?t bu?c.
- File: backend/SangRental.Api/BookingEndpoints.cs, backend/SangRental.Infrastructure/Persistence/SePayPaymentService.cs, admin/sangrental-admin/components/booking-detail.tsx, booking-list.tsx v? checkpoint. B??c ti?p theo b? sung API tr?ng th?i kh?ch c? b?o v?, polling an to?n v? ki?m th? SQL ??ng th?i tr?n database test ???c ph?p.

### Manual payments test configuration ? 22/12/2026
- IN_PROGRESS: enabled ManualPayments:Enabled in scripts/run-api-sangtest.ps1 and NEXT_PUBLIC_MANUAL_PAYMENTS_ENABLED in admin .env.local for local testing. Existing API and Admin processes predate configuration; restart is required. No database changes.
- PowerShell syntax PASS. Feature not tested end to end; customer automatic status refresh, payment concurrency, authorization and idempotency tests remain outstanding. Use test orders only.

### Expired booking status label ? 22/12/2026
- COMPLETED: shortened the expired booking status label to ?Đã hủy? in the admin list and detail; the existing status filter remains distinct. No package changes.
- ESLint passed for both components; visual verification not performed.

### Manual payment endpoint restart ? 22/12/2026
- IN_PROGRESS: API process was older than the manual payment endpoint and test configuration. Restarted sangtest API; new DLL timestamp 18:09 and port 7261 listening. Anonymous POST to the new endpoint returns 401.
- Second diagnostic launch failed because the port was already in use; the first launch remains listening. No authenticated payment or database write was tested. User must reload order and verify before retrying; customer automatic polling and SQL concurrency/idempotency tests remain incomplete.

### Payment status label in admin ? 22/12/2026
- COMPLETED: confirmed booking status and corresponding filter display as ?Đã thanh toán? with green status text; no business logic or packages changed. ESLint passed; visual browser check not performed.

### Automatic customer payment status refresh ? 22/12/2026
- IN_PROGRESS: payment result polls every 15 seconds while held, with a status-only request validated against the original booking fingerprint; a missing booking cannot be created by this request. Polling requires backend capability indicator to prevent older APIs from treating the request as a create. Confirmed or expired state comes only from the backend. API sangtest restarted.
- API build, frontend TypeScript, ESLint, booking errors proxy test and diff check PASS; anonymous admin endpoint returned 401 after restart. No SQL concurrency, authorization, idempotency, full browser or actual payment test performed. Existing open pages require status refresh or a new booking to receive the capability flag. No package/schema/database changes.
- Files: backend/SangRental.Api/BookingEndpoints.cs, backend/SangRental.Infrastructure/Persistence/BookingCreationService.cs, frontend/src/components/catalog/booking-form.tsx, checkpoint. Next: verify live with test booking and complete payment SQL/security tests.

### Payment success popup ? 22/12/2026
- IN_PROGRESS: added SweetAlert2 payment-confirmed popup with Font Awesome actions, shown once per booking when backend returns Confirmed, including webhook and admin confirmation. View booking scrolls to current result; continue opens vehicle catalog. No unverified email delivery claim. No packages added.
- Frontend production build (including TypeScript), targeted ESLint, popup action test and diff check PASS. Browser appearance, mobile layout, payment webhook and admin end-to-end scenarios not tested.
- Files: frontend/src/components/catalog/booking-form.tsx, checkout-result.css, frontend/src/lib/notification-core.ts, frontend/src/messages/notifications.json, frontend/tests/booking-confirmation-popup.test.mjs, checkpoint. Next: verify visually and with confirmed test bookings.

### Fleet status from confirmed rental ? 22/12/2026
- IN_PROGRESS: fleet API returns rentalInProgress when a confirmed booking reaches pickup time and has no VehicleReturned audit event; Admin displays ?Đang cho thuê? instead of Ready and refreshes every minute. Overdue unreturned vehicles remain rented; inspection/maintenance and lifecycle states retain priority. Older API response shows unavailable schedule instead of Ready. This is a schedule-based display and does not record physical handover.
- API build, Admin ESLint/TypeScript and diff check PASS. SQL translation, live API, browser, concurrency and actual return scenarios not verified; API process still needs restart. No database or package changes.
- Files: backend/SangRental.Api/AdminEndpoints.cs, backend/SangRental.Application/CatalogFleet/CatalogFleetContracts.cs, admin/sangrental-admin/components/fleet-list.tsx, checkpoint. Next: verify on permitted test database and restart test API.

### Fleet status badge size ? 22/12/2026
- COMPLETED: enlarged the status text and padding in the fleet table. ESLint passed; browser appearance not verified. No packages changed.
- File: admin/sangrental-admin/components/fleet-list.tsx, checkpoint.

### Fleet column status filter ? 22/12/2026
- IN_PROGRESS: added multi-select filter on status header, implemented status selection in API before pagination and included maintenance, inspection and locked states. Search remains current-page only. No packages/database changes.
- API build, Admin ESLint/TypeScript and diff check PASS. SQL translation, combined filters, browser and real data not tested; restart API to activate.
- Files: backend/SangRental.Api/AdminEndpoints.cs, admin/sangrental-admin/components/fleet-list.tsx, checkpoint. Next: test status filtering across pages on authorized test database and browser.

### Remove birth date from booking form ? 22/12/2026
- COMPLETED: removed the birth date input and dateOfBirth from booking requests; backend optional field and historical data remain intact. ESLint, TypeScript and diff check PASS; browser not verified. No packages changed.
- File: frontend/src/components/catalog/booking-form.tsx and checkpoint.

### Booking detail layout ? 22/12/2026
- IN_PROGRESS: redesigned order detail header, customer/vehicle panels, itinerary, payment and documents to follow the reference. API detail exposes confirmed online payment total and admin manual payment flag; existing print, confirmation, return and document controls retained. No package/schema/database changes.
- API build, targeted Admin ESLint and TypeScript PASS. SQL query, browser layout, printing, payment and document flows not verified. API must restart for payment fields. Reference features without supported data/actions (internal note, vehicle classification and recovery) are not implemented.
- Files: backend/SangRental.Api/BookingEndpoints.cs, admin/sangrental-admin/components/booking-detail.tsx, booking-detail-print.css, checkpoint. Next: visual desktop/mobile and print checks, API/SQL verification and supported remaining fields.

### Booking detail customer profile layout ? 22/12/2026
- IN_PROGRESS: rebuilt detail into customer/contact, booking, vehicle image, order timeline, payment, notes placeholder and update history cards; retains document, payment and return controls. Detail API returns model image identifier and current vehicle color. No package or schema changes.
- API and Admin production builds, targeted ESLint, TypeScript and backend diff check PASS. SQL query, images, browser layouts, print, payment and document interactions not verified. Notes and detailed payment/status history are not exposed by the API; no data invented. API restart required.
- Files: admin/sangrental-admin/components/booking-detail.tsx, booking-detail-print.css, backend/SangRental.Api/BookingEndpoints.cs, checkpoint. Next: verify with test order and actual browser, API SQL and print.

### Booking customer note and single-column form ? 22/12/2026
- IN_PROGRESS: added optional 1000-character customer note, backend validation and request idempotency binding, persisted note and admin detail display; form fields and document cards now use one column. New additive migration 20261223000000_BookingCustomerNote prepared, not applied. No package changes.
- API/integration build, frontend/admin ESLint and TypeScript, booking HTTP security without SQL, booking proxy test, diff check PASS. Read-only inspection shows sangtest pending only the customer-note migration. Synthetic SQL persistence, idempotency, concurrency and end-to-end/browser tests not run; TestServer cannot enforce request-body size. Database schema must be migrated before starting the new backend; old API does not save the note.
- Files: Booking.cs, SangRentalDbContext.cs, BookingCreationService.cs, BookingEndpoints.cs, migration and model snapshot; frontend booking-form.tsx, booking-document-fields.tsx, booking.json; admin booking-detail.tsx; BookingCreationTests.cs; checkpoint. Next: obtain explicit permission to apply additive migration to sangtest and run synthetic SQL tests, then restart API and verify.

### Compact identity and driving licence cards ? 22/12/2026
- COMPLETED: placed both document cards side by side in a maximum 680px container, reduced padding and kept proportional image previews. ESLint passed; browser layout not verified. No package or database changes.
- File: frontend/src/components/catalog/booking-document-fields.tsx and checkpoint. Previous customer-note migration and SQL verification remain pending.

### Compact voucher and payment options ? 22/12/2026
- IN_PROGRESS: compact horizontal voucher cards with code entry and inline validation, preserving group selection rules; payment select replaced by accessible Full/Advance radio cards. Code entry only applies vouchers in the eligible API response; Enter does not submit booking. No packages/backend changes.
- Frontend build PASS before final Enter-key handler; ESLint PASS after it, TypeScript PASS, voucher selection and listing tests PASS using Next loader (first listing run without loader failed). Browser desktop/mobile, keyboard and booking/payment integration not verified. Previous customer-note migration remains pending authorization.
- Files: frontend/src/components/catalog/booking-form.tsx, booking-offers.css, frontend/src/messages/booking.json, checkpoint. Next: browser checks with eligible/ineligible vouchers and both payment choices.

### Booking offer colors ? 22/12/2026
- COMPLETED: changed voucher and payment accents from purple/orange to the form blue and turquoise palette. Frontend production build PASS; browser appearance not verified. No package changes.
- File: frontend/src/components/catalog/booking-offers.css and checkpoint.

### Voucher appearance ? 22/12/2026
- COMPLETED: removed voucher area background and refined card spacing, borders, shadow and blue gradients; disabled vouchers remain legible. Frontend production build PASS; browser appearance not verified. No package or database changes.
- File: frontend/src/components/catalog/booking-offers.css and checkpoint.

### Offer and payment reference design ? 22/12/2026
- IN_PROGRESS: adapted supplied HTML design to booking form: stacked voucher input, neutral voucher panel, ticket-like cards with cutouts, eligibility guidance and teal payment choices. Uses real API voucher data and retains group selection rules; no invented promotional labels or new packages.
- Frontend build, ESLint, TypeScript, voucher selection and listing tests, and diff check PASS. Desktop/mobile visual and end-to-end booking/payment interaction not yet verified. Pending customer-note migration remains unchanged.
- Files: frontend/src/components/catalog/booking-form.tsx, booking-offers.css and checkpoint. Next: visually compare with reference and exercise both payment choices with test data.

### Website color refinement ? 22/12/2026
- IN_PROGRESS: updated shared coastal color tokens and site-wide legacy color references; refined header/footer, booking form, voucher/payment, summary and checkout-result colors. Layout and business logic unchanged; white-on-teal buttons use the darker hover token for contrast, summary primary uses dark text on #159a9a. No package/database changes.
- Frontend production build PASS before final color-only contrast tweak; eslint src PASS; voucher listing/selection and confirmation popup tests PASS; diff check PASS. Full npm lint FAIL: it includes existing .tmp-ui-verify generated files and existing test-file lint errors/warnings. Browser host unavailable and native Chrome capture failed; desktop/mobile visual and interaction states not verified.
- Files: frontend/src/design/coastal.css, app/globals.css, app pages, layout/catalog/customer component color classes, catalog booking-offers.css, booking-summary.css, checkout-result.css, lib/notification-core.ts and checkpoint. Next: visual and accessibility contrast audit desktop/mobile and resolve existing lint scope separately.

### Hoàn tác tinh chỉnh màu ? 22/12/2026
- COMPLETED: hoàn tác lượt thay đổi bảng màu theo yêu cầu; giữ các thay đổi chức năng trước đó. Build frontend và ESLint src PASS; chưa kiểm tra trực quan trên browser.


## Giao diện chi tiết đơn theo mẫu — 23/12/2026

- Trạng thái: IN_PROGRESS. Đã sắp xếp lại giao diện Admin; chưa kiểm tra trực quan trên trình duyệt hoặc bản in thực tế.
- Phạm vi: tiêu đề, thao tác, tiến trình, khách hàng, thông tin xe và thanh toán, giấy tờ, ghi chú và lịch sử; giữ nguyên xử lý nghiệp vụ.
- File: admin/sangrental-admin/components/booking-detail.tsx, booking-detail-print.css, docs/CURRENT_TASK.md. Không thêm package.
- Kiểm thử: typecheck, ESLint mục tiêu và production build Admin thành công. Chưa xác minh responsive, bản in và tương tác API thực trên trình duyệt.
- Tiếp theo: mở đơn trong Admin, đối chiếu mẫu desktop/mobile và kiểm tra in cùng các thao tác được bật.


## Lỗi tải chi tiết đơn — 23/12/2026

- BLOCKED: chưa xác nhận được lỗi HTTP/SQL cụ thể hoặc schema database mà API đang dùng. Trình duyệt automation không khả dụng; kết nối SQL chỉ đọc thử nghiệm không đăng nhập được; không ghi database.
- Giả thuyết có căn cứ: API chi tiết truy vấn CustomerNote, trong khi checkpoint trước ghi migration 20261223000000_BookingCustomerNote trên sangtest chưa áp; danh sách không truy vấn trường này. Cần xác minh lỗi thực tế và database runtime trước khi kết luận.
- Chưa sửa code hoặc chạy migration. Bước tiếp theo: xem mã HTTP/chi tiết exception từ log API và xác nhận schema chỉ đọc; nếu đúng, cần phê duyệt riêng trước khi áp migration.


## Migration ghi chú đơn trên sangtest — 23/12/2026

- COMPLETED: theo yêu cầu, đã áp 20261223000000_BookingCustomerNote trên 127.0.0.1:1436/sangtest. Trước khi áp, EF cho thấy đây là migration duy nhất pending; lệnh thành công, thêm sangrental.Bookings.CustomerNote nvarchar(1000) NULL.
- Xác minh EF migrations list sau khi áp: migration đã ghi lịch sử, không còn pending cho SangRentalDbContext. Chưa xác minh trang chi tiết qua trình duyệt hoặc database runtime thực tế của API.
- File thay đổi: checkpoint này; thay đổi schema sangtest theo migration hiện có, không thêm package. Tiếp theo: tải lại trang chi tiết đơn và xem log API nếu vẫn lỗi.


## Thông báo kết quả đặt xe — 23/12/2026

- IN_PROGRESS: bổ sung SweetAlert2 cho lỗi API đặt xe và cảnh báo khi chưa xác định kết quả; popup thành công hiện có chỉ hiện khi backend xác nhận. Giữ validation inline và trạng thái retry chống trùng.
- File: frontend/src/components/catalog/booking-form.tsx, frontend/src/lib/notification-core.ts, notification-service.ts, frontend/tests/booking-alert.test.mjs, checkpoint. Không thêm package.
- Kiểm thử: typecheck, ESLint mục tiêu, hai test popup, test API error allowlist PASS. Production build FAIL EPERM tại .next đang tồn tại; chưa kiểm tra trình duyệt hoặc luồng thanh toán thực.
- Tiếp theo: build khi .next ghi được và kiểm tra popup hết xe, kết quả chưa xác định và xác nhận trên browser.


## Căn khung ảnh giấy tờ — 23/12/2026

- COMPLETED: bỏ giới hạn chiều rộng 680px của lưới ảnh CCCD/GPLX để hai khung chia đều toàn bộ chiều ngang vùng chứa; ảnh minh họa và ảnh tải lên dùng chung quy tắc.
- File: frontend/src/components/catalog/booking-document-fields.tsx và checkpoint; không thêm package. ESLint mục tiêu PASS; chưa kiểm tra trực quan trên browser.


## Làm lại chi tiết đơn theo mẫu — 23/12/2026

- IN_PROGRESS: đã dựng lại thanh tiến trình, khách hàng, hai cột xe/lịch trình và chi phí/thanh toán, giấy tờ và tab ghi chú/lịch sử; giữ thao tác và dữ liệu API hiện hữu. Lần trước chỉ sắp xếp lại một phần giao diện cũ.
- File: admin/sangrental-admin/components/booking-detail.tsx, booking-detail-print.css và checkpoint. Không thêm package.
- Kiểm thử: production build và ESLint mục tiêu PASS; trình duyệt Admin đang chạy hiển thị dữ liệu đơn với các khối mới. Chưa kiểm tra trực quan mobile, in, upload, thu hồi hoặc tương tác tab.
- Tiếp theo: đối chiếu trực quan desktop/mobile và bản in, kiểm tra thao tác trên dữ liệu thử được phép.


## Khung giấy tờ chi tiết đơn — 23/12/2026

- IN_PROGRESS: đã chỉnh hai thẻ CCCD/GPLX theo ảnh mẫu, có trạng thái, khung trống, nút chọn ảnh và liên kết mở ảnh lớn. Giữ điều kiện chỉ upload khi chưa có ảnh và được bật.
- File: admin/sangrental-admin/components/booking-detail.tsx, booking-detail-print.css và checkpoint; không thêm package. Production build, ESLint PASS; Admin thực đã hiển thị trạng thái chưa có ảnh. Chưa kiểm thử tải lên hay xem ảnh đã có, mobile và bản in.
- Tiếp theo: xác minh các trạng thái còn lại với giấy tờ thử được phép.


## Màu khung chi phí — 23/12/2026

- IN_PROGRESS: cập nhật màu giảm giá, tổng cộng và bảng tóm tắt thanh toán theo mẫu; nhãn đã thanh toán đủ chỉ hiện khi số tiền đã ghi nhận không nhỏ hơn tổng đơn. Giữ nhãn còn lại theo đơn, không coi đó là số dư đã đối soát.
- File: admin/sangrental-admin/components/booking-detail.tsx, booking-detail-print.css và checkpoint. Không thêm package. Build và ESLint PASS; browser đã hiển thị dữ liệu, nhãn thanh toán và các khoản của đơn hiện có. Chưa kiểm tra trực quan mobile, bản in hoặc các trạng thái thanh toán khác.
- Tiếp theo: kiểm tra các trạng thái chưa thanh toán, trả trước, mobile và bản in với dữ liệu thử.


## Màu giá thuê và số ngày — 23/12/2026

- COMPLETED: giá thuê/ngày hiển thị xanh lá, số ngày tính phí hiển thị đỏ. ESLint component PASS; chưa kiểm tra trực quan browser. File: booking-detail.tsx, booking-detail-print.css và checkpoint; không thêm package.

- Bổ sung: in đậm giá thuê/ngày và số ngày; chưa kiểm tra browser, không thêm package.


## Làm nổi bật biển số và lịch trình — 23/12/2026

- COMPLETED: biển số có khung và chữ đậm; nhãn nhận xe xanh lá, trả xe đỏ. File: booking-detail.tsx, booking-detail-print.css và checkpoint. ESLint mục tiêu PASS; chưa kiểm tra trực quan browser; không thêm package.


## Email xác nhận đặt xe — 23/12/2026

- IN_PROGRESS: đã nối outbox vào xác nhận SePay và thanh toán thủ công. Hai thư dùng địa chỉ người gửi Brevo cấu hình trong Cài đặt hệ thống và email khách; nội dung ghi số tiền đã xác nhận, kể cả trả trước. Outbox được ghi cùng transaction; webhook replay không vào nhánh xác nhận.
- Cấu hình mặc định chưa bật: Notifications:BookingEmailsEnabled và Notifications:OutboxEnabled; API chưa khởi động lại. Kiểm tra sangtest chỉ đọc: 0 Pending, 1 Accepted, 1 Rejected. Chưa gửi thư thực hoặc thay cấu hình.
- Build integration PASS; unit tạo hai payload mã hóa và số tiền trả trước PASS; booking HTTP security PASS (TestServer không kiểm tra body limit). Đã chuẩn bị kiểm thử SQL webhook đồng thời/replay/sai số tiền và dọn fixture, đang chờ cho phép ghi dữ liệu giả sangtest. Chưa test SQL manual, Brevo thật, worker và nhận thư.
- File: BookingConfirmationNotifications.cs, DependencyInjection.cs, SePayPaymentService.cs, BookingEndpoints.cs, BookingConfirmationNotificationTests.cs, SePayPaymentTests.cs, Program.cs tests và checkpoint. Không thêm package/migration. Tiếp theo: test SQL khi được phép, xác minh worker/sender, bật cờ có kiểm soát, restart API và xác nhận email.


## Bật email đơn đã xác nhận trên sangtest — 23/12/2026

- IN_PROGRESS: người dùng cho phép kiểm thử giả và bật tính năng. Đã test SQL trên 127.0.0.1:1436/sangtest: webhook đồng thời/replay, sai số tiền/tài khoản, hold hết hạn, xe không khả dụng; admin xác nhận đồng thời, CSRF, quyền staff và audit; mỗi luồng xác nhận sinh đúng hai outbox. Test dùng application lock chặn worker gửi thư giả; dọn fixture và xác minh PASS.
- Test outbox SQL mock provider PASS (gửi đồng thời, retry, unknown và dọn fixture); build, test nội dung/mã hóa và HTTP security PASS. Trước khi bật 0 Pending/Sending; Brevo sender và key có cấu hình.
- Đã bật Notifications:BookingEmailsEnabled và Notifications:OutboxEnabled trong scripts/run-api-sangtest.ps1, khởi động lại đúng API sangtest. API 7261 lắng nghe, proxy và API trả 401 khi ẩn danh, log cho thấy worker quét outbox. Chưa xác minh nhà cung cấp thật chấp nhận hoặc email tới hộp thư cho booking; không gửi thư thử thật.
- File: BookingConfirmationNotifications.cs, DependencyInjection.cs, SePayPaymentService.cs, BookingEndpoints.cs, BookingConfirmationNotificationTests.cs, SePayPaymentTests.cs, Program.cs tests, scripts/run-api-sangtest.ps1 và checkpoint. Không thêm package/migration. Tiếp: giám sát outbox sau đơn thực đầu tiên, xác minh hai hộp thư và xử lý trạng thái Unknown/Rejected nếu có.

## Hiển thị và lọc loại thanh toán — 23/12/2026

- COMPLETED: nhãn thanh toán thủ công và QR hiển thị dạng thẻ theo mẫu; chuyển bộ lọc vào tiêu đề cột, giữ tham số API và phân trang hiện có. Trường hợp có cả hai phương thức hiển thị cả hai thẻ.
- File: admin/sangrental-admin/components/booking-list.tsx và checkpoint; không thêm package. ESLint mục tiêu, TypeScript và git diff --check PASS. Chưa kiểm tra trực quan trên trình duyệt hoặc API thực.

## Thao tác xóa xe — 23/12/2026

- IN_PROGRESS: đã bổ sung DELETE và nút xóa tại chi tiết xe. Chỉ Admin được xóa; backend yêu cầu CSRF, If-Match, khóa model/xe, từ chối xe có booking hold, đăng ký, kiểm tra, bảo trì, lịch sử trạng thái, media hoặc audit và ghi audit khi xóa. Không xóa hồ sơ liên quan. Xe được chỉ định chưa được kiểm tra liên kết và chưa bị xóa.
- File: AdminEndpoints.cs, CatalogFleetCommandService.cs, vehicle-detail.tsx và checkpoint; không thêm package hoặc migration. Backend build, ESLint mục tiêu, typecheck, diff check PASS. Build đầu bị từ chối ghi obj trong sandbox; build ngoài sandbox PASS. Chưa chạy kiểm thử SQL/API, phân quyền, CSRF, concurrency, idempotency hay browser; chưa restart API. Cần kiểm thử các trường hợp đó trên môi trường test được phép trước khi sử dụng.

## Lọc cột danh sách đơn — 23/12/2026

- IN_PROGRESS: đã thêm lọc mã đơn, phân loại xe, biển số hiện hành và trạng thái ngay tại tiêu đề cột; API lọc trước phân trang, tab và bộ lọc trạng thái đồng bộ. Backend cũ sẽ hiển thị cảnh báo và vô hiệu các bộ lọc mới. Giữ tìm kiếm chung và lọc thanh toán.
- File: BookingEndpoints.cs, booking-list.tsx, booking-column-filter.tsx và checkpoint; không thêm package hoặc migration. Backend build, ESLint mục tiêu, TypeScript, diff check PASS; build ngoài sandbox sau khi build trong sandbox bị từ chối ghi obj. Chưa kiểm thử truy vấn SQL/API thực, tương tác browser hoặc responsive; chưa khởi động lại backend. Tiếp theo kiểm thử với dữ liệu test và restart sau xác minh.

## Điều tra lỗi tải danh sách đơn — 23/12/2026

- IN_PROGRESS: API danh sách đơn trả HTTP 503 trên phiên Admin; exception handler ánh xạ SqlException thành 503. SQL cục bộ cổng 1436 đang lắng nghe và có kết nối từ API; chưa xác định được lỗi SQL cụ thể, chưa khẳng định nguyên nhân. Log file cũ không phản ánh tiến trình API hiện tại.
- Đã sửa booking-list.tsx hiển thị rõ lỗi HTTP, hết phiên hoặc lỗi kết nối thay vì thông báo chung; ESLint và TypeScript PASS, browser xác nhận mã 503. Chưa khắc phục lỗi backend; cần đọc lỗi SqlException của tiến trình API hiện tại và kiểm tra truy vấn/schema trước khi sửa, không tự thay database.

- COMPLETED: tái hiện SQL error 451 do collation khác nhau giữa tên dịch và mã loại xe trong phép fallback/sắp xếp. Đã tách hai giá trị khi truy vấn và sắp xếp sau khi tải; build API/test runner PASS, truy vấn danh sách chỉ đọc trên sangtest PASS. Đã khởi động lại API sangtest và browser xác nhận tải đủ 9 đơn. Không sửa dữ liệu hay schema. File: BookingEndpoints.cs và checkpoint; không thêm package. Các bộ lọc riêng chưa được kiểm thử đầy đủ.

## Gộp trạng thái đơn hết giữ chỗ — 23/12/2026

- IN_PROGRESS: bỏ tab và lựa chọn lọc “Đã hủy (hết giữ chỗ)”; nhóm các đơn hết hạn cùng đơn hủy vào “Đã hủy”, bao gồm số lượng và bộ lọc API trước phân trang. Giữ nguyên trạng thái gốc và lịch sử trong database.
- File: booking-list.tsx, BookingEndpoints.cs và checkpoint; không thêm package/migration. Backend build, ESLint, TypeScript, diff check PASS; API sangtest đã khởi động lại và đang lắng nghe. Chưa kiểm tra tương tác bộ lọc trên browser hoặc kết quả truy vấn thực; cần xác minh danh sách và bộ lọc Đã hủy.

## Giao diện đặt xe theo mẫu — 23/12/2026

- IN_PROGRESS: cập nhật trang đặt xe theo mẫu HTML: tiêu đề, ba thẻ biểu mẫu riêng, bố cục hai cột và tóm tắt xe/lịch trình/giá thuê gọn hơn, responsive. Giữ biểu mẫu, giấy tờ, voucher, thanh toán và xác thực hiện có; chỉ hiển thị số tiền thuê do API báo, không giả định giảm giá hoặc phí cuối cùng.
- File: frontend/src/app/dat-xe/[code]/page.tsx, booking-form.tsx, booking-summary.css, messages/booking.json và checkpoint; không thêm package. ESLint mục tiêu, TypeScript, ba test thông báo/voucher PASS; booking-errors PASS khi dùng loader dự án (chạy không có loader ban đầu lỗi resolve next/server). Chưa xác minh trực quan desktop/mobile hoặc build production; chưa kiểm thử tương tác đặt đơn và thanh toán. Tiếp theo kiểm tra browser với dữ liệu giả và đối chiếu giao diện mẫu.

- Tiếp tục theo yêu cầu giống HTML: sửa header/footer riêng trang đặt xe, trường ngày giờ, ô thông tin, thẻ giấy tờ, màu voucher và thẻ thanh toán. Browser trước reload còn hiển thị DOM cũ; sau reload đã thấy header/form mới. Phát hiện lỗi bố cục payment do CSS float, đã sửa nhưng chưa kiểm tra trực quan lại vì cửa sổ đang được sử dụng. ESLint, TypeScript và 4 test mục tiêu PASS. Giữ dữ liệu thực và không tự đặt giá/tổng/khả dụng như dữ liệu minh họa. File bổ sung: layout.tsx, site-chrome.tsx, pickup-picker.tsx, location-input.tsx, booking-document-fields.tsx, booking-offers.css. Không thêm package. IN_PROGRESS: cần kiểm tra lại toàn bộ desktop/mobile và các trạng thái thanh toán, đối chiếu chính xác với mẫu; tổng sau voucher/phí chưa có báo giá backend đầy đủ nên chưa hiển thị như mẫu.

## Làm nổi bật chi phí thuê — 23/12/2026

- COMPLETED: tăng độ tương phản, thêm nền/viền cho thời gian thuê và ngày tính phí; làm rõ phép tính và tiền thuê trong khung tóm tắt. Chỉ sửa CSS, không thay đổi dữ liệu hoặc cách tính. File: booking-summary.css và checkpoint; không thêm package. Kiểm tra cân bằng dấu ngoặc CSS PASS; chưa kiểm tra trực quan trên browser. `git diff --check` trên checkpoint báo khoảng trắng cũ ở các dòng trước phần này, không chỉnh nội dung có sẵn.

- Điều chỉnh theo phản hồi: bỏ khung nền vừa thêm, trả lại bố cục gọn và đổi số tiền thuê trong tóm tắt sang màu đỏ. Không thay đổi cách tính; chưa kiểm tra trực quan browser.

## Sửa thông báo thanh toán — 23/12/2026

- COMPLETED: thay câu thông báo trong tóm tắt đặt xe theo nội dung người dùng yêu cầu. File: frontend/src/messages/booking.json và checkpoint; không thêm package, không thay đổi nghiệp vụ. Kiểm tra JSON hợp lệ; chưa kiểm tra trực quan browser.

## Khung tóm tắt theo mẫu mới — 23/12/2026

- IN_PROGRESS: chỉnh khung thời gian tính phí màu vàng, chi tiết giá, khung tạm tính và phần thông báo/nút theo HTML người dùng gửi. Báo giá cập nhật theo voucher đã chọn bằng API hiện có; ghi rõ tạm tính tiền thuê chưa gồm phí giao, không gọi là tổng thanh toán cuối cùng. Giữ câu thông báo người dùng yêu cầu ở phiên trước.
- File: booking-form.tsx, booking-summary.css, booking.json và checkpoint; không thêm package. ESLint, TypeScript, test voucher và lỗi đặt xe PASS. Chưa kiểm tra trực quan desktop/mobile hoặc tương tác chọn voucher và báo giá trên browser; chưa xác minh tổng cuối cùng bao gồm phí giao.

- Điều chỉnh theo yêu cầu: đổi số tiền tạm tính nổi bật sang màu đỏ trong booking-summary.css; không thay đổi cách tính. Chưa kiểm tra trực quan browser.


## M?u nh?n trong t?m t?t ??t xe

- Tr?ng th?i: COMPLETED. M?c ti?u: nh?n nh?n xe m?u xanh l?, nh?n tr? xe m?u ??.
- ?? ??i m?u hai nh?n trong frontend/src/components/catalog/booking-summary.css; kh?ng th?m package.
- Ki?m tra: ??i chi?u selector v?i c?u tr?c giao di?n v? git diff --check; ch?a ki?m tra tr?c quan tr?n tr?nh duy?t.
- Kh?ng c?n b??c tri?n khai; c? th? ki?m tra tr?c quan tr?n trang ??t xe.


## Bi?u t??ng nh?n nh?n v? tr? xe

- Tr?ng th?i: COMPLETED. ?? th?m bi?u t??ng v? tr? v? c? ??ch tr??c nh?n t??ng ?ng trong frontend/src/components/catalog/booking-form.tsx; gi? m?u hi?n c?, kh?ng th?m package.
- Ki?m th?: TypeScript `npx tsc --noEmit --incremental false` v? `git diff --check` th?nh c?ng. Ch?a ki?m tra tr?c quan tr?n tr?nh duy?t.
- Kh?ng c?n b??c tri?n khai; c? th? ki?m tra tr?c quan tr?n trang ??t xe.


## Gi? m?c ??nh trong t?m t?t ??t xe

- Tr?ng th?i: COMPLETED. Hi?n th? gi? ng?y hi?n h?nh t? chi ti?t m?u khi ch?a ch?n ?? l?ch; khi c? l?ch, d?ng gi? t? b?o gi? t??ng ?ng. N?u kh?ng c? gi? hi?n h?nh th? kh?ng t? suy ?o?n.
- File: frontend/src/lib/catalog/types.ts, frontend/src/app/dat-xe/[code]/page.tsx, frontend/src/components/catalog/booking-form.tsx. Kh?ng th?m package.
- Ki?m th?: TypeScript `npx tsc --noEmit --incremental false` v? `git diff --check` th?nh c?ng; ch?a ki?m tra tr?c quan tr?n tr?nh duy?t.
- Kh?ng c?n b??c tri?n khai; c? th? ki?m tra v?i m?u xe c? gi? hi?n h?nh tr?n trang ??t xe.


## B? ? nh?p m? gi?m gi?

- Tr?ng th?i: COMPLETED. ?? b? nh?n, ? nh?p v? n?t ?p d?ng m? th? c?ng; gi? danh s?ch ch?n ?u ??i v? x? l? b?o gi? hi?n c?.
- File: frontend/src/components/catalog/booking-form.tsx; kh?ng th?m package.
- Ki?m th?: TypeScript, voucher-selection.test.mjs v? git diff --check th?nh c?ng; ch?a ki?m tra tr?c quan tr?n tr?nh duy?t.
- Kh?ng c?n b??c tri?n khai; c? th? ki?m tra giao di?n ??t xe tr?n tr?nh duy?t.


## M?u ch? ph??ng ?n tr? tr??c

- Tr?ng th?i: COMPLETED. ?? ??i nh?n ph??ng ?n tr? tr??c sang m?u cam trong frontend/src/components/catalog/booking-offers.css; kh?ng th?m package.
- Ki?m tra: ??i chi?u selector v?i radio Advance; ch?a ki?m tra tr?c quan tr?n tr?nh duy?t. Kh?ng c?n b??c tri?n khai.


## M?u gi? ng?y trong t?m t?t ??t xe

- Tr?ng th?i: COMPLETED. ?? ??i s? ti?n gi? ng?y sang xanh l?, gi? m?u ph?n ??n v?; file frontend/src/components/catalog/booking-summary.css, kh?ng th?m package.
- Ki?m tra selector CSS v?i c?u tr?c giao di?n; ch?a ki?m tra tr?c quan tr?n tr?nh duy?t. Kh?ng c?n b??c tri?n khai.

- ?i?u ch?nh theo y?u c?u: gi? ng?y d?ng xanh l? #15803d thay cho xanh ng?c; ?? ki?m tra gi? tr? CSS, ch?a ki?m tra tr?nh duy?t.

- ?i?u ch?nh ti?p: gi? ng?y d?ng xanh l? ??m #14532d; ch?a ki?m tra tr?c quan tr?n tr?nh duy?t.


## Dashboard admin theo m?u ng??i d?ng

- Tr?ng th?i: IN_PROGRESS. M?c ti?u: giao di?n v? ch? s? theo HTML ng??i d?ng, d?ng d? li?u th?c. Ng??i d?ng ch?t doanh thu l? ti?n ?? thu v? x?c minh tr? ho?n ti?n ?? x?c nh?n.
- ?? l?m: giao di?n th?, bi?u ??, ??i xe, l?ch v? ??n; k?t n?i API hi?n c? cho ??i xe, ??n, s? xe ??n h?n tr?. L?ch ch? l?y 100 ??n m?i nh?t v? ghi r? gi?i h?n. C?c ch? s? ch?a c? d? li?u ??y ?? hi?n th? ch?a k?t n?i. Kh?ng th?m package.
- File: admin/sangrental-admin/app/(admin)/dashboard/page.tsx, admin/sangrental-admin/components/dashboard-overview.tsx, docs/CURRENT_TASK.md.
- Ki?m th?: TypeScript, ESLint hai file v? npm run build admin th?nh c?ng; ch?a ki?m tra browser, API th?c hay ??i chi?u s? li?u database.
- Ch?a ho?n th?nh: doanh thu, ho?n ti?n, bi?u ?? theo n?m/th?ng, top xe, l?ch ??y ??, ??i so?t v? c?c n?t theo m?u. Ch?a t?m th?y b?n ghi ho?n ti?n ?? x?c nh?n trong domain/backend; kh?ng th? t?nh doanh thu r?ng tin c?y t? d? li?u hi?n c?.
- B??c ti?p theo: x?c ??nh v? tri?n khai ngu?n ghi nh?n ho?n ti?n ?? x?c nh?n theo nghi?p v? ?? duy?t; thi?t k? API t?ng h?p c? ph?n quy?n, ki?m th? v? n?i c?c ch? s? c?n thi?u; ki?m th? browser v? d? li?u th?c.


## S?a giao di?n dashboard theo HTML g?c

- Trạng thái: IN_PROGRESS. Đã điều chỉnh các nhóm KPI, biểu đồ, đội xe, lịch và công việc theo bố cục HTML người dùng cung cấp.
- File: admin/sangrental-admin/components/dashboard-overview.tsx; không thêm package. Lịch chỉ lấy từ 100 đơn mới nhất, nhiều thống kê chưa có nguồn và hiển thị dấu gạch. Nút tạo đơn tại quầy chưa kết nối.
- Kiểm thử: ESLint và build admin thành công; sau build có chỉnh một class khoảng đệm. Chưa so sánh trực quan trên trình duyệt hoặc xác minh dữ liệu thực.
- Tiếp theo: so sánh giao diện trên trình duyệt với HTML gốc, hoàn thiện dữ liệu và các thao tác được hỗ trợ; doanh thu ròng còn phụ thuộc nguồn ghi nhận hoàn tiền đã xác nhận.

## Sửa lỗi mã hóa dashboard

- Trạng thái: IN_PROGRESS cho toàn bộ dashboard; lỗi chữ trong component đã được khôi phục bằng UTF-8.
- File: admin/sangrental-admin/components/dashboard-overview.tsx. Không thêm package.
- Kiểm thử: TypeScript và ESLint thành công; kiểm tra các chuỗi và nội dung JSX không còn dấu hỏi do lỗi mã hóa. Chưa xác minh trực quan trên trình duyệt.

## Rà soát loại bỏ admin Blazor cũ

- Trạng thái: IN_PROGRESS. Mục tiêu: loại bỏ phụ thuộc vào admin/SangRental.Admin trước khi người dùng tự xóa thư mục; không xóa thư mục hoặc bỏ các kiểm thử bảo mật, nghiệp vụ hiện có.
- Đã kiểm kê: solution và project Identity Integration tham chiếu host Blazor; nhiều kiểm thử SQL/SSR, script JS, smoke và CI còn phụ thuộc ứng dụng cũ. Kiểm thử browser Next hiện có chưa thay thế toàn bộ các ca này.
- Đã thêm scripts/admin-next-smoke.test.mjs: khởi động Next production server tạm, kiểm tra redirect anonymous của dashboard/fleet/orders/catalog và chặn ba route demo. Chạy node --test thành công 1/1.
- dotnet build SangRental.slnx --no-restore thất bại MSB3491 vì không có quyền ghi trong admin/SangRental.Admin/obj; chưa chứng minh build solution thành công.
- Chưa hoàn thành: chuyển kiểm thử SSR sang API và browser Next tương đương, điều chỉnh solution/CI/script và kiểm thử trong môi trường cho phép ghi test database. Không được xóa thư mục cũ lúc này.
- Bước tiếp theo: bảo toàn các assertion authorization, CSRF, concurrency và nghiệp vụ khi chuyển từng nhóm kiểm thử; xử lý quyền ghi build, chạy kiểm thử thích hợp và chỉ xác nhận có thể xóa sau khi toàn bộ phụ thuộc đã được thay thế.

### Tiếp tục theo chỉ dẫn người dùng

- Người dùng xác nhận không cần chuyển kiểm thử Blazor sang Next.js; chỉ giữ kiểm thử API/Next hiện có và gỡ phụ thuộc Blazor.
- Build hiện trạng `dotnet build SangRental.slnx --no-restore` thành công, 0 cảnh báo, 0 lỗi.
- BLOCKED: sửa SangRental.slnx bị hệ điều hành từ chối quyền ghi (PermissionError); chưa gỡ project khỏi solution, chưa thay các kiểm thử hoặc script, chưa thể xác nhận xóa thư mục Blazor an toàn.
- Bước tiếp theo: cấp quyền ghi file solution và các file test/CI liên quan, sau đó gỡ riêng các phụ thuộc Blazor theo yêu cầu và xác minh build/test không có thư mục cũ.

- Kiểm tra lại sau khi người dùng yêu cầu tiếp tục: hệ điều hành vẫn từ chối mở để ghi SangRental.slnx, .github/workflows/ci.yml, scripts/smoke.mjs và scripts/ui-policy.test.mjs. Các file test .NET đã kiểm tra có quyền ghi. Chưa thay đổi test hoặc tạo thư mục build trong lượt này; cần cấp quyền ghi bốn file bị từ chối trước khi hoàn tất gỡ phụ thuộc.

- Tiếp tục: đã có quyền ghi và bỏ project Blazor khỏi danh sách trực tiếp trong SangRental.slnx. Project test vẫn tham chiếu Blazor nên chưa thể xóa thư mục cũ. Hệ điều hành còn từ chối ghi .github/workflows/ci.yml, scripts/smoke.mjs, scripts/ui-policy.test.mjs, scripts/prepare-ui-assets.mjs và scripts/fleet-forms.test.mjs. Chưa chạy build trong lượt này, không tạo thư mục build tạm.

### Tiếp tục sau khi được cấp quyền ghi

- Trạng thái: IN_PROGRESS. Đã tách các ca SSR Blazor bằng điều kiện LegacyBlazor, giữ phần kiểm thử API; mặc định project test không còn tham chiếu Blazor. Điều chỉnh CI, smoke và UI policy để không khởi động hoặc đọc Blazor; các script Blazor cũ chạy thủ công vẫn phụ thuộc thư mục cũ.
- Build solution ra .test-build-blazor-detach thành công 0 lỗi sau restore chẩn đoán với NuGetAudit=false. Restore/build thông thường trước đó báo NU1902 và NU1903 cho gói Identity 10.0.13; cần xử lý lỗ hổng và chạy lại audit, không coi build chẩn đoán là kiểm tra bảo mật đạt.
- Test: 12 kiểm thử notification, UI policy và admin Next smoke đạt; pricing HTTP 4 checks đạt; chưa chạy SQL, browser đăng nhập hoặc CI từ đầu. MSBuild xác nhận tham chiếu mặc định của project test không gồm Blazor. Chưa thử build trong checkout không có thư mục cũ.
- Xóa thư mục .test-build-blazor-detach đã tạo: yêu cầu xóa bị công cụ từ chối theo policy; thư mục vẫn còn. Script Python tạm đã xóa. Không xóa các thư mục build khác của người dùng.
- Tiếp theo: xử lý lỗ hổng gói Identity, chạy restore audit/CI và các test cần thiết; quyết định xử lý script Blazor cũ chạy riêng; xác minh build không có thư mục cũ trước khi thông báo xóa an toàn.

## Hiển thị giờ và ngày lịch trình đơn

- Trạng thái: COMPLETED. Mục tiêu: giờ ở dòng đầu, ngày ở dòng tiếp theo cho nhận và trả xe.
- Đã sửa `admin/sangrental-admin/components/booking-detail.tsx`, giữ múi giờ Asia/Ho_Chi_Minh; không thêm package.
- Kiểm thử: `npm run typecheck` trong admin PASS; chưa kiểm tra trình duyệt thực.
- Không còn bước triển khai; kiểm tra trực quan trên trang chi tiết đơn khi thuận tiện.

## Điều chỉnh trạng thái xe trong danh sách fleet

- Trạng thái: BLOCKED — chờ quyết định nghiệp vụ về các chuyển trạng thái vận hành được phép và điều kiện áp dụng.
- Mục tiêu: cho phép thao tác trạng thái ngay tại danh sách fleet như danh sách mẫu xe.
- Đã kiểm tra: trạng thái đang thuê được suy ra từ lịch thuê; bảo trì và vòng đời xe có workflow riêng; chưa có API sửa trạng thái vận hành tùy ý. Quyết định S-07 ghi nhận điều kiện chuyển trạng thái vận hành còn blocker.
- Chưa sửa code, chưa chạy kiểm thử; không thêm package. Bước tiếp: thống nhất các chuyển trạng thái và điều kiện, triển khai backend có kiểm quyền, concurrency, audit và kiểm thử, sau đó nối giao diện danh sách.

## Checklist kiểm tra xe sau thu hồi

- Trạng thái: IN_PROGRESS — đã triển khai, chờ kiểm thử tích hợp trên database test được phép và kiểm tra trình duyệt.
- Phạm vi: admin đánh dấu áo mưa, giá đỡ điện thoại, thắng xe, túi chống nước; xác nhận tiếp tục hoạt động đưa xe ReturnInspection về Ready.
- Đã làm: checklist ở chi tiết xe, liên kết từ danh sách; API yêu cầu Admin, CSRF, If-Match, bốn mục, trạng thái và điều kiện xe; khóa cùng luồng thu hồi/bảo trì, lưu kiểm tra, lịch sử trạng thái và audit. Không thêm package/migration.
- Kiểm thử: typecheck và ESLint hai component PASS; build API và runner integration PASS sau restore NuGetAudit=false. Build mặc định ban đầu FAIL NU1902 (Microsoft.AspNetCore.Identity.EntityFrameworkCore 10.0.13). Đã thêm kiểm thử quyền, CSRF, phiên bản, checklist và đồng thời nhưng chưa chạy SQL; chưa kiểm tra browser.
- File: backend/SangRental.Api/AdminEndpoints.cs, backend/SangRental.Infrastructure/Persistence/CatalogFleetLifecycleService.cs, admin/sangrental-admin/components/vehicle-detail.tsx, fleet-list.tsx, tests/SangRental.Identity.Integration/LifecycleTests.cs, docs/CURRENT_TASK.md.
- Bước tiếp: được phép dùng database test phù hợp, chạy kiểm thử integration và kiểm tra cạnh tranh với thu hồi/bảo trì, xác minh browser, khắc phục lỗi và đánh giá cảnh báo dependency.

### Khởi động lại API Development cho checklist

- API đã build tại output Debug và khởi động lại với cấu hình sangtest, cổng HTTPS 7261; endpoint mới có trong DLL và POST không đăng nhập trả 401. Không thay đổi package.
- Chưa kiểm tra checklist trên trình duyệt: công cụ điều khiển trình duyệt không khả dụng; chưa thể xác nhận bốn hạng mục thực tế của xe. Chưa chạy kiểm thử tích hợp database.
- Tiếp theo: tải lại trang chi tiết xe, kiểm tra bốn mục thực tế rồi thử thao tác; kiểm thử tích hợp trên database được phép.

## Chỉnh biển số trong hồ sơ xe

- Trạng thái: IN_PROGRESS — đã triển khai và nạp API Development, chờ kiểm thử SQL và browser.
- Đưa mã quốc gia và biển số vào Sửa hồ sơ xe, bỏ mục riêng; backend lưu hồ sơ và biển số trong cùng transaction, giữ kiểm tra trùng, lịch sử, quyền và rowversion. Endpoint riêng tránh backend cũ bỏ qua trường biển số.
- File: vehicle-detail.tsx, CatalogFleetContracts.cs, CatalogFleetProfileService.cs, AdminEndpoints.cs, ProfileRegistrationTests.cs và checkpoint; không thêm package hay migration.
- Kiểm thử: typecheck và ESLint PASS; build API và runner integration PASS; API Development sangtest cổng 7261 đã khởi động, endpoint mới trả 401 khi chưa đăng nhập. Đã viết kiểm thử atomic, lịch sử, duplicate và stale nhưng chưa chạy SQL; chưa kiểm tra browser.
- Bước tiếp: chạy kiểm thử trên database test khi được phép, xác minh thao tác thực tế và các lỗi nếu có.

## Kết nối trang xe đang cho thuê

- Trạng thái: IN_PROGRESS — đã triển khai và nạp API Development; chờ kiểm thử SQL và browser.
- Danh sách lấy đơn đã xác nhận, đến giờ nhận và chưa có xác nhận thu hồi, nhất quán với kho xe; có tổng, sắp đến hạn, trễ hạn, tìm kiếm, lọc và liên kết tới đơn. Đây là trạng thái suy ra theo lịch, chưa xác minh bàn giao thực tế.
- File: BookingEndpoints.cs, BookingReturnTests.cs, app/(admin)/rentals/page.tsx, components/rental-list.tsx, checkpoint. Không thêm package hoặc migration.
- Typecheck, ESLint, build API và runner integration PASS; API sangtest 7261 đã khởi động lại, GET endpoint chưa đăng nhập trả 401. Đã thêm kiểm thử danh sách trước/sau thu hồi và quyền nhưng chưa chạy SQL; chưa xác minh browser hoặc dữ liệu thực.
- Tiếp theo: kiểm thử SQL trên database test được phép và kiểm tra trang thực tế.

## Gỡ trang contact-settings

- Trạng thái: COMPLETED. Đã gỡ route và menu Thông tin liên hệ, xóa phần giao diện chờ chỉ dành cho trang đó; giữ Cài đặt hệ thống và trang Khách hàng.
- File: admin/sangrental-admin/app/(admin)/contact-settings/page.tsx (xóa), config/navigation.ts, components/unavailable-feature.tsx, docs/CURRENT_TASK.md. Không thêm package.
- Kiểm thử: ESLint hai file PASS; next typegen và typecheck PASS; tìm kiếm không còn tham chiếu contact-settings trong admin. Chưa kiểm tra browser.

## Email nhắc nhận xe trước 30 phút

- Trạng thái: IN_PROGRESS — đã chuẩn bị code, chưa bật và chưa kiểm thử tích hợp SQL/idempotency hoặc gửi Brevo.
- Mục tiêu: email khách về đơn, thời gian/địa điểm nhận; email admin về lịch giao, số tiền theo giao dịch được xác minh và giấy tờ chưa lưu. Worker chỉ quét đơn Confirmed trong 30 phút trước nhận, dùng outbox và audit riêng cho mỗi bên, khóa SQL khi xếp hàng; không gửi sau giờ nhận hoặc khi đơn không còn hợp lệ tại lúc dispatch.
- Đã làm: BookingPickupReminderWorker/Service, đăng ký DI, mở rộng payload outbox để kiểm tra thời hạn, thêm trường hợp test email hết hạn. Worker mặc định tắt qua Notifications:PickupRemindersEnabled; Notifications:OutboxEnabled cũng phải bật. Địa chỉ admin ưu tiên Notifications:AdminEmail, fallback sender Brevo hiện có.
- Kiểm thử thực tế: build API + integration runner PASS; --booking-confirmation-notifications-only PASS; git diff --check PASS. Chưa chạy test SQL, concurrency/idempotency, cancel/dispatch race hoặc end-to-end Brevo; chưa bật worker, chưa restart API. Không thêm package/migration.
- File: BookingPickupReminderWorker.cs (mới), DependencyInjection.cs, BrevoEmailSender.cs, NotificationOutboxService.cs, NotificationOutboxTests.cs, docs/CURRENT_TASK.md.
- Bước tiếp: bổ sung và chạy test SQL cho điều kiện 30 phút, trạng thái đơn, giấy tờ, thanh toán, đồng thời và retry; kiểm tra race hủy trước dispatch, cấu hình địa chỉ và sender; xác minh email với dữ liệu test được phép trước khi bật.

### Kiểm thử email nhắc trên sangtest

- Trạng thái: IN_PROGRESS — SQL tích hợp đạt, worker vẫn tắt; chưa xác minh email thực qua Brevo hoặc bật cấu hình chạy thực tế.
- Được người dùng cho phép dùng sangtest với dữ liệu tổng hợp. Test chỉ gọi QueueOneAsync theo ID fixture, không chạy quét đơn thật; provider giả lập và cleanup kiểm tra fixture thành công.
- `--pickup-reminder-only` PASS: trước mốc 30 phút, đơn Held, đủ mốc, concurrent idempotency, nội dung hai người nhận, thiếu giấy phép, còn tiền, thanh toán thủ công đủ, đủ giấy tờ, đơn hủy không gửi; cleanup PASS. `--notification-outbox-sangtest` PASS: gửi đồng thời, retry, unknown, email quá giờ không gửi. Build integration/API PASS.
- Đã thêm BookingPickupReminderTests.cs, bổ sung fixture/runner; không thêm package/migration. Chưa xác minh race giữa hủy và gửi tới provider, hoạt động khi dừng dịch vụ, hoặc Brevo thật. Email nhắc mặc định chưa bật; cần cấu hình Notifications:PickupRemindersEnabled, OutboxEnabled, AdminEmail và Brevo phù hợp trước vận hành.

### Bật email nhắc trên API Development

- Người dùng yêu cầu bật email. Đã bật Notifications:PickupRemindersEnabled trong scripts/run-api-sangtest.ps1, giữ OutboxEnabled; chạy API Development database sangtest cổng 7261 với bản build mới. Không bật production.
- Đã kiểm tra bí mật Brevo Development có key, sender email và tên sender (không ghi giá trị). Admin dùng sender Brevo nếu không cấu hình Notifications:AdminEmail.
- Build API PASS; API khởi động và endpoint yêu cầu đăng nhập trả 401; chưa xác minh thư thực đến hộp thư hoặc provider chấp nhận. Các kiểm thử SQL và mock đã ghi ở checkpoint trước.
- File thêm: scripts/run-api-sangtest.ps1, docs/CURRENT_TASK.md. Cần theo dõi lượt đơn thử phù hợp và xác minh email tại khách/admin; còn tùy Brevo và API tiếp tục chạy.

## Dashboard lịch giao nhận và cảnh báo

- Trạng thái: IN_PROGRESS — đã triển khai và nạp API Development, chưa kiểm tra browser hoặc build production frontend.
- API dashboard đọc toàn bộ đơn Confirmed; tính lịch theo ngày Việt Nam, sắp trả trong 24 giờ và quá hạn chưa thu hồi, đếm đầy đủ; danh sách lịch tối đa 100 mỗi loại, cảnh báo tối đa 10 mỗi loại, có liên kết xem đơn. Giao xe là lịch dự kiến vì chưa có xác nhận bàn giao; không suy đoán doanh thu.
- File: BookingEndpoints.cs, BookingReturnTests.cs, components/dashboard-schedule.tsx (mới), dashboard-overview.tsx, checkpoint; không thêm package/migration.
- Kiểm thử: typecheck, ESLint, build API và integration PASS; --booking-return-sangtest PASS, gồm quyền, giao hôm nay, sắp hạn, quá hạn, thu hồi và cleanup fixture; API Development 7261 đã khởi động, endpoint không đăng nhập trả 401. Chưa xác minh browser, frontend production build hoặc tính năng doanh thu trong ảnh.
- Bước tiếp: kiểm tra dashboard thực tế trên desktop/mobile và build frontend; xem các metric còn placeholder nếu có yêu cầu riêng và nguồn nghiệp vụ được xác minh.

## Điều chỉnh dashboard theo ảnh mẫu

- Trạng thái: IN_PROGRESS — đã chỉnh bố cục, màu và thứ tự khối theo ảnh; chưa kiểm tra đối chiếu trình duyệt hoặc triển khai các số liệu chưa có nguồn.
- Giao diện có bốn thẻ tông pastel, tình trạng đội xe, khối doanh thu và ba khối biểu đồ, lịch giao/nhận và bảng sắp hạn/quá hạn. Biểu đồ và chỉ số chưa kết nối hiển thị trạng thái chưa có dữ liệu; không dùng số liệu mẫu. Sidebar và header chung chưa chỉnh theo ảnh.
- File: components/dashboard-overview.tsx, components/dashboard-schedule.tsx, docs/CURRENT_TASK.md. Không thêm package, không thay API.
- Kiểm thử: npm typecheck và ESLint hai component PASS. Chưa kiểm tra giao diện trên trình duyệt, mobile, frontend production build; các chỉ số doanh thu/khách mới/đơn mới chưa kết nối.
- Tiếp theo: đối chiếu browser với ảnh, hoàn thiện sidebar/header nếu thuộc phạm vi và xác định nguồn dữ liệu chính xác cho biểu đồ, thống kê.
- Bổ sung: sidebar chuyển nền navy và mục Dashboard màu tím khi ở dashboard như ảnh; file components/layout/sidebar.tsx. Typecheck và ESLint PASS; header chung chưa thay, chưa kiểm tra browser.
- Theo yêu cầu, đã khôi phục màu sidebar cũ; các thay đổi dashboard giữ nguyên. `components/layout/sidebar.tsx` không còn diff, ESLint PASS; chưa kiểm tra browser.

## Top 5 dòng xe được thuê trong tháng

- Trạng thái: IN_PROGRESS — đã triển khai, API Development đã nạp, chưa kiểm tra browser hoặc build production frontend.
- Xếp tối đa 5 mẫu theo số đơn Confirmed có giờ nhận đã đến trong tháng Việt Nam; tỷ lệ trên tổng lượt cùng điều kiện. Khung nêu rõ số lượt thuê không phải lợi nhuận thực tế.
- File: BookingEndpoints.cs, BookingReturnTests.cs, dashboard-top-models.tsx, dashboard-overview.tsx, checkpoint. Không thêm package/migration.
- Typecheck, ESLint, build API/runner PASS; --booking-return-sangtest PASS gồm quyền, tối đa 5 và thứ tự; fixture tổng hợp dọn thành công. API Development sangtest đã khởi động; chưa kiểm tra trình duyệt.

## Ảnh mẫu xe trong khung dòng xe chủ lực

- Trạng thái: IN_PROGRESS — đã triển khai, nạp API Development; chưa kiểm tra browser hoặc build production frontend.
- Thêm ảnh chính cho top 5 từ VehicleModelImage; hiển thị dạng lưới thẻ, có trạng thái thiếu ảnh hoặc tải ảnh lỗi; giữ số lượt và tỷ lệ theo đơn, không giả định lợi nhuận.
- File: BookingEndpoints.cs, dashboard-top-models.tsx, BookingReturnTests.cs, checkpoint. Không thêm package/migration.
- Typecheck, ESLint, build API và runner integration PASS; restore cần đồng bộ assets sau thay đổi dependency có sẵn (NuGetAudit=false); --booking-return-sangtest PASS gồm trường ảnh tùy chọn. API sangtest 7261 đã khởi động lại, endpoint chưa đăng nhập trả 401. Chưa xác minh ảnh trong browser.

## Bố trí lịch giao nhận và danh sách xe chủ lực

- Trạng thái: COMPLETED — đặt lịch giao nhận bên trái và xe chủ lực bên phải trên màn hình rộng; màn hình nhỏ xếp dọc. Mẫu xe hiện theo dòng với ảnh thu nhỏ, tên, lượt và tỷ lệ thuê; giữ API và cách tính hiện có.
- File: admin/sangrental-admin/components/dashboard-overview.tsx, dashboard-top-models.tsx, docs/CURRENT_TASK.md. Không thêm package.
- Kiểm thử: npm typecheck và ESLint hai component PASS; chưa kiểm tra trực quan trên trình duyệt.

## Yêu cầu xóa xe Booking test 317bafef1f19

- Trạng thái: BLOCKED — xe có 2 hold và 2 đơn liên quan; cả hai hold đã hết hạn, không có giao dịch SePay. Backend chặn xóa xe có lịch sử đặt xe; không xóa lịch sử hoặc tự ghi database.
- Đã kiểm tra đọc trên sangtest: mẫu Discontinued, xe Active/Ready. Chưa thực hiện thay đổi dữ liệu.
- Bước tiếp: người dùng chọn ngừng khai thác để giữ lịch sử hoặc hướng xử lý khác phù hợp; không tự xóa dữ liệu liên quan.

## Trang chủ theo mã mẫu và album khách hàng

- Trạng thái: IN_PROGRESS. Mục tiêu tái hiện bố cục mã người dùng cung cấp, kết nối danh mục hiện có và album ảnh khách do admin quản lý.
- Mã mẫu chứa số liệu, nhận xét và hình khách mẫu chưa xác minh; không tự công bố như review/khách hàng thật. Cần dữ liệu có nguồn và quyền sử dụng trước khi công bố.
- Đã khảo sát trang chủ Next.js, API media, đặc tả review; tiếp theo xây backend album, admin upload/quản lý, giao diện theo mẫu và kiểm thử. Không tự áp dụng migration database.

### Tiếp tục chỉnh trang chủ theo desktop.html

- Trạng thái: IN_PROGRESS. Đã thêm thanh thông báo, dựng lại hero và chọn loại xe, hai thẻ ưu đãi cùng khối tiện ích, thêm bộ lọc xe nổi bật; dùng dữ liệu danh mục hiện có. Không đưa giá, mức giảm hoặc review mẫu chưa được xác minh vào giao diện.
- File: frontend/src/components/home/home-header.tsx, home-hero.tsx, home-offers.tsx, home-fleet.tsx (mới), frontend/src/app/page.tsx, frontend/src/messages/home-hero.json, home-offers.json; không thêm package.
- Kiểm thử: frontend typecheck PASS; ESLint các component và page đã sửa PASS; git diff --check PASS. Build thất bại EPERM khi Next.js truy cập frontend/.next/trace và xóa build chunks; chưa kiểm tra trực quan trình duyệt.
- Còn thiếu: đối chiếu toàn bộ giao diện trên browser với thiết kế, hoàn thiện các khác biệt còn lại; giá, mức giảm, thời gian thuê, địa điểm và review cần nguồn nghiệp vụ xác minh trước khi tái hiện đầy đủ. Xử lý khóa/quyền thư mục .next và chạy lại build.

### Sửa tiếng Việt và khung tính giá trang chủ

- Trạng thái: IN_PROGRESS. Đã sửa các chuỗi tiếng Việt bị thay bằng dấu hỏi, thêm chọn mẫu xe, thời gian và địa điểm; gọi API báo giá theo mẫu và thời gian, hiển thị voucher đủ điều kiện do backend trả về. Giá là tiền thuê, chưa gồm phí giao nhận; người dùng cần chọn lại thời gian và địa điểm tại bước đặt xe.
- Danh sách chọn mẫu dùng tối đa 50 mẫu đầu tiên; chưa chuyển lựa chọn sang trang đặt xe. Chưa đưa mức giảm cố định và đánh giá mẫu chưa xác minh lên trang. Cần nguồn đánh giá thật, kiểm tra browser và hoàn thiện tương tác theo yêu cầu.
- File: frontend/src/components/home/home-hero.tsx, home-header.tsx, home-fleet.tsx, frontend/src/app/page.tsx, frontend/src/messages/home-hero.json, home-offers.json, docs/CURRENT_TASK.md. Không thêm package hoặc migration.
- Kiểm thử: frontend typecheck PASS; ESLint các component trang chủ liên quan và page PASS. Chưa chạy build hoặc kiểm tra trình duyệt trong lượt này; build trước bị EPERM tại .next.

### Lưới xe nổi bật responsive

- Đã chỉnh lưới thành 2 cột trên mobile, 3 cột từ 768px và 4 cột từ 1024px; card trang chủ giảm khoảng đệm và xếp nút dọc trên màn hình nhỏ. File: frontend/src/components/home/home-fleet.tsx và frontend/src/components/catalog/catalog-card.tsx. Không thêm package.
- ESLint hai component PASS; chưa kiểm tra trực quan trên trình duyệt. Các phần còn lại của nhiệm vụ trang chủ vẫn IN_PROGRESS như trên.

### Danh sách yêu cầu tư vấn

- Trạng thái: IN_PROGRESS, chờ kiểm thử xuyên suốt trên môi trường và database test được phép. Biểu mẫu đã có sẵn luồng POST qua frontend tới API lưu Inquiries; trang admin /inquiries đọc danh sách yêu cầu có phân trang và yêu cầu quyền Admin. Đã bổ sung nút tải lại về trang đầu và tự tải lại khi quay lại cửa sổ admin.
- File: admin/sangrental-admin/components/inquiry-list.tsx, frontend/tests/inquiry-proxy.test.mjs, docs/CURRENT_TASK.md. Không thêm package hoặc migration.
- Kiểm thử thực tế: admin typecheck và lint PASS; kiểm thử proxy dùng dữ liệu tổng hợp PASS cho chuyển tiếp, origin, giới hạn kích thước và lỗi upstream. Chưa gửi dữ liệu tới database, chưa xác minh xác thực admin, API/database thực tế hoặc giao diện trình duyệt.
- Bước tiếp: kiểm thử gửi biểu mẫu và xem bản ghi tại /inquiries trên database test được phép, kiểm tra quyền và trạng thái sau khi tải lại.

### Ảnh xe trên trang chủ

- Trạng thái: IN_PROGRESS, chờ xác minh trên trình duyệt với API và ảnh thực tế. Nguyên nhân: CatalogCard chạy trong client component nhưng đọc CATALOG_MEDIA_BASE_URL chỉ có ở server, trả null; môi trường hiện tại cũng chưa cấu hình biến đó.
- Đã dùng đường dẫn media cùng origin và route Next proxy tới API_BASE_URL, giữ điều kiện công bố ảnh của backend, kiểm tra định dạng đường dẫn. Thay đổi áp dụng cả danh sách, chi tiết và ảnh trong đặt xe dùng chung helper.
- File: frontend/src/lib/catalog/media.ts, frontend/src/app/media/catalog/[id]/[fileName]/route.ts, frontend/tests/catalog-media.test.mjs, docs/CURRENT_TASK.md. Không thêm package.
- Kiểm thử: test URL/proxy với upstream giả PASS; frontend typecheck và ESLint file thay đổi PASS. Chưa kiểm tra ảnh thật trên browser hoặc build production. Bước tiếp: tải lại trang và xác minh ảnh, API/media và các màn hình sử dụng chung helper.

### Khôi phục khối bốn đặc quyền

- Trạng thái: IN_PROGRESS, chờ đối chiếu trực quan trên trình duyệt. Theo yêu cầu cụ thể của người dùng, đã khôi phục nội dung, nhãn và bố cục bốn đặc quyền theo desktop.html; dùng icon Font Awesome tương ứng.
- File: frontend/src/components/home/home-offers.tsx, frontend/src/messages/home-offers.json, docs/CURRENT_TASK.md. Không thêm package.
- Kiểm thử: frontend typecheck và ESLint component PASS. Chưa kiểm tra trực quan hoặc xác minh việc cung cấp các đặc quyền trong vận hành.

### Giao diện đăng nhập và đăng ký khách hàng

- Trạng thái: IN_PROGRESS, chờ kiểm tra browser và xác thực backend thực tế. Đã dựng trang /tai-khoan theo hai mẫu người dùng cung cấp: header, khung trung tâm, tab, ô nhập có icon, hiện/ẩn mật khẩu và responsive; giữ luồng username/email/mật khẩu và xác nhận email hiện có.
- Không giả lập OTP, Google, quên mật khẩu hoặc thay đổi chính sách mật khẩu theo mẫu vì chưa có luồng tương ứng. Trang và API vẫn được bảo vệ bởi CUSTOMER_IDENTITY_UI_ENABLED; frontend/.env.local chưa đặt cờ true, chưa xác minh cấu hình của tiến trình đang chạy.
- File: frontend/src/components/customer/customer-auth-form.tsx, frontend/src/components/layout/site-chrome.tsx, frontend/src/components/home/home-header.tsx, frontend/src/messages/customer-auth.json, docs/CURRENT_TASK.md. Không thêm package.
- Kiểm thử: frontend typecheck, ESLint các component sửa và customer-proxy.test.mjs PASS. Chưa kiểm tra browser, đăng ký/đăng nhập thật, email hoặc build production. Tiếp theo xác minh cấu hình cờ và backend được phép, sau đó kiểm thử đầy đủ trên môi trường test.

### Điều chỉnh bốn ưu đãi theo ảnh mới

- Đã chỉnh tiêu đề, nhãn, mô tả, màu và bố cục bốn card theo ảnh người dùng cung cấp; giữ responsive. File: frontend/src/components/home/home-offers.tsx, frontend/src/messages/home-offers.json và checkpoint. Không thêm package.
- Frontend typecheck và ESLint component PASS; chưa đối chiếu trực quan trên browser. Các nhiệm vụ khác trong checkpoint giữ nguyên trạng thái.

### Sửa 404 trang tài khoản

- IN_PROGRESS: bỏ chặn 404 cho giao diện /tai-khoan; khi tính năng identity chưa bật, hiển thị form cùng thông báo và vô hiệu nút gửi. Giữ nguyên feature gate và các kiểm tra bảo mật của API, không bật xác thực khi chưa kiểm thử đầy đủ.
- File: frontend/src/app/tai-khoan/page.tsx, frontend/src/components/customer/customer-auth-form.tsx, frontend/src/messages/customer-auth.json, checkpoint. Không thêm package.
- Kiểm thử: typecheck và ESLint PASS; HTTP localhost:3000/tai-khoan trả 200 và chứa tiêu đề form. Chưa kiểm thử đăng ký/đăng nhập thật, cấu hình email, HTTPS hoặc browser; tiếp theo xác minh các điều kiện và bật identity an toàn trên môi trường được phép.

### Hoàn thiện xác thực khách và lịch sử thuê

- Trạng thái: BLOCKED. Luồng đăng ký/xác nhận email/đăng nhập, tạo booking gắn CustomerId và API lịch sử theo chủ tài khoản đã có; đã chỉnh UI chuyển về tab đăng nhập sau khi đăng ký. Lịch sử booking ẩn danh cũ chưa ghép vì chưa xác minh quyền sở hữu. Cần địa chỉ HTTPS được sử dụng thực tế và kiểm tra cấu hình gửi email xác nhận trước khi bật các cờ frontend/backend; không hạ yêu cầu HTTPS/cookie hoặc tự triển khai production.
- Build integration hiện tại ra thư mục artifacts/customer-identity-check PASS 0 lỗi/cảnh báo; build vào output mặc định FAIL do API đang chạy khóa DLL. Test --customer-registration-sangtest bản build hiện tại PASS đăng ký đồng thời, xác nhận, login, cách ly quyền và dọn fixture; customer proxy PASS; frontend typecheck và ESLint PASS.
- Test --booking-creation-sangtest FAIL SqlException sau phần test giấy tờ; chưa xác định nguyên nhân hoặc xác nhận dọn sạch fixture booking. Không xóa dữ liệu khi chưa xác định chính xác fixture. Chưa xác minh email thực, HTTPS thực, browser với backend thật hoặc quyền lịch sử sau thay đổi gần đây.
- File: frontend/src/components/customer/customer-auth-form.tsx, docs/CURRENT_TASK.md. Bước tiếp: xác định HTTPS origin và cấu hình mail, điều tra lỗi SQL và kiểm tra/dọn đúng fixture tổng hợp trước khi chạy lại test; xác minh toàn luồng, sau đó cấu hình/bật ở môi trường được phép.

### Tiếp tục chức năng tài khoản trên local

- Trạng thái: IN_PROGRESS. Người dùng xác nhận chỉ cần chạy local, không cần domain công khai. Máy có chứng chỉ phát triển localhost; cấu hình Brevo Development có key và sender (chỉ kiểm tra sự tồn tại, chưa thử gửi thư).
- Sửa runner booking: tách kiểm thử hết hạn giấy tờ khỏi kiểm thử giữ xe; theo dõi ID đơn dùng kiểm thử biên và xóa đúng fixture của lượt chạy; điều chỉnh kỳ vọng 20:00–06:00 là lịch không chồng lấn. Thêm lệnh kiểm tra fixture chỉ đọc và báo mã lỗi SQL đã lọc.
- Build integration output cô lập PASS; --booking-creation-sangtest PASS gồm kiểm tra quyền lịch sử hai tài khoản, đơn ẩn danh, CSRF và fixture cleanup. --customer-registration-sangtest trên build trước đó PASS đăng ký đồng thời, xác nhận và login. Proxy frontend PASS. TestServer không kiểm tra giới hạn kích thước HTTP thực tế.
- Kiểm tra chỉ đọc phát hiện các fixture booking-create-test từ các lần chạy lỗi trước còn tồn tại (ít nhất hai mẫu và bốn đơn tại thời điểm kiểm tra); chưa tự xóa vì cần xác minh từng liên kết. Chưa chạy HTTPS local, chưa bật các cờ hoặc kiểm thử email/browser đầu cuối; không báo tính năng đã hoạt động.
- File: tests/SangRental.Identity.Integration/BookingCreationTests.cs, Program.cs, docs/CURRENT_TASK.md. Không thêm package hoặc migration. Tiếp theo: xác minh/dọn chính xác fixture giả cũ; tạo môi trường HTTPS localhost tách biệt, cấu hình URL xác nhận và worker email phù hợp, kiểm thử browser với API thật và xác nhận chỉ chủ đơn xem được lịch sử trước khi bật.

### Thiết lập HTTPS local và kiểm thử tài khoản

- Trạng thái: BLOCKED. Người dùng yêu cầu bật frontend/backend và kiểm thử email thực; đã cung cấp địa chỉ nhận trong phiên, không ghi địa chỉ vào checkpoint.
- Đã xác minh chứng chỉ HTTPS localhost tồn tại, xuất chứng chỉ công khai sang artifacts/customer-local-api.pem, tạo scripts/Caddyfile.customer-local; Caddy chưa chạy. Kiểm tra chỉ đọc sangtest: outbox không có trạng thái đang chờ; bốn mẫu và tám đơn fixture booking-create-test còn từ các lượt lỗi trước, chưa xóa.
- Build runner cô lập PASS. Lệnh khởi động API xác thực local trên cổng 7262 với cấu hình sangtest và outbox bị hệ thống tự động từ chối: "blocked by policy"; không tìm cách né chặn. Frontend/backend chưa được bật, chưa gửi email hoặc kiểm thử browser đầu cuối.
- Không sửa next.config.ts: hệ điều hành từ chối quyền ghi. Bước tiếp: xử lý quyền/chính sách khởi động tiến trình, sau đó khởi động các dịch vụ local an toàn, xác minh email tới địa chỉ đã cung cấp và kiểm tra lịch sử tài khoản; không chạm production.

### Tiếp tục xác thực khách hàng sau cấp quyền file

- Trạng thái: BLOCKED. Đã xác nhận ACL của frontend/next.config.ts cấp quyền Modify cho tài khoản Windows hiện tại; file cấu hình chưa cần thay đổi.
- Kiểm thử lại: frontend typecheck PASS; customer-proxy.test.mjs PASS. Chưa khởi chạy môi trường xác thực, chưa gửi email hoặc kiểm thử browser/backend thực tế trong lượt này.
- Blocker còn lại độc lập với ACL: lần trước hệ thống tự động từ chối lệnh khởi động API local với cấu hình sangtest và outbox (“blocked by policy”). Không thử né chính sách. Cần xử lý quyền/chính sách khởi chạy đó trước khi bật frontend/backend và kiểm thử email thực tế.
- File cập nhật: docs/CURRENT_TASK.md. Không thêm package, không thay đổi database.

### Yêu cầu bật đăng ký và đăng nhập local

- Trạng thái: BLOCKED. Kiểm tra hiện tại: frontend cổng 3000 trả 503 với API phiên khách hàng; không kết nối được HTTPS API cổng 7261. Chưa bật cờ frontend khi backend và đường gửi email chưa sẵn sàng.
- Lệnh khởi động API local với sangtest và outbox từng bị hệ thống tự động từ chối “blocked by policy”; cần thông tin hoặc quyền xử lý chính sách đó trước khi tiếp tục. Không thay đổi cấu hình hoặc database trong lượt này.

### Yêu cầu bật đăng ký và đăng nhập — kiểm tra lại

- Trạng thái: BLOCKED. Luồng đăng ký, xác nhận email và đăng nhập đã có, nhưng frontend và backend vẫn cần bật cờ tương ứng; proxy yêu cầu HTTPS và API HTTPS hoạt động.
- Kiểm tra hiện tại không thấy tiến trình lắng nghe trên các cổng 3000, 7261, 7262 hoặc 443. Chưa bật cờ vì API và luồng email chưa được xác minh hoạt động.
- Lần khởi động API local với cấu hình sangtest và outbox trước đây bị hệ thống tự động từ chối “blocked by policy”. Cần xử lý chính sách hoặc cấp quyền phù hợp trước khi khởi động lại và kiểm tra đầu cuối. Không thay đổi database, cấu hình xác thực hoặc package trong lượt này.

### Kiểm tra lại khi quyền môi trường thay đổi

- Trạng thái: BLOCKED. API HTTPS local cổng 7262 trả 401 cho session chưa đăng nhập, chứng tỏ endpoint đã nhận yêu cầu; frontend cổng 3000 trả 200. Frontend dành cho xác thực cổng 3002 và reverse proxy HTTPS 7448 không trả lời trong giới hạn 5 giây, dù có tiến trình đang lắng nghe.
- Kiểm thử customer-proxy.test.mjs PASS. Chưa xác minh cấu hình cờ của các tiến trình đang chạy, email thực, đăng ký hoặc đăng nhập đầu cuối. Không dừng hay thay đổi tiến trình sẵn có, database hoặc cấu hình trong lượt này.
- Bước tiếp theo: kiểm tra log và khôi phục frontend cổng 3002, reverse proxy 7448; xác minh cấu hình API, outbox và HTTPS, sau đó thử đăng ký/xác nhận email/đăng nhập trên local.

### Tiếp tục bật đăng ký và đăng nhập local

- Trạng thái: BLOCKED. Xác minh API cổng 7262 đang bật CustomerIdentity, URL xác nhận trỏ HTTPS localhost:7448 và worker outbox được cấu hình bật; endpoint session trả 401 khi chưa đăng nhập. Chưa kiểm chứng gửi email thật.
- Frontend cổng 3002 không phản hồi. Đã dừng đúng tiến trình frontend bị treo và thử khởi động lại với cờ identity, API HTTPS và thư mục build riêng; Next.js báo EPERM khi mở frontend/tsconfig.json để cập nhật cấu hình. Đã dừng tiến trình thử; frontend 3002 hiện chưa hoạt động. Không thay database hay code.
- ACL tsconfig.json chỉ cấp ReadAndExecute cho nhóm Users; tài khoản hiện tại shin không có quyền Modify được thể hiện trong ACL. Cần cấp quyền Modify phù hợp cho file/thư mục dự án, sau đó khởi động lại frontend, kiểm tra HTTPS và thử đăng ký, email, đăng nhập.
- Chưa chạy lại kiểm thử đầu cuối trong lượt này; không xác nhận chức năng đã hoạt động.

### Kiểm tra quyền sau khi người dùng cấp

- Trạng thái: BLOCKED. Thư mục frontend đã có quyền Modify cho shin, nhưng ACL của frontend/tsconfig.json chưa có quyền đó; thử mở file để ghi vẫn bị Access denied. Quyền chưa được áp dụng đầy đủ tới file con sau lỗi Windows khi cập nhật ACL.
- Chưa khởi chạy lại frontend, chưa kiểm thử đăng ký/đăng nhập hay email. Cần cấp Modify trực tiếp cho shin trên tsconfig.json, rồi tiếp tục kiểm tra local.

### Khôi phục frontend xác thực local

- Trạng thái: IN_PROGRESS. Người dùng cấp quyền ghi tsconfig.json; đã khởi động frontend cổng 3002 với CUSTOMER_IDENTITY_UI_ENABLED=true, API HTTPS cổng 7262 và chứng chỉ phát triển; reverse proxy HTTPS 7448 hoạt động. Trang /tai-khoan trả 200, session 401 khi chưa đăng nhập, CSRF 200.
- Kiểm thử thực tế: customer-proxy.test.mjs PASS; customer-identity-only PASS; trình duyệt HTTPS mở form và từ chối thông tin đăng nhập sai PASS. Chưa kiểm thử đăng ký, email thật và đăng nhập thành công; đang chờ địa chỉ email người dùng kiểm soát để thử.
- Next.js tự bổ sung hai đường dẫn kiểu cho .next-customer-restart vào frontend/tsconfig.json khi khởi chạy. Không thêm package hoặc migration; chưa thay đổi database trong lượt này. Các tiến trình local phải tiếp tục chạy để sử dụng địa chỉ https://localhost:7448/tai-khoan.

### Làm rõ ảnh nền trang chủ

- Trạng thái: COMPLETED. Giảm độ đậm lớp phủ sáng trên ảnh nền hero để ảnh rõ hơn, giữ lớp phủ hỗ trợ đọc chữ; không thay ảnh người dùng đã chọn.
- File: frontend/src/components/home/home-hero.tsx; không thêm package. ESLint component PASS; chưa kiểm tra trực quan trên trình duyệt. Nhiệm vụ xác thực khách hàng ở trên vẫn IN_PROGRESS, chờ kiểm thử email thật.

### Thu gọn thẻ danh mục phương tiện

- Trạng thái: COMPLETED. Thu nhỏ khoảng đệm, biểu tượng và khoảng cách; lưới hiển thị 2 cột trên điện thoại, 3 cột từ sm và 5 cột trên màn hình lớn.
- File: frontend/src/app/page.tsx. ESLint file đã sửa PASS; chưa kiểm tra trực quan trình duyệt. Không thêm package.

### Địa chỉ hiển thị từ cài đặt hệ thống

- Trạng thái: IN_PROGRESS. Đã thêm DisplayAddress riêng tại admin, domain, API công khai/quản trị và trang chủ; giữ trường địa chỉ/liên kết bản đồ cũ, hỗ trợ hiển thị địa chỉ văn bản cũ và dùng địa chỉ mới tìm bản đồ nếu trường cũ trống. API giữ giá trị DisplayAddress nếu client cũ bỏ qua trường này.
- Đã chuẩn bị migration 20261224000000_SystemSettingsDisplayAddress thêm cột nvarchar(500), mặc định rỗng; chưa áp dụng database. Backend phiên bản mới yêu cầu cột này, không khởi chạy vào database chưa migration.
- Kiểm thử: build API --no-restore output cô lập PASS 0 lỗi/cảnh báo; typecheck và ESLint frontend/admin PASS; render React với địa chỉ riêng, liên kết Maps và dữ liệu cũ PASS. Chưa kiểm thử ghi/đọc qua database thực tế và giao diện trình duyệt.
- File: backend/SangRental.Domain/CatalogFleet/SystemSettings.cs, backend/SangRental.Infrastructure/Persistence/SangRentalDbContext.cs, Migrations/SangRentalDbContextModelSnapshot.cs và migration mới, backend/SangRental.Api/SystemSettingsEndpoints.cs, admin/sangrental-admin/components/system-settings.tsx, frontend/src/lib/catalog/api.ts, frontend/src/app/page.tsx, frontend/src/components/home/home-contact.tsx. Không thêm package.
- Bước tiếp theo: chờ người dùng chỉ định và cho phép cập nhật database local, xác minh danh tính database và migration, áp dụng an toàn rồi kiểm thử lưu và hiển thị đầu cuối.

### Áp dụng trường địa chỉ trên sangtest

- Trạng thái: IN_PROGRESS. Người dùng cho phép chỉ cập nhật database local sangtest; đã xác minh SQL localhost:1436, áp dụng đúng cột và ghi lịch sử migration trong một transaction. Đã đọc lại xác nhận cột nvarchar(500), một bản ghi migration; dữ liệu cũ giữ nguyên.
- API bản build mới chạy tạm với sangtest: GET /api/site-settings trả trường displayAddress; GET admin ẩn danh bị từ chối 401. Đã dừng API kiểm thử. Kiểm thử React render địa chỉ riêng và fallback cũ PASS; API build, typecheck và ESLint frontend/admin PASS.
- Chưa kiểm thử PUT admin có xác thực và cập nhật hiển thị xuyên suốt trên browser. API đang chạy tại cổng 7261 là bản cũ và chưa xác minh database của tiến trình; không tự khởi động lại hay trỏ ứng dụng sang database khác. Bước tiếp theo xác minh cấu hình runtime, chạy bản backend mới với sangtest được phép, kiểm thử admin và trang chủ.

### Điều chỉnh card thông tin liên hệ theo desktop.html

- Trạng thái: COMPLETED cho phạm vi giao diện. Đã dựng lại card với badge, đường phân cách, biểu tượng trong ô, số điện thoại nổi bật và nút gọi/gửi email; giữ nút Google Maps. Dùng dữ liệu cài đặt thực tế, không đưa địa chỉ, số mẫu hoặc cam kết 24/7 chưa xác minh vào trang.
- File: frontend/src/components/home/home-contact.tsx, frontend/src/messages/home-contact.json. Không thêm package. Typecheck và ESLint PASS; render React với địa chỉ, liên kết điện thoại/email/Maps PASS; chưa kiểm tra trực quan browser.
- Tính năng nhập địa chỉ trong admin vẫn IN_PROGRESS theo checkpoint trước: cần xác minh backend runtime và lưu/hiển thị đầu cuối.

### Màu thời gian nhận và trả trong danh sách đơn

- Trạng thái: COMPLETED. Thời gian nhận màu xanh, thời gian trả màu hồng đậm; giữ nguyên định dạng và địa điểm.
- File: admin/sangrental-admin/components/booking-list.tsx. ESLint file PASS; chưa kiểm tra trực quan trên trình duyệt. Không thêm package.

### Thêm ảnh album bằng khung dấu cộng

- Trạng thái: IN_PROGRESS. Admin hiển thị các khung ảnh đã có và tối đa 10 khung thêm ảnh ban đầu, giữ ít nhất một khung thêm khi danh sách dài; chọn dấu cộng, xem trước và nhập chú thích. Sau khi admin xác nhận quyền sử dụng, tải ảnh rồi công bố để trang chủ hiển thị tối đa 10 ảnh công bố mới nhất. Ảnh nháp cũ vẫn có thể công bố; ảnh đã công bố có thể ẩn.
- Giữ API, phân quyền, CSRF, kiểm tra phiên bản và yêu cầu quyền sử dụng. Nếu chưa xác minh được kết quả tải/công bố, giao diện yêu cầu kiểm tra danh sách trước khi thử lại; không tự tải lại ảnh. Không thay backend/database hoặc package.
- File: admin/sangrental-admin/components/customer-album.tsx. Admin typecheck và ESLint PASS; chưa kiểm thử browser, tải ảnh thực tế hoặc xác minh trang chủ với API/database/media chạy thật. Bước tiếp theo: kiểm tra đầu cuối trên môi trường được cấu hình.

### Hiển thị ảnh ngay trong khung album

- Trạng thái: IN_PROGRESS. Bỏ form chú thích và nút thêm/công bố; sau khi chọn ảnh, hiển thị bản xem trước ngay tại ô được chọn, tự tải và công bố. Dùng chú thích mặc định “Ảnh khách hàng” theo yêu cầu bắt buộc hiện tại của API. Danh sách sau khi lưu vẫn xếp ảnh mới nhất trước, không lưu vị trí ô cố định.
- Giữ phân quyền, CSRF, kiểm tra phiên bản và trạng thái lỗi khi chưa xác minh được kết quả. Hướng dẫn admin chỉ thêm ảnh được phép công bố. Không thay backend/database hoặc package.
- File: admin/sangrental-admin/components/customer-album.tsx. Typecheck và ESLint --max-warnings=0 PASS; chưa kiểm thử tải/công bố thực tế hoặc giao diện browser với API/media. Bước tiếp theo kiểm thử đầu cuối.

### Gỡ ảnh album bằng biểu tượng đóng

- Trạng thái: IN_PROGRESS, chờ kiểm tra giao diện/runtime. Ảnh đã công bố không còn nút Ẩn ảnh; biểu tượng đóng xuất hiện khi hover hoặc focus, luôn hiện trên màn hình cảm ứng. Bấm và xác nhận sẽ gỡ ảnh khỏi danh sách admin, trang chủ và endpoint ảnh. Ảnh nháp giữ nút Công bố.
- API mới yêu cầu Admin, CSRF và phiên bản; gỡ bằng hủy công bố và ghi sự kiện Removed trong cùng SaveChanges, giữ file cùng lịch sử audit, không xóa vĩnh viễn khỏi kho lưu trữ. Không cần migration/package. Backend đang chạy cần cập nhật/khởi động lại để dùng endpoint mới.
- Kiểm thử thực tế: build integration PASS 0 lỗi/cảnh báo; typecheck và ESLint admin PASS; test --customer-album-sangtest PASS với ảnh giả gồm công bố, gỡ ảnh đã công bố, không xuất hiện ở admin/public, chặn truy cập ảnh, quyền, CSRF, phiên bản cũ và dọn fixture. Chưa kiểm tra trực quan hoặc end-to-end trên runtime thực.
- File: backend/SangRental.Api/CustomerAlbumEndpoints.cs, admin/sangrental-admin/components/customer-album.tsx, tests/SangRental.Identity.Integration/CustomerAlbumTests.cs. Bước tiếp theo: cập nhật runtime và kiểm tra thao tác trên giao diện.

### Giữ thứ tự ảnh album khi thêm ảnh

- Trạng thái: IN_PROGRESS, chờ cập nhật runtime và kiểm tra trực quan. Nguyên nhân là API sắp xếp ảnh mới nhất trước. Đã thêm DisplayOrder với SQL sequence; migration đánh số ảnh cũ theo thứ tự trước thay đổi, ảnh mới nhận thứ tự tiếp theo, API admin và public trả theo thứ tự này. Ảnh mới được nối sau danh sách; chưa hỗ trợ chọn vị trí trống cố định hoặc kéo thả.
- Theo quyền người dùng, đã áp dụng migration riêng trên sangtest và đối chiếu thành công thứ tự của 4 ảnh sẵn có; không thay database khác. Admin hiển thị tối đa 10 ảnh đầu đã công bố trên trang chủ.
- Kiểm thử: build integration 0 lỗi/cảnh báo; typecheck và ESLint admin PASS; test sangtest với hai ảnh giả xác nhận thứ tự admin/public giữ ổn định, quyền, CSRF, công bố, gỡ ảnh và dọn fixture PASS. Chưa xác minh trên browser hoặc backend runtime đang chạy; backend mới cần khởi động lại sau khi database mục tiêu được migration.
- File: backend/SangRental.Domain/CatalogFleet/CustomerAlbumPhoto.cs, backend/SangRental.Infrastructure/Persistence/SangRentalDbContext.cs, Migrations/SangRentalDbContextModelSnapshot.cs, migration 20261225000000_CustomerAlbumDisplayOrder.cs, backend/SangRental.Api/CustomerAlbumEndpoints.cs, admin/sangrental-admin/components/customer-album.tsx, tests/SangRental.Identity.Integration/CustomerAlbumTests.cs. Không thêm package.

### Xóa bốn mẫu xe thử theo ảnh người dùng

- Trạng thái: BLOCKED chờ người dùng cho phép xóa dữ liệu thử liên quan. Đã xác định chính xác bốn mã create-test-06d3a4b37522, create-test-34bf89599207, create-test-317bafef1f19 và create-test-daae2e96ce8c tại database local sangtest; tất cả do booking-create-test tạo.
- Mỗi mẫu gắn một xe, hai hold, hai đơn; 8 đơn khớp dữ liệu giả trong runner, 4 xe và 4 tài khoản gắn đơn khớp dữ liệu giả. Không có chứng từ booking, giao dịch SePay hay lượt dùng voucher. Bốn voucher, bốn giá và bốn ảnh metadata đều khớp fixture. Có ba audit thay đổi trạng thái mẫu và sẽ giữ lại; không xóa tài khoản thử khi xóa mẫu.
- Đã hỏi người dùng cho phép xóa tám đơn giả và bản ghi thử phụ thuộc để xóa hẳn bốn mẫu; chưa xóa hoặc thay đổi database. Khi được phép, kiểm tra lại điều kiện trong transaction, chỉ xóa fixture được xác minh, giữ audit, xác minh kết quả; nếu có dữ liệu không khớp thì rollback.

### Hoàn tất xóa bốn mẫu xe thử

- Trạng thái: COMPLETED trên sangtest. Người dùng xác nhận xóa dữ liệu thử liên quan; đã xóa bốn mẫu được chỉ định, bốn xe, tám đơn và tám hold thử, cùng bốn ảnh metadata, bốn giá, bốn voucher và bốn bản dịch fixture. Không xóa bốn tài khoản thử liên quan; không có giao dịch SePay hoặc giấy tờ liên quan.
- Thao tác chạy trong transaction Serializable, đối chiếu dấu fixture và ràng buộc trước khi xóa; kiểm tra sau commit bằng kết nối mới: còn 0 mẫu và 0 xe trong bốn mã, còn 0 mẫu booking-create-test. Ba audit cũ được giữ và bổ sung bốn audit xóa theo yêu cầu người dùng. Một lần thử trước rollback do collation; không xóa dữ liệu trong lần đó.
- Script đối chiếu và xóa: artifacts/remove-four-test-models.sql. Không thay package hoặc database khác. Chưa kiểm tra trực quan trang admin; tải lại danh sách để xem kết quả.

### Ảnh xe và biển số trong danh sách đơn

- Trạng thái: IN_PROGRESS. API danh sách booking trả thêm modelId và modelImageId ảnh chính; admin hiển thị thumbnail trước tên xe, có icon dự phòng khi thiếu ảnh/lỗi tải, và biển số thành nhãn nổi bật. Các trạng thái chưa có/chưa tải được biển số vẫn được phân biệt.
- File: backend/SangRental.Api/BookingEndpoints.cs, admin/sangrental-admin/components/booking-list.tsx, tests/SangRental.Identity.Integration/BookingCreationTests.cs. Không thêm package/migration. Build integration output cô lập PASS 0 lỗi/cảnh báo; typecheck và ESLint admin PASS.
- Chưa kiểm tra browser hoặc thực thi test booking SQL mới; đang chờ người dùng cho phép tạo và dọn fixture trên sangtest. Backend runtime cần cập nhật để trả hai trường mới.

### Kiểm thử ảnh xe trong danh sách đơn

- Người dùng cho phép kiểm thử booking giả trên sangtest và yêu cầu dọn dữ liệu. Test --booking-creation-sangtest PASS, gồm kiểm tra modelId và ảnh chính trong danh sách admin; runner báo dọn fixture PASS. Kiểm tra chỉ đọc độc lập sau test: 0 mẫu, 0 đơn, 0 giấy tờ và 0 giao dịch liên quan booking-create-test còn lại.
- Trạng thái: IN_PROGRESS, chờ cập nhật backend runtime và kiểm tra trực quan trình duyệt. Build integration, typecheck và ESLint admin PASS. TestServer cảnh báo không hỗ trợ kiểm tra giới hạn kích thước HTTP thực; không liên quan thay đổi thumbnail.

### Liên kết mạng xã hội trong phần liên hệ

- Trạng thái: COMPLETED. Thay nút mở Google Maps bằng Facebook, Zalo, YouTube và Instagram theo URL system-settings; chỉ hiện liên kết có cấu hình, giữ bản đồ nhúng. Zalo dùng nhãn chữ cách điệu.
- File: frontend/src/components/home/home-contact.tsx, frontend/src/app/page.tsx, frontend/public/social-icons/ (icon Font Awesome và giấy phép). Không thêm package.
- Kiểm thử: frontend TypeScript và ESLint hai file thay đổi PASS. Chưa kiểm tra trực quan trên browser hoặc xác minh URL thực tế trong runtime.

### Điều chỉnh hiển thị album khách hàng

- Trạng thái: COMPLETED. Bỏ khung trắng bên ngoài album; dùng lưới responsive với ảnh lớn hơn, hiển thị toàn bộ ảnh và đặt chú thích bên dưới để không che ảnh.
- File: frontend/src/components/home/customer-album.tsx. Không thêm package.
- Kiểm thử: frontend TypeScript và ESLint file thay đổi PASS; chưa kiểm tra trực quan trên trình duyệt.

### Khôi phục lưới album theo yêu cầu

- Trạng thái: COMPLETED. Khôi phục lưới ảnh so le và chú thích như bố cục ban đầu; giữ bỏ khung trắng bên ngoài, tăng chiều rộng tối đa album và tăng nhẹ chiều cao các ô nhỏ.
- File: frontend/src/components/home/customer-album.tsx. Không thêm package.
- Kiểm thử: frontend TypeScript và ESLint file thay đổi PASS; chưa kiểm tra trực quan trên trình duyệt.

### Xem ảnh album phóng lớn

- Trạng thái: COMPLETED. Bấm ảnh mở hộp xem lớn; nút mũi tên và phím trái/phải chuyển giữa các ảnh đang hiển thị, nút đóng, Escape hoặc bấm vùng ngoài đóng hộp. Giữ lưới ảnh hiện có; bổ sung nhãn hỗ trợ tiếp cận cho sáu ngôn ngữ.
- File: frontend/src/components/home/customer-album.tsx, frontend/src/messages/album.json. Không thêm package.
- Kiểm thử: frontend TypeScript và ESLint component PASS. Chưa kiểm thử tương tác thực tế trên trình duyệt.

### Chẩn đoán lỗi tải album khách hàng

- Trạng thái: IN_PROGRESS. Thông báo cũ gom nhiều lỗi nên chưa xác định được nguyên nhân lần tải thực tế. API trả mã lỗi kiểm tra ảnh; admin giải thích định dạng, ảnh hỏng, kích thước, quyền và thêm nút tải lại danh sách. Với kết quả không chắc chắn vẫn cảnh báo tránh tải trùng.
- File: backend/SangRental.Api/CustomerAlbumEndpoints.cs, admin/sangrental-admin/components/customer-album.tsx. Không thêm package, không sửa database.
- Kiểm thử: build API PASS 0 lỗi/cảnh báo; typecheck và ESLint admin PASS. Chưa kiểm thử upload thật hoặc xác minh nguyên nhân trong runtime; API cần được cập nhật/khởi động lại để trả mã lỗi mới.
- Bước tiếp: cập nhật runtime và kiểm tra phản hồi khi tải ảnh gặp lỗi; cần thông tin tệp hoặc HTTP status nếu vẫn tái hiện.

### Canh giữa hàng cuối đội xe nổi bật

- Trạng thái: COMPLETED. Các card ở hàng chưa đủ cột được canh giữa theo nhóm khi đổi bộ lọc và kích thước màn hình; giữ kích thước card và số cột responsive hiện có.
- File: frontend/src/components/home/home-fleet.tsx. Không thêm package.
- Kiểm thử: frontend TypeScript và ESLint file thay đổi PASS; chưa kiểm tra trực quan trên trình duyệt.

### Sắp xếp ảnh album khách hàng

- Trạng thái: IN_PROGRESS, chờ cập nhật runtime và kiểm tra tương tác trên trình duyệt. Admin kéo thả ảnh hoặc dùng nút mũi tên để đổi vị trí; thứ tự tự lưu và áp dụng cả album trang chủ. Khi xảy ra xung đột hoặc kết quả không rõ, tải lại danh sách để tránh ghi đè.
- API kiểm tra Admin, CSRF, phiên bản toàn bộ danh sách và lưu trong transaction Serializable, ghi audit Reordered; dùng DisplayOrder sẵn có, không migration hoặc package mới.
- File: admin/sangrental-admin/components/customer-album.tsx, backend/SangRental.Api/CustomerAlbumEndpoints.cs, tests/SangRental.Identity.Integration/CustomerAlbumTests.cs.
- Kiểm thử: build integration PASS 0 lỗi/cảnh báo; typecheck và ESLint admin PASS. Người dùng cho phép test trên sangtest: test album với hai ảnh giả PASS, gồm sắp xếp admin/public, CSRF, quyền, phiên bản cũ và dọn fixture. Chưa kiểm tra kéo thả browser; backend runtime cần cập nhật để dùng endpoint mới.
- Bước tiếp: cập nhật runtime phù hợp và kiểm tra kéo thả, nút mũi tên, thứ tự trang chủ trên trình duyệt.

### Chẩn đoán lỗi lưu thứ tự album trên runtime

- Trạng thái: IN_PROGRESS. Backend local cổng 7261 đang chạy từ 11:20, trước bản build chứa API sắp xếp lúc 12:14. Kiểm tra chỉ đọc: /health/live trả 200, PUT /api/admin/customer-album/order trả 404; runtime hiện tại chưa nhận endpoint mới.
- Chưa khởi động lại backend hoặc sửa dữ liệu. Bước tiếp: cập nhật/khởi động lại backend bằng cấu hình đang dùng, tải lại trang quản trị và kiểm tra lưu thứ tự trên giao diện.

### Tăng kích thước ô ảnh ngang album

- Trạng thái: COMPLETED. Tăng nhẹ chiều cao các ô ảnh ngang trong bố cục album so le, giữ nguyên các ô ảnh dọc và hộp xem phóng lớn.
- File: frontend/src/components/home/customer-album.tsx. Không thêm package.
- Kiểm thử: frontend TypeScript và ESLint component PASS; chưa kiểm tra trực quan trên trình duyệt.

### Quản trị đánh giá khách hàng

- Trạng thái: IN_PROGRESS. Đã triển khai trang admin thêm đánh giá thật kèm nguồn xác minh và xác nhận quyền công bố; đánh giá tạo ở dạng nháp, có thể công bố/ẩn, lưu audit và kiểm tra phiên bản. Trang chủ hiển thị tối đa 5 đánh giá đã công bố, nguồn chỉ hiển thị cho admin. Không tạo dữ liệu đánh giá mẫu.
- File: backend/SangRental.Domain/CatalogFleet/CustomerReview.cs, backend/SangRental.Api/CustomerReviewEndpoints.cs, Program.cs, backend/SangRental.Infrastructure/Persistence/SangRentalDbContext.cs và Migrations (migration/snapshot), admin/sangrental-admin/components/customer-reviews.tsx, app/(admin)/customer-reviews/page.tsx, config/navigation.ts, frontend/src/components/home/customer-reviews.tsx, frontend/src/app/page.tsx, frontend/src/lib/catalog/api.ts, frontend/src/messages/album.json, tests/SangRental.Identity.Integration/CustomerReviewTests.cs và Program.cs. Không thêm package.
- Kiểm thử: build integration PASS 0 lỗi/cảnh báo; typecheck và ESLint admin/frontend PASS. Kiểm tra chỉ đọc sangtest: chỉ migration 20261226000000_CustomerReviews đang chờ. Chưa chạy test SQL hoặc kiểm tra browser; chưa áp dụng migration, chưa cập nhật runtime.
- Bước tiếp: chờ người dùng cho phép áp dụng migration thêm bảng trên sangtest và chạy test có dọn fixture; sau đó cập nhật runtime và kiểm tra end-to-end. Không áp dụng database khác khi chưa được phép.

### Áp dụng migration đánh giá trên sangtest

- Trạng thái: IN_PROGRESS. Người dùng cho phép áp dụng migration tạo bảng đánh giá trên sangtest. Đã chạy duy nhất 20261226000000_CustomerReviews thành công; kiểm tra chỉ đọc sau đó cho thấy không còn migration chờ.
- Chưa tạo dữ liệu thử, chưa chạy kiểm thử tích hợp SQL và chưa cập nhật runtime. Đang chờ người dùng cho phép tạo và dọn đánh giá giả để kiểm thử; không áp dụng database khác.

### Kiểm thử đánh giá và cập nhật runtime sangtest

- Trạng thái: IN_PROGRESS, chờ kiểm tra trực quan admin/trang chủ. Theo quyền người dùng, đã kiểm thử đánh giá giả trên sangtest: validation, nguồn, xác nhận, CSRF, phân quyền, nháp, công bố, ẩn, giới hạn public và phiên bản cũ PASS; runner dọn fixture và kiểm tra chỉ đọc độc lập xác nhận 0 đánh giá giả còn lại.
- Đã khởi động lại backend local bằng scripts/run-api-sangtest.ps1; /health/live và /api/customer-reviews đều trả HTTP 200. Không áp dụng database khác, không thêm package. Build integration PASS 0 lỗi/cảnh báo.
- File kiểm thử cập nhật: tests/SangRental.Identity.Integration/CustomerReviewTests.cs, Program.cs. Bước tiếp: kiểm tra trực quan trang admin và trang chủ với dữ liệu thật do người dùng cung cấp.

### Hiển thị giá trên card xe

- Trạng thái: COMPLETED. Card xe dùng dailyRate từ API danh mục, định dạng tiền VND và ghi đơn vị / ngày; khi chưa có giá hiển thị Liên hệ. Áp dụng cả đội xe nổi bật và các nơi dùng chung card, không đặt giá mẫu hoặc thay đổi backend/database.
- File: frontend/src/components/catalog/catalog-card.tsx, frontend/src/lib/catalog/types.ts. Không thêm package.
- Kiểm thử: frontend TypeScript và ESLint PASS; kiểm tra chỉ đọc API local xác nhận 5 mẫu trả giá theo ngày. Chưa kiểm tra trực quan trên trình duyệt.

### Đổi màu giá trên card xe

- Trạng thái: COMPLETED. Đổi số tiền thuê trên card xe sang màu đỏ; giữ nguyên đơn vị và trạng thái chưa có giá.
- File: frontend/src/components/catalog/catalog-card.tsx. Không thêm package.
- Kiểm thử: ESLint component PASS; chưa kiểm tra trực quan trên trình duyệt.

### Canh giá sát phía trên nút card xe

- Trạng thái: COMPLETED. Đưa khối giá xuống sát nhóm nút để các card cùng hàng canh giá và nút nhất quán khi mô tả dài ngắn khác nhau.
- File: frontend/src/components/catalog/catalog-card.tsx. Không thêm package.
- Kiểm thử: ESLint component PASS; chưa kiểm tra trực quan trên trình duyệt.

### Tăng cỡ chữ giá trên card xe

- Trạng thái: COMPLETED. Tăng nhẹ cỡ chữ số tiền thuê, giữ nguyên vị trí và cỡ chữ đơn vị / ngày.
- File: frontend/src/components/catalog/catalog-card.tsx. Không thêm package.
- Kiểm thử: ESLint component PASS; chưa kiểm tra trực quan trên trình duyệt.

### Nút liên hệ theo mẫu xe

- Trạng thái: IN_PROGRESS, chờ kiểm tra đầy đủ đường dẫn từ trang danh mục và thao tác gửi thực tế. Nút Liên hệ trên card cuộn đến biểu mẫu tư vấn và chọn nhóm xe kèm tên mẫu; khi bấm từ trang khác có liên kết về biểu mẫu cùng lựa chọn. Không tạo booking hoặc thanh toán.
- File: frontend/src/components/catalog/catalog-card.tsx, inquiry-link.tsx, inquiry-form.tsx. Không thêm package hoặc đổi backend/database.
- Kiểm thử: frontend typecheck và ESLint PASS; kiểm tra trực tiếp trên trang chủ bấm VF3 đi tới tư vấn và hiện Xe oto điện - VF3 PASS. Chưa hoàn tất kiểm tra điều hướng từ danh mục và chưa gửi inquiry thực tế.

### Kiểm tra tiếp xác thực HTTPS local

- Trạng thái: BLOCKED. Không thấy cổng 3002, 7262 hoặc 7448 lắng nghe; script API local hiện đặt Notifications__OutboxEnabled=false. Lệnh dotnet dev-certs https --check báo không có chứng chỉ hợp lệ trong ngữ cảnh hiện tại; Caddy có sẵn.
- Kiểm thử node --test frontend/tests/customer-proxy.test.mjs PASS. Chưa khởi chạy dịch vụ, thay cấu hình, gửi email, đăng ký hoặc đăng nhập; chưa xác minh được luồng đầu cuối.
- Lệnh khởi động API sangtest với outbox trước đây bị hệ thống tự động từ chối “blocked by policy”; cần giải quyết chính sách đó trước khi thử lại. Cần địa chỉ email kiểm thử do người dùng kiểm soát; sau đó xác minh chứng chỉ, outbox và các dịch vụ local trước khi kiểm tra email và đăng nhập.
- File cập nhật: docs/CURRENT_TASK.md; không thêm package hoặc thay đổi database.

### Yêu cầu hoàn thành đăng ký và đăng nhập user

- Trạng thái: BLOCKED. Kiểm tra lại không có dịch vụ lắng nghe tại 3000, 3002, 7261, 7262 hoặc 7448; dotnet dev-certs https --check báo không có chứng chỉ hợp lệ. Script API xác thực vẫn tắt outbox.
- Kiểm thử lại customer-proxy.test.mjs PASS; customer-identity-only PASS, không truy cập database. Chưa kiểm thử gửi hoặc nhận email, xác nhận email hay đăng nhập thành công qua runtime.
- Lần khởi chạy API sangtest kèm outbox trước đây bị hệ thống phê duyệt tự động từ chối “blocked by policy”; chưa có bằng chứng chặn được gỡ. Bước tiếp: xử lý chính sách, cung cấp địa chỉ email kiểm thử, thiết lập HTTPS và chạy kiểm thử đầu cuối.
- Chỉ cập nhật checkpoint, không thay package, cấu hình hay database.

### Kiểm tra nguồn chặn khởi chạy

- Trạng thái: BLOCKED. Đã kiểm tra tên file nhật ký Codex, cấu hình theo từ khóa và truy vấn phát hiện Windows Defender; chưa tìm được chi tiết xác định quy tắc hoặc nguồn đã trả “blocked by policy”. Truy vấn Defender không trả kết quả, không đủ chứng minh Defender không chặn.
- Không thay đổi chính sách hay thử né phê duyệt. Cần thông báo chi tiết từ lần từ chối hoặc hỗ trợ quản trị môi trường Codex để xác định nguồn chặn; các bước HTTPS và email vẫn chưa hoàn tất.

### Chạy lại kiểm tra khởi động theo yêu cầu

- Trạng thái: IN_PROGRESS. Lệnh chạy scripts/run-customer-auth-sangtest.ps1 ngoài sandbox đã thực thi, không nhận thông báo từ chối chính sách; API không khởi động thêm do cổng 7262 đã được sử dụng. Các tiến trình local đang chạy: API 7262, frontend 3002, Caddy 7448; kiểm tra trước trong sandbox không phản ánh đầy đủ các cổng ngoài sandbox.
- Kiểm tra ngoài sandbox: API /health/live 200, HTTPS /tai-khoan 200, /api/customer/auth/session 401 chưa đăng nhập, /api/customer/csrf 200. Các kiểm tra HTTPS này dùng curl -k; kiểm tra không -k thất bại do CRYPT_E_NO_REVOCATION_CHECK, nên chưa xác minh đầy đủ chuỗi tin cậy.
- Script dùng để thử khởi động đặt outbox false; chưa xác minh cấu hình tiến trình API đang chạy. Chưa gửi/nhận email, đăng ký hay đăng nhập thành công. Cần kiểm tra cấu hình tiến trình, chứng chỉ và email thử trước khi xác minh đầu cuối. Không thay đổi database hoặc package.

### Bật giao diện tài khoản local và kiểm tra khi rời ô

- Trạng thái: IN_PROGRESS. Trang tài khoản ở http://localhost:3000 trong Development chuyển sang https://localhost:7448/tai-khoan để giữ HTTPS, cookie và kiểm tra origin hiện có. HTML trang HTTPS hiện có identityEnabled=true và không có thông báo tính năng bị tắt; chưa xác minh gửi email hoặc đăng nhập thật.
- Thêm lỗi inline khi blur và khi gửi cho tên đăng nhập, email, mật khẩu; kiểm tra bắt buộc, định dạng tên/email và chính sách mật khẩu đăng ký, hỗ trợ aria-invalid/aria-describedby. Lỗi đang hiện được cập nhật khi sửa nội dung.
- File: frontend/src/app/tai-khoan/page.tsx, frontend/src/components/customer/customer-auth-form.tsx, frontend/src/messages/customer-auth.json, docs/CURRENT_TASK.md; không thêm package, không thay đổi database.
- Kiểm thử: TypeScript, ESLint và customer-proxy.test.mjs PASS; HTTP cổng 3000 trả 307 đến HTTPS 7448, HTML HTTPS xác nhận cờ bật. Chưa kiểm thử tương tác browser hoặc toàn luồng email, xác nhận và đăng nhập; cần kiểm tra cấu hình outbox tiến trình và chứng chỉ.

### Sửa mã hóa thông báo validation tài khoản

- Trạng thái: COMPLETED cho lỗi mã hóa. Năm thông báo validation mới bị thay dấu tiếng Việt bằng dấu hỏi do lỗi mã hóa khi ghi; đã khôi phục Unicode trong frontend/src/messages/customer-auth.json.
- Kiểm tra JSON và năm thông báo không còn dấu hỏi sai PASS; trang HTTPS local trả phản hồi. Chưa kiểm tra trực quan thông báo trên trình duyệt. Không thêm package hoặc thay database.

### Giảm độ dài mật khẩu tài khoản khách hàng

- Trạng thái: IN_PROGRESS, chờ cập nhật API runtime. Đã đổi độ dài tối thiểu từ 12 xuống 8 ký tự ở backend Identity và giao diện; vẫn yêu cầu chữ hoa, chữ thường, số và ký tự đặc biệt. Không thay chính sách admin hoặc database.
- File: backend/SangRental.Infrastructure/Security/CustomerIdentityServices.cs, frontend/src/components/customer/customer-auth-form.tsx, frontend/src/messages/customer-auth.json, tests/SangRental.Identity.Integration/CustomerIdentityTests.cs, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: frontend TypeScript và ESLint PASS; build integration cô lập PASS 0 lỗi/cảnh báo sau khi chạy ngoài sandbox vì obj bị từ chối ghi; customer-identity-only PASS, gồm kiểm tra mật khẩu hợp lệ 8 ký tự, từ chối 7 ký tự và từ chối thiếu thành phần, đồng thời xác nhận cấu hình admin cách ly.
- Chưa cập nhật tiến trình API đang chạy; tiến trình cũ có thể vẫn yêu cầu 12 ký tự. Cần xác minh cấu hình hiện tại của tiến trình và khởi động lại bằng bản build mới, sau đó xác minh đăng ký thực tế.

### Chẩn đoán lỗi đăng ký tài khoản

- Trạng thái: IN_PROGRESS. API đăng ký trả lỗi tổng quát cho nhiều nguyên nhân; chưa có mã HTTP của lần người dùng gửi nên chưa xác định chắc nguyên nhân. API runtime 7262 chạy từ thư mục build mặc định, có DLL Infrastructure cũ hơn và khác bản build kiểm thử thay đổi mật khẩu 8 ký tự; chưa cập nhật runtime nên chính sách 12 ký tự cũ là một khả năng nếu người dùng nhập 8–11 ký tự.
- Chẩn đoán qua HTTPS local với thông tin giả và mật khẩu 7 ký tự cố ý không hợp lệ: CSRF 200, đăng ký trả 400 registration.invalid; không tạo tài khoản. Chưa kiểm tra lần đăng ký của người dùng, chưa xác minh gửi thư thực tế hoặc thay database.
- Cần cập nhật API runtime theo cấu hình được xác minh và kiểm tra luồng với dữ liệu thử được phép; nếu còn lỗi cần mã HTTP/phản hồi lần gửi, không yêu cầu mật khẩu.

### Cập nhật API xác thực local

- Trạng thái: COMPLETED cho cập nhật runtime; luồng email đầu cuối vẫn IN_PROGRESS. Đã thay đúng tiến trình API cổng 7262 bằng artifacts/customer-password-check/SangRental.Api.dll, giữ môi trường Development, sangtest, CustomerIdentity bật, confirmation URL HTTPS localhost:7448 và outbox tắt như script tiến trình cũ.
- Xác minh tiến trình mới chạy dotnet với DLL bản build mới; /health/live 200, CSRF qua HTTPS 200, session ẩn danh 401. Build và test customer-identity-only trước đó PASS, gồm chính sách mật khẩu 8 ký tự. Chưa gửi đăng ký thật hoặc xác minh email; outbox vẫn tắt nên thư xác nhận chưa được gửi.
- File mới: scripts/run-customer-auth-password-check.ps1; checkpoint. Không thay database hay package. Lưu ý bản runtime dùng output artifacts/customer-password-check, cần build lại output này khi cập nhật backend sau này.

### Đăng ký không cần xác nhận email, gửi thông báo thành công

- Trạng thái: IN_PROGRESS, chờ xác minh email đến hộp thư thật. Đăng ký tạo tài khoản và thông báo trong cùng transaction, không tạo liên kết xác nhận; người dùng có thể đăng nhập ngay cả khi EmailConfirmed=false, không đánh dấu email đã xác minh. Email chứa tên đăng nhập và hướng dẫn dùng mật khẩu đã tạo, không chứa mật khẩu.
- API local 7262 đã cập nhật sang artifacts/customer-registration-notice, bật worker outbox sau kiểm tra chỉ đọc sangtest không có Pending hoặc Sending (Accepted 2, Rejected 1). /health/live và CSRF qua HTTPS trả 200; chưa xác minh Brevo nhận hoặc hộp thư thực nhận email.
- Kiểm thử: build integration PASS 0 lỗi/cảnh báo, frontend TypeScript PASS; với quyền người dùng, --customer-registration-sangtest PASS đăng ký đồng thời, thông báo mã hóa không chứa mật khẩu/liên kết, đăng nhập không xác nhận, cách ly admin và thu hồi cookie; đã dọn fixture PASS.
- File: backend/SangRental.Infrastructure/Security/CustomerRegistrationService.cs, CustomerSignInService.cs, CustomerIdentityServices.cs; backend/SangRental.Api/CustomerAuthEndpoints.cs; frontend/src/messages/customer-auth.json; tests/SangRental.Identity.Integration/CustomerIdentitySqlTests.cs, Program.cs; scripts/run-customer-auth-password-check.ps1; checkpoint. Không thêm package hoặc migration.
- Bước tiếp: kiểm thử email thực với hộp thư người dùng kiểm soát, kiểm tra trạng thái gửi và đăng nhập qua browser. Email không xác minh quyền sở hữu; không dùng EmailConfirmed để khẳng định địa chỉ đã được xác thực.
### Cột danh sách tài khoản khách hàng

- Trạng thái: IN_PROGRESS. Trang quản trị hiển thị bốn cột Tài khoản, Họ tên, Ngày đăng ký và Hoạt động; tên đăng nhập và email lấy từ tài khoản. Các cột còn lại hiển thị chưa có dữ liệu/chưa xác định vì bảng tài khoản hiện chưa lưu họ tên, ngày tạo hoặc trạng thái hoạt động riêng.
- Đã kiểm tra trình duyệt: danh sách tải thành công và hiển thị đủ bốn cột. TypeScript và ESLint admin PASS. Không thay database hoặc thêm package.
- File: admin/sangrental-admin/components/customer-accounts.tsx, docs/CURRENT_TASK.md. Để hiển thị dữ liệu thật cho ba cột còn lại cần bổ sung dữ liệu và thống nhất ý nghĩa trạng thái hoạt động; không suy đoán từ email hoặc trạng thái khóa tạm thời.
### Ngày đăng ký và trạng thái tài khoản khách hàng

- Trạng thái: IN_PROGRESS, chờ kiểm tra tương tác checkbox trong browser. Đã thêm CreatedAtUtc cho tài khoản mới và IsActive cho mọi tài khoản; ngày của tài khoản cũ để trống vì không có nguồn tin cậy. Tài khoản cũ mặc định hoạt động, giữ hành vi đăng nhập trước đó.
- Admin thay đổi checkbox qua API có quyền Admin, CSRF, kiểm tra phiên bản đồng thời và ghi audit trong cùng transaction. Vô hiệu hóa ngăn đăng nhập, thu hồi phiên; kích hoạt cho phép đăng nhập trở lại. Họ tên vẫn chưa có dữ liệu.
- Theo quyền người dùng, migration 20261227000000_CustomerAccountStatus đã áp dụng trên sangtest. Hai API local 7261/7262 đã cập nhật, health 200, endpoint admin ẩn danh 401 và CSRF khách 200; không thay database khác.
- Build integration, TypeScript, ESLint PASS. Kiểm thử SQL fixture PASS: đăng ký đồng thời, ngày tạo, đăng nhập, phân quyền, CSRF, concurrency, thu hồi phiên, bật lại, audit; fixture và audit thử được dọn. Chưa kiểm thử trực quan checkbox browser vì không lấy được trạng thái cửa sổ.
- File: CustomerUser, CustomerRegistrationService, CustomerSignInService, CustomerIdentityServices, CustomerIdentityDbContext và CustomerIdentityMigrations; AdminCustomerEndpoints; admin customer-accounts; AdminCustomerTests, CustomerIdentitySqlTests, Program; hai script runtime local; checkpoint. Không thêm package.
### Canh giữa hoạt động và xóa tài khoản thử

- Trạng thái: COMPLETED. Canh giữa tiêu đề và checkbox Hoạt động; ESLint component PASS.
- Theo yêu cầu người dùng, đã xóa 8 tài khoản fixture bookingcustomer/bookingother trên sangtest. Đối chiếu tên theo runner, email example.invalid và không có booking/claim/login/token phụ thuộc; thao tác trong transaction Serializable, ghi 8 audit xóa và giữ audit cũ. Kiểm tra chỉ đọc sau commit không còn tài khoản email example.invalid. Không xóa tài khoản khác.
- File: admin/sangrental-admin/components/customer-accounts.tsx, artifacts/inspect-test-customer-accounts.ps1, artifacts/delete-test-customer-accounts.ps1 và checkpoint. Chưa kiểm tra trực quan sau chỉnh CSS.
### Menu Tài khoản và quản lý nhân viên

- Trạng thái: IN_PROGRESS, chờ kiểm tra trực quan trang nhân viên bằng phiên Admin. Đã đổi menu Khách hàng thành Tài khoản có hai mục con Khách hàng và Nhân viên; trang nhân viên có danh sách, tạo, sửa, chọn Staff/Manager, ba quyền hiện có và bật/tắt.
- API chỉ cho Admin; không cho tạo/sửa tài khoản Admin qua tính năng này. Có CSRF, validation, kiểm tra phiên bản, transaction, audit vai trò/quyền/trạng thái và đổi security stamp để thu hồi phiên; yêu cầu mật khẩu nhân viên tối thiểu 12 ký tự ngay cả local. Chỉ cấp các quyền đã tồn tại fleet.manage, fleet.approve, catalog.publish cho Manager; không tạo chính sách quyền mới.
- API local 7261 chạy bản artifacts/admin-employee-final, health 200, API ẩn danh 401. Build integration, TypeScript và ESLint admin PASS. Với quyền người dùng, kiểm thử nhân viên giả trên sangtest PASS: xác thực, CSRF, bảo vệ Admin, mật khẩu, tạo đồng thời, vai trò/quyền, cập nhật cũ, thu hồi phiên thực và audit; đã dọn fixture và audit thử.
- File: admin/sangrental-admin/config/navigation.ts, app/(admin)/employees/page.tsx, components/employee-accounts.tsx; backend/SangRental.Api/AdminEmployeeEndpoints.cs, Program.cs; backend/SangRental.Infrastructure/Security/AdminIdentityServices.cs; tests/SangRental.Identity.Integration/AdminEmployeeTests.cs, Program.cs; scripts/run-admin-customer-check.ps1; checkpoint. Không thêm package hoặc migration.
- Chưa kiểm tra đầy đủ thao tác trên browser; công cụ không chọn được tab quản trị. Bước tiếp: mở /employees với Admin và kiểm tra danh sách, giao diện tạo/sửa, menu và trạng thái tải; không dùng mật khẩu thật trong test.

### Phân quyền trang và dọn tài khoản thử — 24/12/2026

- Trạng thái: BLOCKED, đang chờ xác định môi trường và tiêu chí nhận diện tài khoản thử, cùng phạm vi quyền thao tác cho trang được cấp.
- Mục tiêu: Admin cấp quyền xem trang cho Manager/Staff, bảo vệ API tương ứng và xử lý tài khoản thử theo phạm vi được xác nhận; giữ lịch sử nghiệp vụ và các giới hạn vai trò đã duyệt.
- Đã khảo sát: phiên admin hiện chỉ chấp nhận Admin; đa số API yêu cầu AdminAccess; quản lý nhân viên chỉ hỗ trợ ba quyền hành động cho Manager. Đặc tả hạn chế xác nhận tiền mặt và hoàn tiền theo vai trò. Kiểm tra chỉ đọc sangtest không tìm thấy tài khoản khách với email example.invalid.
- Chưa triển khai quyền hoặc xóa tài khoản; chưa kiểm thử chức năng mới. Không thay package hoặc database. File sửa: docs/CURRENT_TASK.md.
- Bước tiếp theo: sau khi làm rõ, đối chiếu tài khoản cụ thể và quan hệ nghiệp vụ; thiết kế quyền trang và quyền hành động, bảo vệ backend/route/menu, kiểm thử authorization và thu hồi phiên.

- Cập nhật sau phản hồi: người dùng yêu cầu xóa mọi tài khoản ngoài Admin và cho phép thao tác trên trang được cấp; vẫn phải giữ các giới hạn nghiệp vụ v2.7 cho tiền mặt, hoàn tiền và quyền Admin. API local được cấu hình dùng sangtest; user-secrets mặc định trỏ SangRentalDb, không xác định các môi trường khác là mục tiêu.
- Kiểm tra sangtest trước xóa: 1 khách không gắn booking, 1 Admin, 0 tài khoản nội bộ khác. Đã xóa tài khoản khách trong transaction Serializable sau khi kiểm tra không có booking/claim/login/token, ghi một audit; xác minh còn 0 tài khoản khách và giữ Admin. Không thay database khác. Chưa xây dựng hoặc kiểm thử phân quyền trang.
- Trạng thái: IN_PROGRESS. Bước tiếp: lập và thực thi ánh xạ trang/API, giữ riêng các thao tác nhạy cảm; cho phép Manager/Staff đăng nhập, cấp quyền qua quản lý nhân viên, lọc menu và chặn truy cập trực tiếp, kiểm thử authorization, CSRF, thu hồi phiên và hành vi nghiệp vụ.

- Tiếp tục phân quyền trang: IN_PROGRESS. Đã triển khai trang Yêu cầu liên hệ: Admin cấp claim `page.inquiries` cho Staff/Manager; API yêu cầu claim hoặc Admin, menu lọc theo quyền, proxy xác minh phiên và từ chối các trang chưa ánh xạ; thay quyền đổi security stamp. Các quyền đội xe hiện có giữ nguyên, không mở quyền Admin hay tiền mặt.
- Kiểm thử: build API và integration 0 lỗi/cảnh báo; kiểm thử policy không SQL PASS (Admin, Staff/Manager có và không có quyền, ẩn danh, vai trò khác, không mở Admin/fleet); kiểm thử HTTP/SQL sangtest PASS: tạo nhân viên giả có quyền, đăng nhập, API liên hệ 200, API nhân viên 403, thu hồi quyền vô hiệu phiên ngay, CSRF, concurrency, audit và dọn fixture. TypeScript, ESLint mục tiêu và production build admin PASS. Lượt đầu build trong sandbox bị lỗi tải font; build ngoài sandbox PASS. Chưa kiểm thử browser hay khởi động lại API/admin.
- File đã sửa: backend/SangRental.Infrastructure/Security/AdminIdentityServices.cs, backend/SangRental.Api/AdminEmployeeEndpoints.cs, InquiryEndpoints.cs; admin/sangrental-admin/proxy.ts, services/admin-session.ts, app/(admin)/layout.tsx, components/layout/sidebar.tsx, components/employee-accounts.tsx; tests/SangRental.Identity.Integration/PagePermissionTests.cs, AdminEmployeeTests.cs, Program.cs; checkpoint. Không thêm package, migration hoặc dữ liệu nghiệp vụ.
- Chưa hoàn thành: ánh xạ tất cả trang khác và API/phụ thuộc, các thao tác được cấp theo trang có kiểm soát nghiệp vụ, kiểm thử quyền/CSRF/concurrency theo từng chức năng và giao diện browser. Chưa thể coi yêu cầu hoàn thành; giữ từ chối mặc định cho những trang chưa ánh xạ. Bước tiếp: bổ sung từng nhóm trang, bao gồm quyền hành động và dữ liệu dùng chung, kiểm thử trực tiếp và thu hồi quyền.

- Phân quyền trang tiếp tục: IN_PROGRESS. Đã thêm quyền riêng cho Album khách hàng và Đánh giá khách hàng cho Staff/Manager; menu, proxy, màn hình nhân viên và API thống nhất theo quyền. Người có quyền album được xem ảnh nháp, tải lên, công bố, sắp xếp và gỡ ảnh; người có quyền đánh giá được tạo và công bố/ẩn theo validation xác nhận nguồn. Không mở quyền chéo giữa hai trang; các trang khác tiếp tục mặc định từ chối.
- Kiểm thử thực tế: build API/integration PASS 0 lỗi/cảnh báo; policy không SQL PASS; album SQL/HTTP PASS kiểm tra nhân viên có/không quyền, quyền chéo, ảnh nháp, upload, công bố, gỡ, sắp xếp, CSRF và stale version; đánh giá SQL/HTTP PASS kiểm tra quyền, tạo, công bố/ẩn, xác nhận nguồn, CSRF và stale version; runner xóa fixture. Test tài khoản thực PASS cấp ba quyền, đăng nhập, gọi API và thu hồi phiên; dọn tài khoản giả. Admin typecheck, ESLint mục tiêu và production build PASS. Chưa kiểm thử browser hoặc restart ứng dụng.
- File: backend/SangRental.Infrastructure/Security/AdminIdentityServices.cs; backend/SangRental.Api/AdminEmployeeEndpoints.cs, CustomerAlbumEndpoints.cs, CustomerReviewEndpoints.cs; admin/sangrental-admin/config/page-permissions.ts, config/navigation.ts, proxy.ts, components/layout/sidebar.tsx, components/employee-accounts.tsx; tests/SangRental.Identity.Integration/PagePermissionTests.cs, AdminEmployeeTests.cs, CustomerAlbumTests.cs, CustomerReviewTests.cs; checkpoint. Không thêm package/migration.
- Chưa hoàn thành: danh mục, đội xe, đơn/thuê, bài viết, khách hàng, voucher, dashboard và cài đặt; cần ánh xạ từng API dùng chung, thao tác nhạy cảm và kiểm thử chức năng trước khi mở quyền. Không bật các trang chưa hoàn tất.


### B? thanh d??i album kh?ch h?ng ? 25/12/2026

- Tr?ng th?i: COMPLETED. ?? b? thanh ch?a ??nh check-in t? kh?ch h?ng? v? li?n k?t ??t xe theo ?nh y?u c?u; gi? nguy?n album v? tr?nh xem ?nh.
- File: frontend/src/components/home/customer-album.tsx; docs/CURRENT_TASK.md. Kh?ng th?m package.
- Ki?m tra: ESLint m?c ti?u; ch?a ki?m tra tr?c quan tr?n tr?nh duy?t. Kh?ng c?n b??c tri?n khai trong ph?m vi y?u c?u.


### ?n ?i?u khi?n ??nh gi? kh?ch h?ng ? 25/12/2026

- Tr?ng th?i: COMPLETED. ?? b? n?t d?ng t? tr??t v? ?n thanh cu?n ngang; gi? t? tr??t v? thao t?c cu?n.
- File: frontend/src/components/home/customer-reviews.tsx; docs/CURRENT_TASK.md. Kh?ng th?m package.
- Ki?m th?: ESLint m?c ti?u PASS; ch?a ki?m tra tr?c quan tr?n tr?nh duy?t. Kh?ng c?n b??c tri?n khai trong ph?m vi y?u c?u.


### Giao diện footer và kích thước logo — 25/12/2026

- Trạng thái: COMPLETED. Đã tăng kích thước logo header; thiết kế footer nền tối bốn cột theo ảnh, dùng logo, liên hệ, mạng xã hội và danh mục thực tế; các liên kết hỗ trợ trỏ tới trang hiện có. Không thêm package hay nội dung chính sách chưa được phê duyệt.
- File: frontend/src/components/layout/brand-mark.tsx, site-footer.tsx, site-chrome.tsx; frontend/src/app/layout.tsx; frontend/src/messages/footer.json và checkpoint.
- Kiểm thử: ESLint mục tiêu và production build PASS. Đã kiểm tra trực quan desktop; chưa kiểm tra trực quan mobile hoặc footer riêng của màn hình đặt xe.

### Đồng bộ logo header khách hàng — 25/12/2026

- Trạng thái: IN_PROGRESS. Header trang chủ, trang tài khoản, danh mục và đặt xe được nối với logo đã lưu từ cài đặt công khai; bổ sung proxy ảnh logo và biểu tượng dự phòng nếu ảnh lỗi. Không thêm package. Cần xác minh trực quan và trang tài khoản/đặt xe bằng dữ liệu phù hợp.
- File: frontend/src/app/layout.tsx, frontend/src/app/media/system-logo/[year]/[month]/[day]/[file]/route.ts, frontend/src/components/layout/brand-mark.tsx, site-header.tsx, site-chrome.tsx, frontend/src/components/home/home-header.tsx và checkpoint.
- Kiểm thử: ESLint mục tiêu và production build PASS. HTTP localhost trang chủ và /xe có URL logo; ảnh logo trả 200 image/webp; đường dẫn logo không hợp lệ trả 404. Không xác minh trực quan, trang tài khoản bị lỗi kết nối trong lượt kiểm tra và mã đặt xe ví dụ trả 404.

### Căn giữa biểu tượng liên hệ — 25/12/2026

- Trạng thái: COMPLETED. Đã căn giữa nhóm biểu tượng mạng xã hội trong phần liên hệ.
- File: frontend/src/components/home/home-contact.tsx, docs/CURRENT_TASK.md. Không thêm package. ESLint mục tiêu PASS; chưa kiểm tra trực quan.

### Nút số điện thoại — 25/12/2026

- Trạng thái: COMPLETED. Đã bỏ chữ “Gọi” khỏi nút liên hệ, giữ biểu tượng, số điện thoại và liên kết gọi.
- File: frontend/src/components/home/home-contact.tsx, docs/CURRENT_TASK.md. Không thêm package. ESLint mục tiêu PASS; chưa kiểm tra trực quan.

### Giao diện đánh giá khách hàng — 25/12/2026

- Trạng thái: IN_PROGRESS. Đã thiết kế lại khu vực đánh giá theo ảnh và thêm nút chuyển trái/phải, giữ tự trượt, cuộn chạm và dữ liệu đánh giá thực; không tạo thông tin xác thực, tiêu đề hay tổng đánh giá giả.
- File: frontend/src/components/home/customer-reviews.tsx, frontend/src/messages/album.json và checkpoint. Không thêm package.
- Kiểm thử: ESLint mục tiêu PASS; production build PASS. Đã xem giao diện desktop; chưa xác minh hoàn tất thao tác hai nút và mobile vì người dùng dừng thao tác trình duyệt. Bước tiếp theo: kiểm tra chuyển trái/phải, vòng lặp, tự trượt và mobile.

### Mobile map display ? 25/12/2026

- Đã xác định nguyên nhân trong Chrome Device Mode: DPR 2 làm iframe Google khác miền chỉ vẽ một nửa mỗi chiều; chuyển DPR sang 1 thì bản đồ lấp đầy khung ngay, không sửa code. Trùng báo cáo Chromium https://issues.chromium.org/issues/590532657. Đã kiểm tra trực quan DPR 1 tại 360, 768, 1024 và 1440 px đều đầy khung. Chưa kiểm tra trên điện thoại thật; giữ IN_PROGRESS cho xác minh thiết bị thật. Để DevTools ở Responsive 425 px, DPR 1 cho người dùng kiểm tra.

- Yêu cầu responsive bản đồ: IN_PROGRESS. Đã đặt khung cao 280 px mobile, 360 px tablet, tối thiểu 420 px hoặc cao bằng cột cạnh trên desktop; iframe có title, lazy, block, không viền và phủ khung. Không thêm package, giữ vị trí. File: frontend/src/components/home/home-contact.tsx.
- Chrome Device Mode tại 360, 768, 1024 và 1440 px: khung responsive nhưng nội dung Google Maps vẫn chỉ vẽ một phần; chưa xác định nguyên nhân gốc hoặc sửa được. Cần tiếp tục kiểm tra iframe Google và đối chiếu trên thiết bị thật/trình duyệt khác.
- Build frontend PASS; ESLint file sửa PASS. npm run lint FAIL với 1.208 lỗi và 15.145 cảnh báo, gồm file sinh trong .next-customer-local và các test có sẵn.

- Kiểm tra tiếp: desktop Chrome hiển thị đủ khung; giả lập Responsive 425 px và iPhone SE vẫn lỗi. Tải sớm iframe và đổi hostname nhúng không khắc phục; đã khôi phục hai thử nghiệm. Zoom trang và Google đều 100%. Chưa xác định được cách sửa an toàn; cần kiểm tra trên điện thoại thật hoặc trình duyệt khác và tiếp tục điều tra nội dung iframe. Trạng thái: BLOCKED.

- Đã kiểm tra localhost:3000 trong Chrome giả lập mobile: iframe ngoài 391 × 318 px, nội dung Google Maps bên trong khoảng 196 × 159 px; lỗi vẫn tái hiện sau tải lại. Chưa xác định nguyên nhân hoặc sửa được. Trạng thái: IN_PROGRESS; bước tiếp theo là kiểm tra khác biệt trình duyệt và cách nhúng Google Maps.

- Status: IN_PROGRESS. Made the map iframe fill its container explicitly; the screenshot suggests an embedded map sizing issue, but the root cause and fix require browser verification.
- Files: frontend/src/components/home/home-contact.tsx and this checkpoint. No packages added.
- Verification: targeted ESLint passed. Next: inspect the rendered iframe and Google Maps content at mobile size.

- Mobile map follow-up: BLOCKED. The user reports the issue persists after the iframe sizing change. Browser access host is unavailable and no local frontend listener was found on ports 3000?3002; the cause and correction remain unverified. Next: inspect the running page and iframe at mobile size.

### Kiểm tra đăng ký tài khoản — 25/12/2026
- Trạng thái: BLOCKED. HTTPS localhost:7448 không kết nối được tại thời điểm kiểm tra; chưa tái hiện được lỗi đăng ký hoặc xác định nguyên nhân riêng của thao tác gửi biểu mẫu.
- Cấu hình local yêu cầu Caddy cổng 7448 chuyển tiếp Next cổng 3002, frontend bật CUSTOMER_IDENTITY_UI_ENABLED và API HTTPS; backend cũng cần bật CustomerIdentity. Không thay code, package hoặc database.
- Kiểm thử: curl HTTPS localhost:7448 thất bại kết nối. Bước tiếp theo: khởi động môi trường phù hợp và kiểm tra thông báo/trạng thái yêu cầu đăng ký, không tạo dữ liệu khi chưa được phép.


- Tiếp tục: đã khởi động frontend 3002, Caddy 7448 và API sangtest 7262; kiểm tra HTTPS trang tài khoản HTTP 200 và API CSRF HTTP 200. Không tạo tài khoản, không kiểm tra đăng nhập/đăng ký thực tế; dịch vụ local cần tiếp tục chạy. Không sửa code hoặc package.


### Đăng nhập Google — 25/12/2026
- Trạng thái: BLOCKED, chờ quyết định xử lý email trùng và Google OAuth Client ID của SangRental.
- Mục tiêu: bổ sung đăng nhập/đăng ký nhanh bằng Google trên trang tài khoản, bảo vệ phiên khách hàng và không tự liên kết sai tài khoản.
- Đã khảo sát Hub88: dùng Google Identity Services, backend kiểm tra token và tự liên kết email trùng; SangRental đã có bảng liên kết đăng nhập ngoài nhưng chưa tích hợp Google. Google khuyến nghị xác minh token server và dùng sub làm định danh.
- Chưa sửa code hoặc package, chưa kiểm thử. Tiếp theo: thống nhất chính sách liên kết, cấu hình Client ID, triển khai và kiểm thử bảo mật, xử lý tài khoản trùng, khóa tài khoản và phiên.


- Cập nhật yêu cầu: lần đầu Google yêu cầu username trong popup; lần sau đăng nhập bằng Google; email đã dùng bởi Google không được đăng ký thường. Không có yêu cầu mã giới thiệu. Cần triển khai kiểm tra trùng ở backend và bảo đảm tài khoản không tự liên kết chéo. Chưa nhận Google Client ID cho origin local; chưa triển khai hoặc kiểm thử.


- Đã nhận Google OAuth Client ID công khai của SangRental cho cấu hình local. Yêu cầu: đăng nhập Google lần đầu chọn username; email Google đã tồn tại không được đăng ký thường. Đã kiểm tra cấu hình Identity, UserLogins, endpoint, popup và kiểm thử sẵn có. Chưa sửa code, chưa tích hợp, chưa kiểm thử; không coi Client ID là bằng chứng Google đã hoạt động. Bước tiếp theo: triển khai xác minh ID token, chống giả mạo và xử lý giao dịch tạo tài khoản/liên kết, UI và kiểm thử bảo mật/concurrency.


- Triển khai Google: IN_PROGRESS. Đã thêm nút Google Identity Services, popup nhập username lần đầu, endpoint xác minh chữ ký/issuer/audience/hạn/nonce gắn CSRF/email verified, lưu Google sub trong UserLogins và tạo cookie khách; tài khoản bị khóa/vô hiệu/2FA không được đăng nhập, không tự liên kết email trùng. Đăng ký thường báo email trùng khi đã liên kết Google. Cấu hình Client ID local trong hai script; không thêm package/migration.
- File: backend/SangRental.Infrastructure/Security/CustomerGoogleSignInService.cs, CustomerIdentityServices.cs, CustomerRegistrationService.cs, CustomerSignInService.cs; backend/SangRental.Api/CustomerAuthEndpoints.cs; frontend/src/components/customer/google-sign-in.tsx, customer-auth-form.tsx; frontend/src/app/tai-khoan/page.tsx, frontend/src/app/api/customer/[...path]/route.ts, frontend/src/messages/customer-auth.json; scripts/run-customer-auth-frontend.ps1, run-customer-auth-sangtest.ps1; tests/SangRental.Identity.Integration/GoogleCustomerTokenTests.cs, Program.cs; frontend/tests/customer-proxy.test.mjs.
- Kiểm thử: build API và integration PASS, frontend production build/typecheck/ESLint mục tiêu PASS; test token giả chữ ký/audience/nonce/hạn/email và DI Identity PASS; proxy PASS. Chưa kiểm thử thực tế Google, browser, SQL đăng ký/trùng/concurrency/khóa hoặc khởi động lại frontend/API đang chạy; không ghi database. Chức năng chưa nghiệm thu, cần chạy bản mới và kiểm thử với test user và database được cho phép.


- Khởi động lại môi trường để người dùng tự thử: frontend cổng 3002 với Client ID và API cổng 7262 chạy bản build artifacts/google-customer-tests; Caddy 7448 giữ nguyên. Trang HTTPS /tai-khoan HTTP 200 và chứa Client ID; CSRF 200; POST Google với credential rỗng trả 400 invalid. Chưa kiểm thử Google thật hoặc tạo tài khoản, không ghi database. Trạng thái chức năng vẫn IN_PROGRESS; API hiện chạy từ artifact, không phải bin Debug thông thường.


- Google button follow-up: IN_PROGRESS. Fixed corrupted Vietnamese labels and expanded Google-rendered button width responsively up to 400 px. Targeted ESLint PASS; account page HTTP 200 contains corrected text. Google personalized rendering and visual sizing remain unverified in browser; no package or database change.


- Google button width: limited to 300 px and available container width; remains centered. No package or database change; browser appearance not yet verified.


- Google button width reduced to 280 px, constrained by container and centered; no package or database change. Browser appearance not verified.


### Customer username rule - IN_PROGRESS
- Implemented ASCII letters and digits only for new password and Google accounts; uppercase is converted to lowercase, whitespace and special characters rejected. Existing accounts remain able to sign in. Files: CustomerUsername.cs, CustomerRegistrationService.cs, CustomerGoogleSignInService.cs, customer-auth-form.tsx, google-sign-in.tsx, customer-auth.json, CustomerIdentityTests.cs; no package or migration.
- Checks: backend/integration build PASS; identity configuration and username normalization/rejection tests PASS; frontend TypeScript and targeted ESLint PASS. Restarted local API using artifacts/username-rule-tests, invalid username HTTP 400 without database write. Browser and real Google registration not tested; original Google authentication task remains IN_PROGRESS.


- Google button size: IN_PROGRESS. Hub88 uses CSS scale(1.25); applied the same proportional scaling at viewport widths >= 480 px and kept smaller screens unscaled, with vertical spacing. File: frontend/src/components/customer/google-sign-in.tsx. Targeted ESLint PASS; account page HTTP 200. Visual browser and Google click behavior not rechecked; no package or database change.


- Google button alignment: IN_PROGRESS. Removed explicit width and logo alignment to match Hub88 Google configuration; scale 1.25 above 390 px, unscaled on smaller screens. File frontend/src/components/customer/google-sign-in.tsx. Browser appearance not yet verified; no package or database change.


### Google registration emails - IN_PROGRESS
- Added encrypted customer and configured admin notifications to the same database transaction as first Google account creation and linking; repeat login does not enqueue. Uses Notifications:AdminEmail with existing Brevo sender fallback, no migration or new package. Missing admin address is logged and customer email remains queued.
- Files: CustomerGoogleRegistrationNotifications.cs, CustomerGoogleSignInService.cs, CustomerIdentityServices.cs, CustomerIdentityTests.cs, checkpoint. Backend/integration build and identity/message creation test PASS; local API 7262 restarted from artifacts/google-notification-tests and CSRF HTTP 200. Read-only sangtest outbox inspection: Accepted 2, Rejected 1, no Pending at inspection. No actual Google registration, DB write test, concurrent registration test, provider delivery, or browser test performed.
- BLOCKER: local customer API outbox worker disabled; awaiting user decision to enable shared worker, which also sends other queued notification types. Existing Google accounts are not retroactively notified. Next: confirm worker scope, recipient configuration, test atomic outbox and delivery on explicitly authorized test data.


### Account deletion - BLOCKED
- User requests Admin deletion of customer and Staff/Manager accounts, preventing login and allowing username/email reuse. User also says old customer orders/business history must not be retained or associated; clarification requested whether system-wide deletion or only detachment, because project rules require retaining business and transaction history.
- Findings: Bookings.CustomerId references customer_identity.Users with RESTRICT; customer history queries use CustomerId. Existing activity endpoints revoke sessions but do not delete identities or free usernames/emails. No deletion code, migration or database action executed. Earlier independent change: clearer generic login-failure messages in frontend customer-auth.json/customer-auth-form.tsx and admin account/login/page.tsx; targeted ESLint both PASS and frontend production build PASS; admin production build and browser not tested.
- Next: after scope clarification, implement authorized deletion and staff/admin authorization, CSRF, concurrency, audit, session revocation, reuse and history behavior; verify with approved isolated database and browser. Do not delete existing data without explicit operation approval.


### Account deletion continuation - IN_PROGRESS
- User confirmed permanent removal of customer orders and transactions, and blocking deletion until active rental/hold/payment/refund obligations are resolved. User authorized synthetic test writes and cleanup on local sangtest only.
- Independent staff/manager work: added admin-only DELETE endpoint with CSRF, concurrency version, Admin-role protection, transactional audit and account removal; admin employee screen has confirmation and delete button. Files: AdminEmployeeEndpoints.cs, employee-accounts.tsx, AdminEmployeeTests.cs. API/integration build PASS; admin targeted ESLint, TypeScript and production build PASS (sandbox build first failed fetching Google Fonts; escalated build PASS). SQL/HTTP test on sangtest PASS for role authorization, CSRF, stale version, Admin protection, deletion, audit, username/email availability and failed login; synthetic fixture cleanup PASS. Browser not tested; no deployment/restart.
- Customer deletion remains BLOCKED: booking and payment records are append-only, hold restricted foreign keys and private documents live outside SQL. SePay uses transaction ID for webhook idempotency and deleting it allows a replay to reappear as a reconciliation item. Asked user whether a minimal webhook deduplication marker may be retained; awaiting response. No customer data deletion code or operation performed. Prior Google email/outbox question remains unresolved.


- User authorized retaining minimal SePay webhook deduplication markers without name/email/order contents/amount after customer deletion. Customer deletion still not implemented: design needs atomic serialization with webhook processing, safe cleanup of private document objects and outbox, blocking unresolved transactions/rentals/refunds, concurrency and authorization tests, and a migration review. No customer records deleted or migrations applied.



## Chatbot Gemini trang ch? ? 26/12/2026

- Tr?ng th?i: IN_PROGRESS. M?c ti?u: t? v?n gi? m? c?a v? m?u xe theo nhu c?u b?ng d? li?u c?ng khai, qua Gemini ph?a server.
- ?? th?m giao di?n chat, API server gi? kh?a, ??c c?i ??t v? catalog c?ng khai, gi?i h?n ??u v?o/t?c ?? theo ti?n tr?nh v? x? l? khi d? li?u ho?c Gemini kh?ng s?n s?ng; c?nh b?o g?i n?i dung t?i Google. Kh?ng th?m package hay s?a database.
- File: frontend/src/app/api/chat/route.ts, frontend/src/components/home/home-chat.tsx, frontend/src/messages/chat.json, frontend/src/app/page.tsx, frontend/.env.example, docs/CURRENT_TASK.md.
- TypeScript, ESLint m?c ti?u v? production build frontend PASS. Ch?a ki?m th? Gemini th?t, browser, ?? ch?nh x?c c?u tr? l?i hay mi?n ph?/quota c?a d? ?n; c?n API key do ng??i d?ng c?u h?nh. API c?ng khai kh?ng c? tr??ng ri?ng s? ch?/ph?n kh?i; hi?n ch? d?ng t?m t?t c?ng b?. Danh m?c tr?n 50 m?u s? b?o kh?ng kh? d?ng ?? tr?nh thi?u d? li?u. Gi?i h?n t?c ?? trong b? nh? kh?ng ?? b?o v? tri?n khai nhi?u instance.
- Ti?p theo: x?c minh Gemini, browser v? c?c t?nh hu?ng th?c t? sau khi c?u h?nh kh?a; b? sung ngu?n d? li?u c? c?u tr?c, ph?n trang v? gi?i h?n t?p trung n?u c?n v?n h?nh.

### Sửa chữ và vị trí chatbot
- Trạng thái: IN_PROGRESS; đã khôi phục tiếng Việt trong giao diện và chỉ dẫn Gemini, xếp nút chatbot dưới nút điện thoại trong nhóm liên hệ bên phải.
- File: frontend/src/messages/chat.json, frontend/src/app/api/chat/route.ts, frontend/src/components/home/home-chat.tsx, floating-contact.tsx, frontend/src/app/page.tsx. Không thêm package.
- Kiểm thử: TypeScript và ESLint các file liên quan PASS. Chưa kiểm tra giao diện trình duyệt hoặc kết nối Gemini thực tế; cần xác minh các phần này.

- Biểu tượng chatbot: đã thêm ảnh người dùng cung cấp tại frontend/public/chatbot.webp và dùng làm nút mở chatbot; khi mở vẫn hiển thị dấu đóng. TypeScript và ESLint component PASS; chưa kiểm tra trực quan trên trình duyệt. Không thêm package.
- Đã bỏ nền và khung tròn của nút, tăng ảnh chatbot lên 80 px. ESLint component PASS; chưa kiểm tra trực quan trên trình duyệt.
- Đã thay biểu tượng chatbot bằng ảnh màu xanh do người dùng cung cấp, dùng tên tệp mới để tránh ảnh cũ trong cache; chưa kiểm tra trực quan trên trình duyệt.
- Tăng kích thước ảnh chatbot lên 112 px theo yêu cầu; chưa kiểm tra trực quan trên trình duyệt.
- Tăng ảnh chatbot lên 128 px và thêm biểu tượng tin nhắn trên nút mở; chưa kiểm tra trực quan trên trình duyệt.
- Thay biểu tượng tin nhắn nhỏ bằng bong bóng lời chào cạnh robot theo mẫu người dùng; chưa kiểm tra trực quan trên trình duyệt.
- Dịch nút chatbot và bong bóng sang trái 24 px để tránh ảnh bị cắt ở mép phải; chưa kiểm tra trực quan trên trình duyệt.
- Điều chỉnh nút điện thoại: nền 44 px, biểu tượng 28 px; ảnh Zalo người dùng gửi chưa có đường dẫn tệp để sử dụng, cần người dùng cung cấp tệp hoặc đường dẫn. Chưa kiểm tra trực quan trình duyệt.
- Đã nhận tệp ảnh Zalo và thay nút Zalo bằng ảnh tại frontend/public/social-icons/zalo.webp; giữ liên kết hiện có. Chưa kiểm tra trực quan trình duyệt.
- Đã căn nút điện thoại và Zalo cùng kích thước 50 px; chưa kiểm tra trực quan trên trình duyệt.
- Giữ vùng bấm điện thoại 50 px, thu nền xanh còn 44 px và tăng biểu tượng lên 32 px; chưa kiểm tra trực quan trên trình duyệt.
- Đã thay ảnh chatbot bằng aichatbot.webp người dùng cung cấp; ẩn lời chào dưới 1024 px, áp dụng chuyển động fa-shake trên mobile/tablet khi không bật giảm chuyển động. Chưa kiểm tra trực quan trình duyệt.
- Tăng kích thước biểu tượng điện thoại từ 32 lên 36 px; chưa kiểm tra trực quan trên trình duyệt.
- Bật chuyển động fa-shake cho ảnh chatbot cả trên desktop, vẫn tôn trọng tùy chọn giảm chuyển động; chưa kiểm tra trực quan trên trình duyệt.

### Sửa lỗi hydration thẻ xe
- Trạng thái: IN_PROGRESS. Truyền trạng thái BOOKING_UI_ENABLED từ server vào thẻ xe trên trang chủ và danh mục để server và client render cùng nút đặt xe; không thay đổi quyền hoặc chính sách đặt xe.
- File: frontend/src/app/page.tsx, frontend/src/components/home/home-fleet.tsx, frontend/src/components/catalog/catalog-card.tsx, catalog-list.tsx.
- Kiểm thử: TypeScript và ESLint các file liên quan PASS. Chưa tái kiểm tra trình duyệt hoặc luồng đặt xe thực tế.

### Quản trị hai ô ưu đãi trang chủ
- Trạng thái: IN_PROGRESS. Đã bổ sung cấu hình nhãn, tiêu đề, mô tả cho từng ô trong Cài đặt hệ thống; API công khai trả nội dung và trang chủ hiển thị, để trống dùng mặc định. Đây là nội dung hiển thị, không tự áp dụng giảm giá.
- File: backend/SangRental.Domain/CatalogFleet/SystemSettings.cs, backend/SangRental.Infrastructure/Persistence/SangRentalDbContext.cs và Migrations/20261227010000_HomeOfferSettings.cs, SangRentalDbContextModelSnapshot.cs, backend/SangRental.Api/SystemSettingsEndpoints.cs, admin/sangrental-admin/components/system-settings.tsx, frontend/src/lib/catalog/api.ts, frontend/src/components/home/home-offers.tsx, frontend/src/app/page.tsx. Không thêm package.
- Kiểm thử: build API PASS 0 lỗi/cảnh báo; frontend và admin TypeScript PASS; ESLint các file liên quan PASS. Công cụ tạo migration tự động không build được với output mặc định; migration được viết thủ công, chưa xác minh tạo SQL hoặc áp dụng. Chưa thử SQL, API, phân quyền, CSRF, concurrency hoặc trình duyệt.
- Blocker: chưa áp dụng migration vì quy định không tự cập nhật database. Cần xác định database test được phép, kiểm tra SQL/migration, được người dùng cho phép áp dụng rồi xác minh lưu/đọc, quyền, CSRF và xung đột; không khởi động API mới trỏ database chưa migrate vì các truy vấn cài đặt sẽ lỗi.
- Đã làm mới phần giới thiệu và hai ô ưu đãi theo mẫu: màu kem/cam và xanh biển, nhãn, biểu tượng phương tiện và nút nổi bật; giữ nội dung cấu hình, không đưa mức giảm chưa được xác nhận. File frontend/src/components/home/home-offers.tsx; TypeScript và ESLint mục tiêu PASS. Chưa kiểm tra trực quan trên trình duyệt; cấu hình Admin vẫn chờ migration và kiểm thử như trên.
- Điều chỉnh tiếp theo mẫu: thêm hình minh họa cầu, thẻ ưu đãi tỷ lệ lệch, huy hiệu và ảnh xe từ danh mục nếu có; chưa đưa các tỷ lệ giảm chưa được duyệt. File frontend/src/components/home/home-offers.tsx, frontend/src/app/page.tsx, frontend/public/images/offers-bridge.png. Production build và ESLint PASS; chưa đối chiếu trực quan trình duyệt hoặc kiểm tra dữ liệu thực tế. Cấu hình Admin vẫn chờ migration và kiểm thử.
- Người dùng xác nhận 5%/20% trong ảnh là minh họa, Admin cấu hình. Đã dựng lại thẻ theo mẫu với hình xe tạo mới, huy hiệu hiện tỷ lệ đọc từ nội dung Admin khi có, dải thông tin và tiêu đề hai màu; không tự tạo chính sách giá. File home-offers.tsx, home-offers.json, page.tsx, public/images/offer-scooter.png và offer-car.png. Production build, TypeScript và ESLint PASS; chưa kiểm tra trực quan, chưa giống nguyên mẫu từng chi tiết, cấu hình vẫn chờ migration và kiểm thử thực tế.
- Khôi phục ba chuỗi tiếng Việt bị ghi thành dấu hỏi trong home-offers.json; kiểm tra các chuỗi này bằng Node PASS. Chưa kiểm tra trực quan sau khi sửa.
- Người dùng đồng ý hiển thị 5% và 20% như mẫu công khai. Đã thêm trường phần trăm riêng cho từng ô ở Admin và API, trang chủ đọc trường tương ứng; chưa cấu hình thì hiển thị 5%/20% có nhãn mức giảm mẫu. Admin có thể dùng {percent} trong tiêu đề/mô tả để đồng bộ số. Chỉ khi chỉnh trường tương ứng mới lưu, không tự lưu mẫu khi thay cài đặt khác. Các giá trị này chỉ là nội dung hiển thị, không tự áp dụng vào đặt xe; voucher cấu hình riêng. Đã sửa nhãn tiếng Việt Admin.
- Đã bổ sung hai cột nullable trong migration chưa áp dụng; build API PASS, frontend production build PASS, Admin TypeScript và ESLint PASS. Chưa kiểm tra SQL/migration, luồng lưu/đọc thực tế, ủy quyền, CSRF, concurrency và browser. Cần người dùng xác nhận database test và cho phép áp dụng migration trước khi kiểm thử; không khởi động API mới với database chưa migration.
- Tiếp tục sau khi người dùng cho phép trên sangtest: đã xác minh SQL local 127.0.0.1:1436, chỉ pending 20261227010000_HomeOfferSettings, áp migration thành công và xác nhận không còn migration chờ. Kiểm thử EF lưu/đọc phần trăm bằng giao dịch hoàn tác PASS, stale rowversion bị từ chối PASS, xác nhận không còn dữ liệu tổng hợp PASS; API public GET, từ chối anonymous/Staff và thiếu CSRF PASS. File test tests/SangRental.Identity.Integration/HomeOfferTests.cs, Program.cs. Không thay dữ liệu cấu hình thật. Chưa kiểm thử lưu API có CSRF hợp lệ, concurrency qua HTTP, browser hoặc chạy lại dịch vụ local phiên bản mới; trạng thái IN_PROGRESS.
- Theo yêu cầu, cập nhật câu chữ mặc định, 3 gạch đầu dòng, huy hiệu và nút gần ảnh mẫu; phần trăm vẫn lấy từ Admin, có thông báo đây là nội dung minh họa vì người dùng xác nhận mức mẫu và chưa xác minh tự áp dụng. File frontend/src/components/home/home-offers.tsx, frontend/src/messages/home-offers.json. Frontend production build và ESLint PASS; chưa đối chiếu trực quan browser, chưa xác minh nội dung ưu đãi thực tế hoặc hành vi tự động áp dụng.
- Đã đặt hình xe và danh sách mô tả thành hai cột riêng để tránh hình đè chữ; ESLint component PASS, chưa kiểm tra trực quan trên trình duyệt.
- Khôi phục khối bốn đặc quyền miễn phí đã vô tình bị bỏ, dùng nội dung theo hình người dùng cung cấp; giữ các ô ưu đãi hiện tại. ESLint component và TypeScript PASS, chưa kiểm tra trực quan trên trình duyệt.
- Theo đính chính, đã phục hồi nội dung bốn đặc quyền đúng phiên bản trước khi thay đổi (HEAD), thay vì nội dung mới; đối chiếu 15 chuỗi với bản gốc PASS và ESLint component PASS. Chưa kiểm tra trực quan trên trình duyệt.
- Bỏ dải bốn mục Nhiều dòng xe/Thông tin rõ ràng/Tư vấn trực tiếp/Lựa chọn linh hoạt theo yêu cầu; giữ khối bốn đặc quyền cũ.

### Giao diện và câu hỏi gợi ý chatbot
- Trạng thái: IN_PROGRESS. Đã thiết kế lại khung chat theo mẫu, thêm nút gửi nhanh câu hỏi tìm xe, giờ mở cửa, tư vấn lịch trình và nút tập trung ô nhập; giữ cảnh báo dữ liệu và xử lý lỗi. Có khóa gửi đồng thời và tự cuộn đến tin nhắn.
- File: frontend/src/components/home/home-chat.tsx, frontend/src/messages/chat.json. Không thêm package.
- Kiểm thử: ESLint component, TypeScript và frontend production build PASS. Chưa kiểm tra giao diện desktop/mobile trên trình duyệt, chưa kiểm tra gửi gợi ý thực tế với Gemini và API catalog; frontend local không chạy tại thời điểm kiểm tra. Cần xác minh các hành vi này trước khi đánh dấu hoàn tất.
- Lỗi câu hỏi tiếp theo: chưa xác định được nguyên nhân cụ thể từ ảnh vì frontend trước đó gộp mọi lỗi. Đã phân biệt giới hạn yêu cầu và thiếu dữ liệu, trả HTTP 429 khi Gemini báo 429, thêm thử lại và chỉ đưa lượt thành công vào lịch sử gửi tiếp. ESLint và TypeScript PASS; chưa tái hiện hoặc thử Gemini thực tế. Cần kiểm tra HTTP/error code ở môi trường đang chạy; giới hạn model response quá 1000 ký tự và rate limit 10 yêu cầu/phút theo tiến trình vẫn là giới hạn hiện tại.
- Đã làm dịu màu khung chat: đầu trang xanh trầm, nền hội thoại trung tính và bong bóng màu nhạt; ESLint component PASS. Chưa kiểm tra trực quan trên trình duyệt.
- Thêm chấm xanh trang trí cạnh dòng Trợ lý ảo SangRental; không kiểm tra trạng thái kết nối thực tế. Chưa kiểm tra trực quan trên trình duyệt.
- Đổi nền hội thoại sang hồng nhạt, tin nhắn khách nền hồng chữ trắng, tin nhắn AI nền trắng chữ đen. ESLint component PASS; chưa kiểm tra trực quan trên trình duyệt.
- Thống nhất tông hồng cho tiêu đề, cảnh báo, nút gợi ý và ô nhập chat; ESLint component PASS, chưa kiểm tra trực quan trên trình duyệt.

## Điều chỉnh Back to top và khung chat — 27/12/2026

- Trạng thái: COMPLETED. Ẩn Back to top khi khung chat mở; thu gọn phần đầu để tăng không gian nội dung.
- File: frontend/src/components/home/floating-contact.tsx, frontend/src/components/home/home-chat.tsx. Không thêm package.
- Kiểm thử: ESLint mục tiêu và TypeScript frontend thành công. Chưa kiểm tra trực quan trên trình duyệt; nên xác minh trên màn hình nhỏ và khi cuộn trang.
- Không còn bước triển khai bắt buộc; bước tiếp theo là kiểm tra trực quan nếu có trình duyệt phù hợp.

## Lời chào chatbot — 27/12/2026

- Trạng thái: COMPLETED. Đổi lời chào thành “Bạn cần thuê xe? Hỏi mình nhé!” và thiết kế lại bong bóng cùng biểu tượng tin nhắn.
- File: frontend/src/messages/chat.json, frontend/src/components/home/home-chat.tsx; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan trên trình duyệt. Bước tiếp theo: kiểm tra giao diện desktop khi có trình duyệt phù hợp.

## Màu bong bóng lời chào — 27/12/2026

- Trạng thái: COMPLETED. Đổi nền bong bóng sang hồng nhạt, chữ đen và biểu tượng tông hồng.
- File: frontend/src/components/home/home-chat.tsx; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan trên trình duyệt.

## Font giá xe — 27/12/2026

- Trạng thái: COMPLETED. Đổi font của .type-price sang Onest và giữ độ đậm 900.
- File: frontend/src/app/globals.css, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: xác minh quy tắc CSS và font Onest hỗ trợ weight 900; chưa kiểm tra trực quan trên trình duyệt.

## Tăng kích thước giá xe — 27/12/2026

- Trạng thái: COMPLETED. Tăng giá trên card đội xe từ 20px lên 22px, giữ font Onest và độ đậm 900.
- File: frontend/src/app/globals.css, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: xác minh quy tắc CSS; chưa kiểm tra trực quan hoặc xuống dòng trên trình duyệt.

## Nhãn nổi bật card xe — 27/12/2026

- Trạng thái: COMPLETED. Thiết kế nhãn nổi bật theo ảnh tham khảo với chuyển màu cam–đỏ, viền sáng, icon vương miện và dấu phân cách; áp dụng cho card xe.
- File: frontend/src/components/catalog/catalog-card.tsx, frontend/src/app/globals.css, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component và TypeScript thành công; chưa kiểm tra trực quan trên trình duyệt.

## Album khách hàng desktop — 27/12/2026

- Trạng thái: IN_PROGRESS. Đã chỉnh lại vị trí cố định tám ô desktop theo ảnh mẫu; phần còn lại mở bằng nút dùng số ảnh thực tế. Ít ảnh dùng lưới đơn giản; giữ mobile/tablet và trình xem ảnh.
- File: frontend/src/components/home/customer-album.tsx, frontend/src/messages/album.json, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component và TypeScript thành công. Chưa kiểm tra trực quan: công cụ trình duyệt không khả dụng; cần đối chiếu bố cục thực tế với ảnh mẫu.

## Sửa lưới album desktop bị co — 27/12/2026

- Trạng thái: IN_PROGRESS. Loại bỏ quy tắc grid-rows-3 ghi đè chiều cao ba hàng, khiến ảnh bị co; giữ bố cục các ô theo ảnh mẫu.
- File: frontend/src/components/home/customer-album.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component và TypeScript thành công; kiểm tra CSS build xác nhận grid-rows-3 từng ghi đè chiều cao. Chưa xác minh trực quan do công cụ trình duyệt không khả dụng.

## Icon máy ảnh trên nút album — 27/12/2026

- Trạng thái: COMPLETED. Thêm icon máy ảnh Font Awesome trước chữ trên nút xem thêm ảnh.
- File: frontend/src/components/home/customer-album.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan trên trình duyệt.

## Cân bằng album trên tablet — 27/12/2026

- Trạng thái: COMPLETED. Phân bổ ảnh theo cột riêng trên mobile/tablet; với tablet khi dư một ảnh, hiển thị ảnh cuối thành hàng riêng để giảm khoảng trống, giữ tỷ lệ ảnh xen kẽ và desktop.
- File: frontend/src/components/home/customer-album.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component và TypeScript thành công; chưa kiểm tra trực quan trên trình duyệt.

## Bố cục ảnh album bất cân xứng — 27/12/2026

- Trạng thái: COMPLETED. Điều chỉnh album mobile/tablet thành lưới hai hoặc ba cột với tỷ lệ ảnh xen kẽ, giữ desktop và trình xem ảnh.
- File: frontend/src/components/home/customer-album.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component và TypeScript thành công; chưa kiểm tra trực quan trên trình duyệt.

## Album khách hàng trên mobile và tablet — 27/12/2026

- Trạng thái: COMPLETED. Thay lưới lệch hàng trên mobile/tablet bằng dải ảnh cuộn ngang, có điểm dừng theo ảnh; giữ bố cục desktop và trình xem ảnh.
- File: frontend/src/components/home/customer-album.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component và TypeScript thành công; chưa kiểm tra trực quan và thao tác vuốt trên thiết bị hoặc trình duyệt.

## Lưới album khách hàng — 27/12/2026

- Trạng thái: COMPLETED. Đổi album mobile/tablet sang lưới ảnh đồng đều: hai cột trên mobile, ba cột trên tablet; một ảnh được căn giữa. Giữ bố cục desktop và trình xem ảnh.
- File: frontend/src/components/home/customer-album.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component và TypeScript thành công; chưa kiểm tra trực quan trên trình duyệt.

## Đơn vị giá trên card xe — 27/12/2026

- Trạng thái: COMPLETED. Đổi đơn vị giá trên card xe từ VND sang đ, giữ cách định dạng số và các nơi khác.
- File: frontend/src/components/catalog/catalog-card.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan trên trình duyệt.

## Chuyển phần phí giao xe — 27/12/2026

- Trạng thái: COMPLETED. Chuyển component phí giao xe từ trang system-settings sang booking-locations; giữ nguyên component, API và phân quyền.
- File: admin/sangrental-admin/app/(admin)/system-settings/page.tsx, admin/sangrental-admin/app/(admin)/booking-locations/page.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint hai trang và TypeScript admin thành công; chưa kiểm tra trực quan hoặc lưu dữ liệu trên trình duyệt.

## Đổi tiêu đề đội xe — 27/12/2026

- Trạng thái: COMPLETED. Đổi tiêu đề thành “Các mẫu xe được yêu thích nhất”.
- File: frontend/src/messages/home-hero.json, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: kiểm tra JSON hợp lệ; chưa kiểm tra trực quan trên trình duyệt.
## Giao diện đăng ký tư vấn và ảnh quản trị — 27/12/2026

- Trạng thái: IN_PROGRESS. Đã dựng giao diện hai cột, giữ luồng gửi tư vấn; thêm lựa chọn tải, thay và bỏ ảnh trong cài đặt hệ thống, dùng ảnh mặc định khi chưa chọn.
- Người dùng cho phép áp dụng migration đang chờ trên sangtest. Đã xác minh đích `sangtest` tại 127.0.0.1:1436: chỉ `20261227020000_InquiryImage` đang chờ; đã áp dụng thành công, không còn migration chờ. Không cập nhật database khác.
- File: frontend/src/components/catalog/inquiry-form.tsx, frontend/src/messages/inquiry.json, frontend/src/app/page.tsx, frontend/src/lib/catalog/api.ts, admin/sangrental-admin/components/system-settings.tsx, backend/SangRental.Api/SystemSettingsEndpoints.cs, backend/SangRental.Domain/CatalogFleet/SystemSettings.cs, backend/SangRental.Infrastructure/Persistence/SangRentalDbContext.cs, Migrations/SangRentalDbContextModelSnapshot.cs và migration mới. Không thêm package.
- Kiểm thử: build API và runner thành công; build frontend, ESLint mục tiêu và TypeScript frontend/admin thành công. Trên sangtest: lưu/đọc đường dẫn ảnh giả trong transaction và rollback, xác nhận dữ liệu giả không còn; kiểm tra phiên bản cũ, đọc API công khai, từ chối anonymous/staff và thiếu CSRF đều đạt. HTTP tải ảnh thành công với storage trong bộ nhớ; ảnh chưa lưu cài đặt bị từ chối truy cập và không lưu lại ảnh thử. Chưa kiểm thử browser hoặc lưu/thay ảnh qua HTTP với storage thực tế.
- Tiếp theo: xác minh tải/lưu/thay ảnh qua HTTP và giao diện responsive; không dùng dữ liệu thật làm fixture.
## Tạm ẩn chỉnh sửa ưu đãi trong admin — 27/12/2026

- Trạng thái: COMPLETED. Ẩn phần chỉnh nội dung hai ô ưu đãi trong cài đặt admin; khi lưu cài đặt khác, không gửi cập nhật các trường ưu đãi. Giữ nguyên phần ưu đãi trên trang chủ và dữ liệu đã lưu.
- File: admin/sangrental-admin/components/system-settings.tsx. Không thêm package hoặc cập nhật database.
- Kiểm thử: ESLint mục tiêu và TypeScript admin thành công; chưa kiểm tra trực quan trên trình duyệt.
## Giao diện logo trong cài đặt admin — 27/12/2026

- Trạng thái: COMPLETED. Hiển thị nút xóa trên ảnh khi hover hoặc focus; sau khi xóa hiện khung dấu cộng để chọn logo mới. Trên màn hình nhỏ nút xóa luôn hiển thị. Thay đổi chỉ áp dụng sau khi lưu cài đặt.
- File: admin/sangrental-admin/components/system-settings.tsx. Không thêm package hoặc cập nhật database.
- Kiểm thử: ESLint mục tiêu và TypeScript admin thành công; chưa kiểm tra trực quan trên trình duyệt.
## Giao diện cấu hình phí giao xe — 27/12/2026

- Trạng thái: COMPLETED. Chia các mức thành khung riêng, giải thích giới hạn và mức cuối, hiển thị khoảng cách theo mức trước và làm rõ thao tác thêm, xóa, lưu; giữ nguyên cách tính và API.
- File: admin/sangrental-admin/components/delivery-fee-settings.tsx. Không thêm package hoặc cập nhật database.
- Kiểm thử: ESLint mục tiêu và TypeScript admin thành công; chưa kiểm tra trực quan trên trình duyệt.
## Căn hàng ô phí giao xe — 27/12/2026

- Trạng thái: COMPLETED. Căn ô khoảng cách không giới hạn và ô phí theo cùng khoảng cách nhãn và chiều cao.
- File: admin/sangrental-admin/components/delivery-fee-settings.tsx. ESLint mục tiêu thành công; chưa kiểm tra trực quan trên trình duyệt.
## Tiêu đề bảng yêu cầu liên hệ — 27/12/2026

- Trạng thái: COMPLETED. Thêm nền xanh nhạt và đường phân cách cho hàng tiêu đề, căn khoảng cách các ô với nội dung.
- File: admin/sangrental-admin/components/inquiry-list.tsx. ESLint mục tiêu thành công; chưa kiểm tra trực quan trên trình duyệt. Không thêm package.
## Thống nhất bảng nghiệp vụ admin — 27/12/2026

- Trạng thái: COMPLETED. Dùng kiểu chung cho các bảng nghiệp vụ admin: khung bo góc, viền, tiêu đề nền xám nhạt, khoảng cách và đường phân cách; giữ cột, bộ lọc và thao tác của từng bảng. Không thay đổi các trang demo bị chặn.
- File: admin/sangrental-admin/app/globals.css và các component bảng nghiệp vụ trong admin/sangrental-admin/components. Không thêm package, không thay đổi database.
- Kiểm thử: ESLint mục tiêu, TypeScript và production build admin thành công. Build đầu bị chặn tải Google Fonts; build lại có mạng thành công. Chưa kiểm tra trực quan trên trình duyệt hoặc từng bộ lọc responsive.
## Mở rộng quyền trang admin — 27/12/2026

- Trạng thái: IN_PROGRESS. Người dùng đã xác nhận thay đổi chính sách: nhân viên và quản lý được thực hiện mọi thao tác trên trang được cấp, kể cả thanh toán, hoàn tiền và phân quyền. Đây là thay đổi đối với giới hạn trong đặc tả cũ; chưa được triển khai đầy đủ.
- Đã thêm quyền `page.employees` ở danh sách cấp quyền, menu và API; cấp quyền này cho phép quản lý tài khoản nhân viên, kể cả phân quyền; vẫn bảo vệ tài khoản Admin. Kiểm thử quyền, CSRF, concurrency, thu hồi phiên, audit trên sangtest thành công; fixture tài khoản giả được dọn. Các trang khác chưa triển khai.
- File: backend/SangRental.Infrastructure/Security/AdminIdentityServices.cs, backend/SangRental.Api/AdminEmployeeEndpoints.cs, admin/sangrental-admin/config/page-permissions.ts, admin/sangrental-admin/components/layout/sidebar.tsx, tests/SangRental.Identity.Integration/PagePermissionTests.cs và AdminEmployeeTests.cs. Không migration hoặc thay đổi dữ liệu thường trực có chủ ý.
- Tiếp theo: hoàn tất kiểm thử trang nhân viên và cleanup, sau đó ánh xạ từng trang còn lại, API liên quan và quyền nghiệp vụ, kiểm thử authorization, thu hồi quyền, concurrency và idempotency với dữ liệu giả được dọn. Không coi yêu cầu toàn bộ đã hoàn thành.

## Liên kết địa chỉ Google Maps — 27/12/2026

- Trạng thái: COMPLETED. Bấm địa chỉ liên hệ để mở Google Maps trong tab mới, tìm theo địa chỉ đang hiển thị; không thêm package.
- File: frontend/src/components/home/home-contact.tsx, docs/CURRENT_TASK.md.
- Kiểm thử: ESLint component thành công. Chưa kiểm tra trực tiếp trên trình duyệt hoặc xác minh kết quả định vị của Google Maps.
- Bước tiếp theo: kiểm tra liên kết và vị trí thực tế trên Google Maps khi có trình duyệt.
## Bản đồ từ link chia sẻ — 27/12/2026

- Trạng thái: IN_PROGRESS. Mục tiêu: admin tiếp tục dùng link chia sẻ và bản đồ hiển thị đúng địa điểm.
- Đã ưu tiên tên địa điểm hoặc truy vấn trong URL Google Maps thay cho tọa độ khi có; vẫn dự phòng tọa độ và giữ xác thực redirect. Bấm địa chỉ mở link chia sẻ gốc đã kiểm tra.
- File: frontend/src/lib/catalog/google-map.ts, frontend/src/components/home/home-contact.tsx, frontend/src/app/page.tsx, frontend/tests/google-map.test.mjs; không thêm package.
- Kiểm thử: node tests/google-map.test.mjs và ESLint các file frontend liên quan thành công. Chưa truy cập được link thực tế từ môi trường này, chưa xác minh browser, tên địa điểm hoặc kết quả nhúng Google; tên tìm kiếm có thể không xác định duy nhất địa điểm.
- Bước tiếp theo: kiểm tra link người dùng cung cấp trên môi trường có mạng và xác minh vị trí; điều chỉnh tiếp nếu Google vẫn không xác định đúng.
## Lời nhắn bong bóng chat — 27/12/2026

- Trạng thái: COMPLETED. Đổi lời nhắn thành “Để mình giúp bạn chọn xe!” và dùng biểu tượng Font Awesome Weixin.
- File: frontend/src/components/home/home-chat.tsx, frontend/src/messages/chat.json, frontend/public/social-icons/weixin.svg, docs/CURRENT_TASK.md. Không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan trên trình duyệt.
## Biểu tượng bong bóng chat — 27/12/2026

- Trạng thái: COMPLETED. Bỏ nền tròn quanh biểu tượng Weixin và tăng kích thước lên 22px.
- File: frontend/src/components/home/home-chat.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan trên trình duyệt.
## Ảnh nền ưu đãi — 27/12/2026

- Trạng thái: IN_PROGRESS. Đã đổi nguồn ảnh nền phần ưu đãi sang URL người dùng cung cấp; giữ lớp phủ giúp đọc chữ.
- File: frontend/src/components/home/home-offers.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công. Môi trường không kết nối được máy chủ ảnh nên chưa xác minh tải ảnh hoặc giao diện trình duyệt; ảnh phụ thuộc máy chủ bên ngoài.
- Tiếp theo: kiểm tra URL ảnh và bố cục desktop/mobile trên môi trường có mạng.
## Banner ưu đãi liên kết đội xe — 27/12/2026

- Trạng thái: BLOCKED. Mục tiêu: thay phần banner đầu ưu đãi bằng đúng ảnh người dùng gửi, bấm bất kỳ vị trí nào cuộn tới mục đội xe; giữ các nội dung ưu đãi bên dưới.
- Đã xác định đích cuộn `#doi-xe` trong frontend/src/components/home/home-fleet.tsx. Ảnh trong hội thoại chưa có tệp hoặc đường dẫn truy cập được trong workspace; chưa sửa giao diện để tránh hiển thị ảnh lỗi.
- File thay đổi: docs/CURRENT_TASK.md. Kiểm thử: chưa chạy vì chưa triển khai.
- Bước tiếp theo: nhận đường dẫn tệp ảnh trong workspace, thêm banner và liên kết cuộn, sau đó kiểm thử.
## Banner ưu đãi liên kết đội xe — tiếp tục

- Trạng thái: COMPLETED. Đã dùng ảnh người dùng cung cấp làm banner, bỏ chữ và lớp phủ riêng trên banner; bấm bất kỳ vị trí trên ảnh sẽ cuộn tới `#doi-xe`. Giữ các thẻ ưu đãi và đặc quyền bên dưới.
- File: frontend/src/components/home/home-offers.tsx, frontend/public/images/offer-banner.png, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; đã đối chiếu đích cuộn và cấu hình cuộn mượt có sẵn trong code. Chưa kiểm tra trực quan và thao tác trên trình duyệt, đặc biệt ở màn hình nhỏ.
## Bo góc banner ưu đãi — 27/12/2026

- Trạng thái: COMPLETED. Bo tròn các góc banner, giữ liên kết cuộn đến đội xe.
- File: frontend/src/components/home/home-offers.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan trên trình duyệt.
## Bỏ dòng thông tin giá ở trang chủ — 27/12/2026

- Trạng thái: COMPLETED. Bỏ dòng “Giá và ưu đãi được tính theo mẫu xe và thời gian thuê.” khỏi phần đầu trang chủ.
- File: frontend/src/components/home/home-hero.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan trên trình duyệt.
## Giá thuê dự kiến trên trang chủ — 27/12/2026

- Trạng thái: IN_PROGRESS. Bỏ câu hướng dẫn và đoạn nội dung phí bên dưới; hiển thị dấu gạch khi chưa chọn đủ mẫu xe và thời gian, giữ giá thuê từ API báo giá backend khi lựa chọn hợp lệ.
- File: frontend/src/components/home/home-hero.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công. Chưa xác minh báo giá thực tế với backend/database hoặc thao tác trình duyệt; giá không bao gồm phí giao nhận và chưa tự chọn voucher.
- Bước tiếp theo: kiểm tra bằng mẫu xe và khoảng thuê có dữ liệu thật trên môi trường đang chạy.
## Chọn lịch ở trang chủ — 27/12/2026

- Trạng thái: COMPLETED. Tách ngày và giờ thành các trường riêng cho nhận và trả xe; giữ cách gửi khoảng thời gian GMT+7 đến API báo giá.
- File: frontend/src/components/home/home-hero.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component và TypeScript thành công. Chưa kiểm tra giao diện, thao tác lịch trên desktop/mobile hoặc báo giá thực tế qua backend; giao diện lịch và giờ vẫn phụ thuộc trình duyệt.
## Chọn phút theo khoảng 15 phút — 27/12/2026

- Trạng thái: COMPLETED. Chọn giờ 24 giờ và phút 00, 15, 30 hoặc 45 cho nhận và trả xe; khi chọn giờ mặc định phút 00.
- File: frontend/src/components/home/home-hero.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component và TypeScript thành công; chưa kiểm tra trực quan và tương tác trên trình duyệt.
## Giao diện đặt nhanh theo mẫu — 27/12/2026

- Trạng thái: IN_PROGRESS. Đã bố trí khung theo mẫu với các bước đánh số, lựa chọn loại xe, mẫu xe, nhận/trả, thời gian thuê, địa điểm và bảng giá. Giữ chọn phút 00/15/30/45 và liên kết xem xe hiện có.
- Giá và đơn giá lấy từ API báo giá; hiển thị là tiền thuê dự kiến, chưa bao gồm giao nhận hoặc voucher chưa chọn. Không tạo giá hay ưu đãi mẫu.
- File: frontend/src/components/home/home-hero.tsx, frontend/src/messages/home-hero.json, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; TypeScript lần đầu lỗi thiếu chuỗi giao diện, đã bổ sung và chạy lại thành công. Chưa kiểm tra trực quan desktop/mobile hoặc báo giá backend thực tế.
- Tiếp theo: kiểm tra bố cục và thao tác trên trình duyệt, đối chiếu giá với backend đang chạy.
## Thu gọn khung đặt nhanh — 27/12/2026

- Trạng thái: IN_PROGRESS. Thu gọn khoảng cách, phần giá và hai ô lịch; mỗi ô ngày có một danh sách giờ cách nhau 15 phút. Sửa ký tự tiền tệ và dấu chờ bị hiển thị thành dấu hỏi.
- File: frontend/src/components/home/home-hero.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component và TypeScript thành công. Chưa kiểm tra trực quan hoặc tương tác desktop/mobile; chưa xác minh báo giá với backend thực tế.
- Tiếp theo: kiểm tra bố cục và chọn giờ trên trình duyệt theo ảnh mẫu.
## Thứ tự đội xe trang chủ — 27/12/2026

- Trạng thái: COMPLETED. Đưa mục đội xe nổi bật ngay dưới banner đầu trang, trước ưu đãi và danh mục phương tiện.
- File: frontend/src/app/page.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint trang chủ thành công; chưa kiểm tra trực quan trên trình duyệt.
## Card xe nổi bật theo mẫu — 27/12/2026

- Trạng thái: IN_PROGRESS. Đã đổi card xe nổi bật sang ảnh nền sáng, nhãn nổi bật, giá nhấn màu cam và hai nút bo tròn Liên hệ/Đặt ngay; liên hệ giữ luồng chọn mẫu tư vấn hiện có, đặt xe vẫn theo cấu hình.
- Không tự tạo thông số động cơ, chỗ ngồi, hộp số, nhãn khác hoặc chức năng yêu thích vì dữ liệu/luồng tương ứng chưa có trên card; chưa tái hiện toàn bộ mẫu.
- File: frontend/src/components/catalog/catalog-card.tsx, frontend/src/components/catalog/inquiry-link.tsx, frontend/src/messages/home-hero.json, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint các component và TypeScript thành công trước chỉnh dấu phân cách tĩnh; chưa kiểm tra trực quan desktop/mobile hoặc thao tác liên hệ/đặt xe trên trình duyệt.
- Tiếp theo: kiểm tra thực tế giao diện và luồng liên hệ/đặt xe theo cấu hình.
## Xe nổi bật và yêu thích — 27/12/2026

- Trạng thái: IN_PROGRESS. Đã bổ sung nút tim lưu/bỏ yêu thích trên trình duyệt, bộ lọc yêu thích trong danh sách xe nổi bật, lọc theo loại thực tế và danh sách cuộn có nút điều hướng. Không đồng bộ tài khoản hoặc giữa thiết bị.
- Card hiển thị thông số đã xác minh khi có; API danh sách trả các trường số chỗ, dung tích và hộp số từ bản ghi Verified. Không tạo nhãn hoặc thông số giả, không thêm package hoặc migration.
- File: frontend/src/components/home/home-fleet.tsx, frontend/src/components/catalog/catalog-card.tsx, frontend/src/lib/catalog/types.ts, frontend/src/messages/home-hero.json, backend/SangRental.Application/CatalogFleet/PublicCatalogContracts.cs, backend/SangRental.Infrastructure/Persistence/PublicCatalogQueryService.cs, docs/CURRENT_TASK.md.
- Kiểm thử: ESLint, TypeScript thành công; build API --no-restore thành công 0 lỗi/cảnh báo khi dùng thư mục intermediate riêng (lần đầu lỗi quyền ghi obj cũ). Chưa kiểm thử browser/mobile, lưu/xóa và đồng bộ giữa tab, API/SQL với thông số thật hoặc đối chiếu trực quan hoàn toàn với ảnh.
- Tiếp theo: kiểm thử browser với dữ liệu thực và API trong môi trường cho phép; xác nhận giao diện và nhãn hộp số theo dữ liệu hiện có.
## Hai hàng xe nổi bật và biểu tượng yêu thích — 27/12/2026

- Trạng thái: IN_PROGRESS. Chỉnh tim chưa chọn thành nét viền, khi yêu thích hiện tim màu; danh sách cuộn hiển thị tối đa hai hàng sản phẩm theo chiều ngang.
- File: frontend/src/components/catalog/catalog-card.tsx, frontend/src/components/home/home-fleet.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint các component và TypeScript thành công. Chưa kiểm tra trực quan hoặc thao tác cuộn, yêu thích trên desktop/mobile.
- Tiếp theo: kiểm tra hiển thị hai hàng và hai trạng thái tim trên trình duyệt với dữ liệu thực.
## Sửa lại biểu tượng yêu thích — 27/12/2026

- Trạng thái: IN_PROGRESS. Render trực tiếp nét viền từ hình Font Awesome để trái tim chưa chọn không bị tô đặc; tim đã chọn giữ màu đỏ. Giữ bố cục hai hàng.
- File: frontend/src/components/catalog/catalog-card.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint các component và TypeScript thành công; chưa kiểm tra trực quan hai trạng thái trên trình duyệt.
- Tiếp theo: xác minh hình tim và hai hàng bằng trình duyệt với dữ liệu thực.
## Tim Font Awesome regular — 27/12/2026

- Trạng thái: COMPLETED. Dùng hình Font Awesome regular heart; viền chuyển đỏ khi chọn và trở lại màu mặc định khi bỏ chọn. Giữ cơ chế yêu thích hiện có.
- File: frontend/src/components/catalog/catalog-card.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component và TypeScript thành công; chưa kiểm tra trực quan hoặc thao tác trên trình duyệt.
## Chuẩn hóa typography giao diện khách hàng — 27/12/2026

- Trạng thái: IN_PROGRESS. Đã tích hợp Space Grotesk và Onest qua next/font/google tại root layout; tạo token --font-heading/--font-body, ánh xạ Tailwind và thang chữ responsive cho heading, tên xe, giá, nội dung và điều khiển. Áp dụng font cho notification portal; giảm font-weight 800/900 trong CSS liên quan.
- Loại bỏ Arial/Inter hardcode và import Be Vietnam Pro khỏi CSS giao diện khách hàng; không sửa giao diện admin, API, schema hay package.
- File: frontend/src/app/layout.tsx, frontend/src/app/globals.css, frontend/src/components/catalog/booking-summary.css, frontend/src/components/catalog/checkout-result.css, frontend/src/components/catalog/catalog-card.tsx, frontend/src/components/home/home-hero.tsx, docs/CURRENT_TASK.md. Next build tự sinh lại frontend/next-env.d.ts; không lưu thay đổi cấu hình build tạm trong tsconfig.
- Kiểm thử: eslint src thành công; npm run typecheck thành công; production build thành công với mạng và output tạm riêng; CSS build chứa dải ký tự tiếng Việt cho hai font. Lint toàn dự án thất bại do 4 lỗi no-require-imports trong tests/customer-booking-browser.cjs, tests/customer-mock-api.cjs và một warning no-unused-expressions trong tests/booking-documents-proxy.test.mjs, không thuộc thay đổi typography.
- Chưa kiểm tra computed styles, dấu tiếng Việt thực tế, overflow hoặc responsive trên browser; chưa kiểm tra từng route có dữ liệu, thanh toán, portal và admin/staff trực quan. Next build đã tự sinh lại next-env.d.ts vốn có thay đổi chưa commit; nội dung trước build chưa được lưu riêng để đối chiếu.
- Tiếp theo: kiểm tra browser desktop/tablet/mobile trên các route và popup với dữ liệu phù hợp, xác minh font thực tế/overflow, khắc phục các xung đột còn lại; xử lý lint test riêng nếu được yêu cầu.
## Cỡ chữ card xe nổi bật — 27/12/2026

- Trạng thái: COMPLETED. Giảm tên xe và giá trên card xe nổi bật xuống 18px; bỏ tiền tố “Từ”, giữ giá và đơn vị theo dữ liệu hiện có.
- File: frontend/src/components/catalog/catalog-card.tsx, frontend/src/app/globals.css, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan hoặc xuống dòng giá trên trình duyệt.
## Tăng kích thước tim yêu thích — 27/12/2026

- Trạng thái: COMPLETED. Tăng icon lên 24px và vùng bấm 44px; chưa chọn dùng tim regular, đã chọn dùng tim solid màu đỏ.
- File: frontend/src/components/catalog/catalog-card.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan và thao tác trên trình duyệt.

## Bổ sung thông tin card xe — 27/12/2026

- Trạng thái: COMPLETED. Lần đầu thao tác sửa không được áp dụng dù đã báo hoàn thành; đã sửa lại, xác minh file có phân loại xe và hãng xe trên card đội xe trang chủ, giữ các thông số hiện có.
- File: frontend/src/components/catalog/catalog-card.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử sau sửa: ESLint component và TypeScript thành công; chưa kiểm tra trực quan trên trình duyệt.

## Màu và độ đậm tên xe — 27/12/2026

- Trạng thái: COMPLETED. Tên xe trên card đội xe trang chủ có màu đen và độ đậm 700.
- File: frontend/src/app/globals.css, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: xác minh quy tắc CSS trong file; chưa kiểm tra trực quan trên trình duyệt.

## Độ đậm giá xe — 27/12/2026

- Trạng thái: COMPLETED. Giá trên card đội xe trang chủ có độ đậm 700, giữ màu và kích thước.
- File: frontend/src/app/globals.css, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: xác minh quy tắc CSS; chưa kiểm tra trực quan trên trình duyệt.

## Logo hãng xe — 27/12/2026

- Trạng thái: IN_PROGRESS. Đã thêm chọn, xem trước, xóa logo khi thêm/sửa hãng; API lưu đường dẫn ảnh, kiểm tra ảnh đã tải, giữ kiểm tra quyền và rowversion hiện có. Chuẩn bị migration BrandLogo, chưa áp dụng database.
- File: admin/sangrental-admin/components/catalog-management.tsx; backend/SangRental.Api/{AdminEndpoints,CatalogManagementEndpoints,SystemSettingsEndpoints,BrandLogoValidation}.cs; backend/SangRental.Application/CatalogFleet/CatalogFleetContracts.cs; backend/SangRental.Domain/CatalogFleet/CatalogFleetEntities.cs; backend/SangRental.Infrastructure/Persistence/{BrandManagementService,CatalogFleetSetupService,CatalogFleetModelConfiguration}.cs và Migrations/{20261227030000_BrandLogo,SangRentalDbContextModelSnapshot}.cs; docs/CURRENT_TASK.md. Không thêm package.
- Kiểm thử: ESLint component và TypeScript admin thành công; build API với output riêng thành công 0 lỗi/cảnh báo. Build mặc định bị khóa bởi API đang chạy. Chưa chạy migration, kiểm thử API/database hoặc browser.
- Người dùng cho phép áp dụng migration và khởi động backend dùng sangtest. Đã xác minh SQL local 127.0.0.1:1436, chỉ BrandLogo pending; áp dụng thành công và xác nhận không còn migration pending. Backend Release mới chạy tại https://localhost:7261, dùng sangtest và giữ các cờ nghiệp vụ như script chạy trước.
- Điều tra hiển thị logo: backend cũ có thể bỏ qua logoUrl và báo lưu thành công; giao diện đã cảnh báo khi danh sách hãng trả về không có trường logoUrl và ngăn tải logo trong trường hợp phát hiện này. Chưa xác minh API runtime/database; ảnh xem trước chưa chứng minh đã lưu.
- Kiểm thử sau khởi động: health/ready Healthy HTTP 200 và catalog/facets HTTP 200. Chưa kiểm tra tạo/sửa/xóa logo qua browser hoặc kiểm thử quyền và xung đột phiên bản; người dùng có thể cần chọn lại ảnh từng lưu bằng backend cũ.
- Tiếp theo: kiểm tra thêm/sửa logo trên browser và kiểm thử quyền, CSRF, xung đột phiên bản trong môi trường sangtest.

## Giao diện chọn logo hãng xe — 27/12/2026

- Trạng thái: COMPLETED cho thay đổi giao diện. Ô chọn ảnh là hình vuông có dấu cộng; khi chọn ảnh hiển thị bản xem trước và có thể bấm để thay ảnh.
- File: admin/sangrental-admin/components/catalog-management.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan trên trình duyệt. Chức năng lưu logo vẫn chờ migration và kiểm thử như checkpoint Logo hãng xe.

## Cột logo danh sách hãng xe — 27/12/2026

- Trạng thái: COMPLETED cho giao diện. Danh sách hãng hiển thị cột logo hoặc thông báo chưa có logo; danh sách loại xe không thay đổi.
- File: admin/sangrental-admin/components/catalog-management.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan hoặc dữ liệu thực trên trình duyệt. Phần lưu logo vẫn chờ migration như checkpoint Logo hãng xe.

## Điều chỉnh giá trên card xe — 27/12/2026

- Trạng thái: COMPLETED. Tăng giá từ 18px lên 20px và đổi phần giá cùng đơn vị sang màu đỏ.
- File: frontend/src/app/globals.css, frontend/src/components/catalog/catalog-card.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan trên trình duyệt.

## Gỡ trang chi tiết mẫu xe — 27/12/2026

- Trạng thái: COMPLETED. Đường dẫn chi tiết của model-3a4befe1bc97475ab5c2650189e51d59 trả 404; loại liên kết đến trang đó, giữ trang của các mẫu khác và dữ liệu xe.
- File: frontend/src/lib/catalog/detail-page.ts, frontend/src/app/xe/[code]/page.tsx, frontend/src/app/bao-gia/[code]/page.tsx, frontend/src/components/catalog/catalog-card.tsx, frontend/src/components/home/home-hero.tsx, docs/CURRENT_TASK.md. Không thêm package.
- Kiểm thử: ESLint các file và TypeScript thành công; chưa kiểm tra HTTP hoặc trình duyệt.

## Gỡ thêm trang chi tiết mẫu xe — 27/12/2026

- Trạng thái: COMPLETED. Thêm model-7812baee7ef04cafb46cb298e2e26961 vào quy tắc chặn trang chi tiết và liên kết, giữ quy tắc đã có.
- File: frontend/src/lib/catalog/detail-page.ts, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint và TypeScript thành công; chưa kiểm tra HTTP hoặc trình duyệt.

## Gỡ toàn bộ trang chi tiết xe — 27/12/2026

- Trạng thái: COMPLETED. Mọi đường dẫn /xe/[code] gọi notFound; bỏ liên kết chi tiết trên card, đưa tìm nhanh và quay lại báo giá về danh sách xe. Giữ /xe và dữ liệu, nghiệp vụ đặt xe.
- File: frontend/src/app/xe/[code]/page.tsx, frontend/src/app/bao-gia/[code]/page.tsx, frontend/src/components/catalog/catalog-card.tsx, frontend/src/components/home/home-hero.tsx, frontend/src/messages/pricing.json, docs/CURRENT_TASK.md; xóa frontend/src/lib/catalog/detail-page.ts. Không thêm package.
- Kiểm thử: ESLint các file liên quan và TypeScript thành công; tìm kiếm xác nhận không còn liên kết nội bộ đến chi tiết xe. Chưa kiểm tra HTTP hoặc trình duyệt.

## Bố cục card và icon yêu thích — 27/12/2026

- Trạng thái: COMPLETED. Tăng icon tim lên 32px; xếp card theo hàng với 1–4 cột tùy chiều rộng màn hình, hết chỗ mới xuống hàng tiếp theo.
- File: frontend/src/components/catalog/catalog-card.tsx, frontend/src/components/home/home-fleet.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint hai component và TypeScript thành công. Chưa kiểm tra trực quan trên trình duyệt.

## Điều chỉnh icon tim — 27/12/2026

- Trạng thái: COMPLETED. Giảm icon tim xuống 28px, giữ vùng bấm 44px.
- File: frontend/src/components/catalog/catalog-card.tsx, docs/CURRENT_TASK.md; không thêm package.
- Kiểm thử: ESLint component thành công; chưa kiểm tra trực quan trên trình duyệt.


## Ghi ch? ?nh album kh?ch h?ng ? 27/12/2026

- Tr?ng th?i: IN_PROGRESS ? giao di?n ?? c?p nh?t, ch?a x?c minh browser v? l?u d? li?u qua API th?c t?.
- M?c ti?u: ch?nh ghi ch? d??i t?ng ?nh qu?n tr?, b? hai n?t m?i t?n v? hi?n th? ghi ch? k?m icon v? tr? tr?n ?nh trang ch?.
- ?? th?c hi?n: t?n d?ng tr??ng Caption v? API ch?nh s?a s?n c?; b? n?t m?i t?n, gi? k?o th? v? b? sung s?p x?p b?ng b?n ph?m qua n?t tay n?m; hi?n th? nh?n v? tr? tr?n desktop v? mobile.
- File s?a trong nhi?m v?: admin/sangrental-admin/components/customer-album.tsx, frontend/src/components/home/customer-album.tsx, docs/CURRENT_TASK.md. Kh?ng th?m package ho?c migration.
- Ki?m th?: ESLint m?c ti?u v? TypeScript --noEmit cho c? admin v? frontend PASS. Ch?a ki?m th? tr?c quan ho?c ghi database/API th?c t?.
- Ti?p theo: x?c minh l?u ghi ch?, s?p x?p v? hi?n th? tr?n browser v?i m?i tr??ng ???c ph?p.
- 27/12/2026: Thu gọn ô ghi chú album admin, đặt nút lưu biểu tượng cạnh ô nhập; ESLint mục tiêu và TypeScript admin PASS. Chưa kiểm tra trực quan trên browser.
- 27/12/2026: Album mobile/tablet hiển thị tối đa 10 ảnh và nút xem thêm khi còn ảnh; trình xem điều hướng toàn bộ ảnh API trả về, desktop giữ bố cục 8 ảnh và cập nhật số ảnh còn lại. ESLint mục tiêu và TypeScript frontend PASS; chưa kiểm tra trực quan browser. Không thêm package.
- Điều tra lỗi lưu ghi chú album: IN_PROGRESS. API đang chạy từ bản Release biên dịch 17:11:52 và khởi động 17:13:03, trước khi CustomerAlbumEndpoints.cs được sửa lúc 18:01:19; nhiều khả năng thiếu endpoint caption. Đã sửa chữ lỗi dấu và thông báo phân biệt lỗi endpoint/quyền; ESLint admin PASS. Build API bị từ chối ghi obj trong sandbox; đang xin quyền build. Chưa xác minh request có xác thực hoặc khởi động lại API, chưa ghi database. Bước tiếp theo: build và khởi động lại API phù hợp, rồi kiểm tra lưu thực tế.
- Build API Release vào artifacts/caption-api-build sau cấp quyền: PASS, 0 lỗi/cảnh báo. Chưa thay tiến trình API đang chạy vì chưa xác minh đầy đủ cấu hình khởi động; cần chạy lại API với mã mới và kiểm tra lưu thực tế.
- Mô tả trên giá ở thẻ xe trang chủ: IN_PROGRESS chờ kiểm tra trực quan. Đã hiển thị tối đa hai dòng từ trường Tóm tắt mẫu xe sẵn có; nếu trống không hiển thị. File frontend/src/components/catalog/catalog-card.tsx, không thêm package. ESLint mục tiêu và TypeScript frontend PASS; chưa kiểm tra browser.
- Đổi tiêu đề và phụ đề khung tư vấn theo yêu cầu trong frontend/src/messages/chat.json; kiểm tra JSON và hai giá trị PASS, chưa kiểm tra trực quan. Không thêm package.
- Thu nhỏ tiêu đề khung tư vấn trong frontend/src/components/home/home-chat.tsx, ghi đè cỡ chữ h2 toàn cục; ESLint mục tiêu PASS, chưa kiểm tra trực quan trên browser.
- Điều chỉnh khoảng đệm bên phải phần đầu khung chat để nút đóng gần mép hơn; giữ vùng bấm 44px. Chưa kiểm tra trực quan trên browser.
- Nhích nút đóng khung chat lên 4px để nền hover gần mép bo; chưa kiểm tra trực quan trên browser.
- Ẩn đoạn thông báo Gemini trong khung chat theo yêu cầu; bỏ import icon không còn dùng. Chưa kiểm tra trực quan trên browser.
- Chuyển các nút gợi ý chat xuống ngay trên ô nhập, cố định ngoài vùng cuộn hội thoại và cho phép cuộn ngang; ESLint mục tiêu và TypeScript frontend PASS, chưa kiểm tra trực quan browser.
- Chuyển các nút gợi ý chat thành cột dọc, không cuộn ngang; chưa kiểm tra trực quan trên browser.
- Căn giữa cột nút gợi ý trong khung chat; chưa kiểm tra trực quan trên browser.
- Thu nhỏ tiêu đề các cột chân trang bằng cách ghi đè kiểu h2 toàn cục; ESLint component PASS, chưa kiểm tra trực quan browser.
- Kiểm tra tính giá nhanh trang chủ: IN_PROGRESS chờ kiểm tra thao tác trên browser. Form tự gọi API khi có mẫu và đủ ngày giờ hợp lệ; ảnh báo lỗi chưa chọn các trường này. Đã hiển thị hướng dẫn khi thiếu dữ liệu, lỗi khi trả không sau nhận và phạm vi giá chưa gồm giao nhận; dùng formatter tiền chính xác sẵn có. API localhost thực tế với Vision 110: 1 ngày 110.000đ, 2 ngày 220.000đ; ESLint mục tiêu và TypeScript frontend PASS. Không thêm package hoặc sửa database.
- Bỏ nền vàng và nhãn lặp ở số tiền dự kiến trên trang chủ, giữ số tiền màu cam; chưa kiểm tra trực quan browser.
- Đổi ô ngày nhận/trả của tính giá nhanh sang nhập và hiển thị dd/mm/yyyy, giữ chọn lịch và gửi ngày ISO tới API; ESLint mục tiêu và TypeScript frontend PASS. Chưa kiểm tra thao tác lịch trên các trình duyệt và thiết bị.
- Bố cục liên hệ và tư vấn: IN_PROGRESS chờ kiểm tra trực quan desktop/mobile và gửi form thực tế. Đã ghép thông tin liên hệ bên trái, form bên phải, bản đồ phía dưới; mobile xếp dọc, giữ anchor và trường/gửi tư vấn hiện có. File frontend/src/app/page.tsx, frontend/src/components/catalog/inquiry-form.tsx, frontend/src/components/home/home-contact.tsx; không thêm package. ESLint mục tiêu và TypeScript frontend PASS, không ghi database.
- Phối màu riêng cho icon địa chỉ, điện thoại, email và giờ làm việc; giữ các icon mạng xã hội đồng màu. ESLint component PASS; chưa kiểm tra trực quan browser.
- Bổ sung tên công ty từ cấu hình vào phần thông tin liên hệ; ESLint component PASS, chưa kiểm tra trực quan browser.
- Đổi màu chữ số điện thoại và email ở phần liên hệ sang đỏ; chưa kiểm tra trực quan browser.
- Ẩn hai dòng mô tả theo yêu cầu trong form tư vấn; chưa kiểm tra trực quan browser.
- Bỏ mục Danh mục phương tiện khỏi trang chủ, xóa selector CSS không còn dùng; giữ dữ liệu loại xe phục vụ form tư vấn. ESLint trang chủ PASS; chưa kiểm tra trực quan browser.
- Điều tra truy cập tài khoản localhost:7448: BLOCKED do cổng 7448, 3002 và 7262 hiện không lắng nghe; frontend 3000 chuyển hướng trang tài khoản sang 7448 trong Development. Cấu hình local tại scripts/Caddyfile.customer-local và scripts/run-customer-auth-*.ps1; script API dùng sangtest và tắt outbox email. Chưa khởi động dịch vụ, chưa kiểm tra đăng nhập hoặc gửi email.
- Thêm hiệu ứng hover nhẹ cho card xe: nâng thẻ, tăng bóng và phóng ảnh nhẹ; tôn trọng tùy chọn giảm chuyển động. ESLint component PASS; chưa kiểm tra trực quan browser.
- Làm mượt hover card xe: chuyển tiếp đúng thuộc tính translate/scale của Tailwind, tăng thời gian và dùng ease-out; ESLint PASS, chưa kiểm tra trực quan browser.
- Rút thời gian hiệu ứng hover card xe từ 500ms xuống 300ms theo yêu cầu.
- Nút về đầu trang: đối chiếu CSS Hub88, thêm vòng viền chuyển màu và mũi tên trượt khi hover/focus, hiệu ứng xuất hiện và hỗ trợ giảm chuyển động; giữ Font Awesome và chức năng cuộn hiện có. ESLint mục tiêu và TypeScript frontend PASS; chưa so sánh trực quan hover browser. File floating-contact.tsx, globals.css; không thêm package.
- Tin tức trang chủ: IN_PROGRESS chờ kiểm tra browser với nhiều bài viết. Đã chuyển sang thẻ ngang responsive, tự trượt mỗi 5 giây khi có nội dung tràn và đang nhìn thấy, có nút trước/sau và dừng, hỗ trợ giảm chuyển động; giữ dữ liệu và đường dẫn bài viết thực. File frontend/src/components/home/home-news.tsx, frontend/src/app/page.tsx, frontend/src/messages/articles.json; không thêm package. ESLint mục tiêu và TypeScript frontend PASS, chưa kiểm tra trực quan hoặc tương tác thực tế.
- Tăng phần tóm tắt trên thẻ tin tức từ tối đa hai lên bốn dòng; chưa kiểm tra trực quan browser.
- Tin tức: khắc phục thẻ trống khi trường tóm tắt không có; lấy phần đầu nội dung bài đã công bố để hiển thị tối đa hai dòng, dự phòng tóm tắt nếu không lấy được nội dung. Lấy chi tiết qua API hiện có, không đổi database/package. TypeScript và ESLint mục tiêu PASS; HTTP trang chủ có dữ liệu nội dung xem trước. Chưa xác minh hiển thị sau hydration trên browser.
- Thu gọn khu vực ảnh giới thiệu bài viết: ảnh xem trước nhỏ hơn, nút thay/bỏ cùng hàng; thu gọn trạng thái chưa có ảnh và hỗ trợ nút thay ảnh bằng bàn phím. ESLint mục tiêu và TypeScript admin PASS; chưa kiểm tra trực quan hoặc upload thực tế.
- Tăng độ đậm tiêu đề thẻ tin tức và đổi màu hover thành #0d4fc9; chưa kiểm tra trực quan browser.
- Tăng tiêu đề thẻ tin tức lên text-xl và font-black theo yêu cầu; chưa kiểm tra trực quan browser.
- Đổi đồng bộ icon mạng xã hội ở khu vực liên hệ sang #0d4fc9; ESLint component PASS, chưa kiểm tra trực quan browser.
- Bỏ tác giả khỏi cột danh sách bài viết admin, giữ ngày tạo; chưa kiểm tra trực quan browser.


## Trang 404 toàn màn hình — 27/12/2026

- Trạng thái: IN_PROGRESS, chờ kiểm tra trực quan trên browser.
- Mục tiêu: hiển thị ảnh 404 được cung cấp toàn màn hình và nút trở về trang chủ cho trang không tìm thấy.
- Đã điều chỉnh frontend/src/app/not-found.tsx; ảnh frontend/public/images/not-found.jpg đã có sẵn và trùng ảnh được cung cấp. Không thêm package.
- Kiểm thử: ESLint trang 404 và TypeScript frontend PASS. Chưa kiểm tra trực quan, điều hướng và mã HTTP trên browser.
- Bước tiếp theo: kiểm tra trang không tồn tại và nút trang chủ trên desktop/mobile.

- Điều chỉnh thông tin liên hệ: in đậm số điện thoại và email trong frontend/src/components/home/home-contact.tsx; không thêm package. Chưa kiểm tra trực quan trên browser.

- Trang 404: dựng lại bố cục responsive bằng CSS/SVG theo phong cách ảnh mẫu, thay ảnh nguyên khối; giữ nút về trang chủ. File frontend/src/app/not-found.tsx, frontend/src/app/not-found.css; không thêm package. ESLint mục tiêu và TypeScript PASS; chưa kiểm tra trực quan desktop/mobile. Trạng thái IN_PROGRESS, bước tiếp theo kiểm tra giao diện và điều hướng trên browser.

- Trang 404: thay hình CSS đơn giản bằng minh họa mới dựa trên ảnh mẫu, làm nền toàn trang không viền; tiêu đề và nút là thành phần riêng. File frontend/src/app/not-found.tsx, frontend/src/app/not-found.css, frontend/public/images/not-found-illustration.png; không thêm package. ESLint và TypeScript PASS; chưa kiểm tra trực quan desktop/mobile, trạng thái IN_PROGRESS.

- Truy cập tài khoản localhost: IN_PROGRESS. Đã khởi động API sangtest 7262 (tắt email outbox), frontend 3002 và Caddy HTTPS 7448; GET /tai-khoan qua HTTPS trả 200 khi bỏ kiểm tra chứng chỉ local. Chưa xác minh chứng chỉ tin cậy trên browser hoặc đăng nhập. Không ghi dữ liệu thử nghiệm. Bước tiếp theo: mở trang trên browser và kiểm tra xác thực khi có môi trường phù hợp.

- Logo biểu mẫu tài khoản: IN_PROGRESS chờ kiểm tra browser. Thêm logo website và tên SangRental ở đầu khung đăng nhập/đăng ký; dùng logo cấu hình, có dự phòng khi thiếu ảnh. File frontend/src/app/tai-khoan/page.tsx, frontend/src/components/customer/customer-auth-form.tsx; không thêm package. ESLint mục tiêu và TypeScript PASS; chưa kiểm tra trực quan.

- Điều chỉnh khung tài khoản: chuyển nút đăng nhập/đăng ký lên đầu, xếp logo và tên SangRental lần lượt bên dưới. File frontend/src/components/customer/customer-auth-form.tsx; không thêm package. Chưa kiểm tra trực quan trên browser.

- Ẩn tiêu đề đăng nhập/đăng ký trong khung tài khoản theo yêu cầu, giữ tiêu đề cho trình đọc màn hình; không thêm package. Chưa kiểm tra trực quan browser.

- Bỏ dòng giới thiệu lịch sử đơn và nhận xe nhanh trong biểu mẫu đăng nhập; giữ nội dung đăng ký. Không thêm package; chưa kiểm tra trực quan browser.

- Bỏ chữ SangRental trong khung đăng nhập/đăng ký, giữ logo và liên kết về trang chủ. Không thêm package; chưa kiểm tra trực quan browser.

- Bỏ mô tả tạo tài khoản và tăng logo trong biểu mẫu tài khoản lên 96px; không thêm package, chưa kiểm tra trực quan browser.

- Hiệu ứng input tài khoản: IN_PROGRESS chờ kiểm tra browser. Đối chiếu Hub88/demo/login.html và signup.html, áp dụng nhãn nổi khi focus/có giá trị, viền/quầng xanh, icon bên phải và chuyển tiếp 150ms cho tên đăng nhập, email, mật khẩu; giữ validation và hiện mật khẩu. File frontend/src/components/customer/customer-auth-form.tsx, frontend/src/components/customer/customer-auth-fields.css; không thêm package. ESLint mục tiêu và TypeScript PASS; chưa xác minh trực quan, autofill và thao tác bàn phím trên browser.

- Căn giữa tiêu đề cột thao tác trong danh sách bài viết admin, đồng bộ với các nút đã căn giữa; không thêm package. Chưa kiểm tra trực quan browser.

- Mẫu xe nổi bật trang chủ: IN_PROGRESS chờ kiểm thử browser. Hiển thị ban đầu tối đa ba hàng theo kích thước màn hình, nút xem thêm hiển thị khi còn xe và tải trang dữ liệu tiếp theo khi cần; chọn bộ lọc tải các trang còn lại để lọc đầy đủ. File frontend/src/app/page.tsx, frontend/src/app/api/home-featured/route.ts, frontend/src/components/home/home-fleet.tsx, frontend/src/messages/home-hero.json; không thêm package. ESLint mục tiêu, TypeScript PASS; HTTP local trang chủ 200, trang dữ liệu 2 trả 200, tham số sai 400. Chưa kiểm tra tương tác/viewport và dữ liệu nhiều trang trên browser.

- Thẻ tin tức trang chủ: IN_PROGRESS chờ kiểm tra browser. Hiển thị tối đa hai dòng từ Giới thiệu ngắn gọn, không lấy phần đầu nội dung; bài viết chưa có giới thiệu sẽ không hiện mô tả. Bỏ request chi tiết không còn cần thiết. File frontend/src/app/page.tsx và frontend/src/components/home/home-news.tsx; không thêm package. ESLint và TypeScript PASS; chưa kiểm tra dữ liệu thực tế trên browser.

- Giao diện tin tức và ngày công bố: IN_PROGRESS. Căn trái tiêu đề mục, thêm màu theo chuyên mục và ngày công bố dd/mm/yyyy múi giờ Việt Nam từ audit Published gần nhất; không hiển thị ngày nếu thiếu audit. API hiện hành cần chạy lại với mã mới để trả ngày. File backend/SangRental.Api/ArticleEndpoints.cs, frontend/src/lib/catalog/api.ts, frontend/src/components/home/home-news.tsx; không thêm package/migration. ESLint, TypeScript và build API --no-restore PASS; chưa kiểm tra truy vấn SQL, API mới hoặc giao diện browser. Bước tiếp: chạy API bản mới trong môi trường được phép và kiểm tra ngày thực tế, bao gồm bài viết thiếu audit.

- Điều chỉnh chữ card xe theo checkpoint gần nhất: giá về 18px, đồng nhất cỡ tên xe 18px; giữ font đang cấu hình. Không thêm package. Đã đối chiếu CSS, chưa kiểm tra trực quan browser; cần người dùng xác nhận các font khác nếu vẫn chưa đúng mong muốn.

- Kiểm tra font trang khách: IN_PROGRESS chờ xác minh font thực tế trên browser. Nguyên nhân: CSS cổng 3002 trước sửa chỉ chứa font fallback Arial, thiếu @font-face Onest và Space Grotesk; cổng 3000 có font. Đã dùng font WOFF2 nội bộ sẵn có kèm giấy phép OFL, khai báo Latin/Latin mở rộng/tiếng Việt và giữ phân vai Onest nội dung, Space Grotesk tiêu đề. File frontend/src/app/layout.tsx, globals.css, frontend/src/app/fonts/*; không thêm package. ESLint, TypeScript và production build PASS; HTTP cổng 3000/3002 trả đủ sáu font 200. Chưa kiểm tra computed font và hiển thị thực tế browser. Build tạm thay đường dẫn sinh tự động trong next-env.d.ts, đã đưa về .next/types; đã loại include build tạm khỏi tsconfig.

- Tăng cỡ số tiền trong các vị trí dùng kiểu type-price thêm 2px, gồm thẻ xe và giá tính nhanh; giữ đơn vị riêng. File frontend/src/app/globals.css, không thêm package. Đã đối chiếu CSS; chưa kiểm tra trực quan browser.

- Danh sách xe nổi bật mobile: IN_PROGRESS chờ kiểm tra browser. Đổi lưới thành 2 thẻ mỗi hàng dưới 768px, đồng bộ giới hạn 3 hàng và xem thêm; xếp nút dọc dưới 400px để tránh tràn. File frontend/src/components/home/home-fleet.tsx, frontend/src/components/catalog/catalog-card.tsx; không thêm package. ESLint và TypeScript PASS, chưa kiểm tra trực quan.

- Gỡ giao diện danh mục /xe: IN_PROGRESS chờ kiểm tra browser. /xe chuyển hướng vĩnh viễn 308 về /#doi-xe; liên kết điều hướng, ưu đãi, báo giá và booking chuyển về mục xe trang chủ; bỏ liên kết xem tất cả trong chính mục xe. Các liên kết loại xe hiện đưa về danh sách chung và không tự chọn bộ lọc. Giữ route /xe/[code] và catalog-list chưa sử dụng. File frontend/src/app/xe/page.tsx, frontend/src/app/bao-gia/[code]/page.tsx, frontend/src/components/catalog/booking-form.tsx, home-header.tsx, home-fleet.tsx, home-hero.tsx, home-offers.tsx, site-header.tsx, site-footer.tsx, site-chrome.tsx; không thêm package. ESLint và TypeScript PASS; HTTP /xe và /xe?family=Car trả 308 về /#doi-xe, trang chủ 200. Chưa kiểm tra browser hoặc luồng booking.

- Đổi icon nút xem thêm ảnh album sang emoji 📷 theo yêu cầu trên mobile và desktop. File frontend/src/components/home/customer-album.tsx; không thêm package, chưa kiểm tra trực quan browser.

- Sửa icon xem thêm ảnh bị chuyển thành ?? do lỗi mã hóa khi ghi file; dùng escape Unicode U+1F4F7 cho cả hai nút. Chưa kiểm tra trực quan browser.

- Căn giữa theo chiều dọc icon, chữ và mũi tên trong nút xem thêm ảnh trên mobile/desktop; chưa kiểm tra trực quan browser.

- Đổi icon nút xem thêm ảnh sang Font Awesome faCameraRetro trên mobile và desktop; giữ căn giữa. Không thêm package; chưa kiểm tra trực quan browser.

- Căn giữa hàng thẻ xe nổi bật chưa đủ cột, giữ độ rộng và số cột responsive, phân trang xem thêm không đổi. File frontend/src/components/home/home-fleet.tsx; ESLint và TypeScript PASS; chưa kiểm tra trực quan browser. Không thêm package.


## Qu?n m?t kh?u t?i kho?n kh?ch h?ng ? 27/12/2026

- Tr?ng th?i: IN_PROGRESS. M?c ti?u: y?u c?u b?ng username/email, g?i link qua Brevo outbox, ??t m?t kh?u m?i. Kh?ng tri?n khai ghi nh? ??ng nh?p trong nhi?m v? n?y.
- ?? tri?n khai: API qua HTTPS/CSRF/rate limit, ph?n h?i chung, token Identity 30 ph?t d?ng m?t l?n, ??i security stamp v? ch?ng c?p nh?t ??ng th?i; link HTTPS v?i token trong fragment; n?i dung outbox m? h?a; UI y?u c?u v? trang m?t kh?u m?i. T?i kho?n ch? Google ti?p t?c ??ng nh?p b?ng Google.
- File: backend/SangRental.Infrastructure/Security/CustomerPasswordResetService.cs, CustomerIdentityServices.cs; backend/SangRental.Api/CustomerAuthEndpoints.cs; frontend/src/app/api/customer/[...path]/route.ts, frontend/src/app/tai-khoan/dat-lai-mat-khau/page.tsx, frontend/src/components/customer/customer-auth-form.tsx, reset-password-form.tsx, frontend/src/messages/customer-auth.json; tests/SangRental.Identity.Integration/CustomerPasswordResetTests.cs, Program.cs. Kh?ng th?m package ho?c migration.
- Ki?m th?: build API, ESLint v? TypeScript PASS; test in-memory/TestServer PASS cho token h?t h?n, gi? m?o, d?ng l?i, ch?nh s?ch m?t kh?u, thu h?i phi?n, ??ng th?i, CSRF, rate limit v? th?ng b?o chung; TestServer kh?ng h? tr? ki?m tra gi?i h?n k?ch th??c body. GET trang ??t l?i tr?n localhost:3002 tr? 200, noindex/no-referrer. Ch?a ki?m th? browser, SQL outbox, g?i/nh?n Brevo ho?c to?n b? lu?ng th?t.
- Blocker: API local ?ang ch?y b?n c?, Notifications:OutboxEnabled=false, ch?a c?u h?nh CustomerIdentity:PasswordResetPage. ??c s? l??ng outbox sangtest: Accepted 2, Rejected 1, kh?ng c? Pending/Sending. Kh?ng b?t worker hay ghi database t? ??ng. C?n c?u h?nh HTTPS reset page (local https://localhost:7448/tai-khoan/dat-lai-mat-khau), b?o ??m Brevo/Data Protection v? ph?m vi d? li?u test ???c ph? duy?t; sau ?? kh?i ??ng API m?i v? ki?m tra v?i t?i kho?n synthetic, kh?ng g?i d? li?u kh?ch th?t.

- B? sung audit PasswordReset trong c?ng transaction v?i c?p nh?t m?t kh?u; test in-memory sau thay ??i PASS (kh?ng x?c minh SQL audit). TestServer ki?m tra CSRF, rate limit v? ph?n h?i chung PASS, nh?ng kh?ng th?c thi ???c gi?i h?n body c?a Kestrel. ?ang ch? ph? duy?t ghi d? li?u synthetic tr?n sangtest v? b?t worker email; l?n ki?m tra ch? ??c kh?ng c? Pending/Sending.

- Quên mật khẩu: IN_PROGRESS. Kiểm thử SQL sangtest PASS: yêu cầu bằng username/email, outbox mã hóa, gửi Brevo mô phỏng, đặt lại, chống dùng lại, thu hồi phiên, đăng nhập và audit. Kiểm thử xác nhận đã xóa tài khoản, outbox và audit tổng hợp. Build bộ kiểm thử riêng PASS. Worker chạy nền và gửi/nhận Brevo thật chưa xác minh; cần địa chỉ email thử do người dùng kiểm soát. TestServer không kiểm tra được giới hạn body Kestrel. Không thêm package hay migration.

- Mục lục bài viết: IN_PROGRESS chờ kiểm tra browser và API/SQL thực tế. Đã thêm mục lục H2-H4 tự động, liên kết cuộn đến đề mục, hỗ trợ giảm chuyển động qua CSS hiện có; hiển thị ngày công bố theo giờ Việt Nam từ audit Published mới nhất nếu có. File: backend/SangRental.Api/ArticleEndpoints.cs, frontend/src/app/bai-viet/[slug]/page.tsx, frontend/src/components/articles/article-content.tsx, frontend/src/messages/articles.json. Không thêm package. ESLint mục tiêu, TypeScript và build API PASS. Chưa kiểm tra tương tác browser hoặc truy vấn API bản mới với dữ liệu thực; API local cần chạy lại bản mới.

- Khối 4 ưu đặc quyền: IN_PROGRESS chờ xác minh trực quan. Đã chuyển khối lên ngay dưới banner ưu đãi, chồng nhẹ mép dưới, thiết kế lại nhãn, tiêu đề, huy hiệu quà và bốn đặc quyền theo ảnh mẫu; responsive 1/2/4 cột. File frontend/src/components/home/home-offers.tsx, frontend/src/messages/home-offers.json; không thêm package. ESLint mục tiêu và TypeScript PASS. Chưa kiểm tra browser do browser access host không khả dụng.
`n- Benefits text encoding: corrected corrupted Vietnamese strings and separator. Targeted ESLint and UTF-8 checks PASS; browser display not verified.
`n- Home benefits placement: IN_PROGRESS pending visual browser check. Moved benefits directly after the first hero and before featured vehicles, overlapping hero by 16-20px; reduced padding and vertical gaps. Restored spacing after the separate offers banner. Targeted ESLint and TypeScript PASS; no packages added.

- Khối ưu đặc quyền: IN_PROGRESS chờ kiểm tra trực quan. Thu nhỏ biểu tượng, chữ và khoảng cách để tiêu đề và nhãn cùng hàng khi đủ rộng; chuyển sang hai cột trên màn hình trung bình. ESLint mục tiêu và TypeScript PASS; không thêm package.

- Mã số thuế cài đặt hệ thống: IN_PROGRESS. Đã thêm trường quản trị, API, cột EF và migration không phá hủy; hiển thị ở thông tin liên hệ khi có giá trị, giữ nguyên giá trị khi request cũ không gửi trường. ESLint và TypeScript frontend/admin PASS, build API PASS. Chưa áp dụng migration, chưa kiểm thử SQL/API/browser; cần cho phép cập nhật schema sangtest trước khi xác minh luồng lưu và hiển thị. Không thêm package.

- Bản đồ trang chủ: IN_PROGRESS chờ kiểm tra trực quan. Khi liên kết Google Maps không phân giải được tọa độ hoặc địa điểm, dùng địa chỉ hiển thị đã cấu hình để tạo bản đồ và giữ liên kết gốc. Test Google Maps, ESLint và TypeScript PASS; HTML local cổng 3000 và 3002 đều có iframe bản đồ. Chưa xác minh nội dung iframe trên browser.

- Mã số thuế: IN_PROGRESS. API local 7261 và 7262 trả site-settings không có taxCode, cho thấy đang chạy bản cũ; có thể bỏ qua trường và vẫn trả thành công. Admin giờ đối chiếu giá trị đọc lại và báo lỗi thay vì báo thành công nếu mã không được lưu, giữ giá trị đã nhập. ESLint và TypeScript admin PASS. Chưa áp dụng migration hoặc khởi động lại API; cần phép cập nhật schema sangtest và kiểm thử lưu thực tế.

- Mã số thuế: IN_PROGRESS chờ kiểm thử lưu qua giao diện. Người dùng đã cho phép cập nhật sangtest và chạy lại API. Xác nhận migration duy nhất đang chờ là 20261227040000_SystemSettingsTaxCode; áp dụng thành công, sau đó không còn migration chờ. Build API PASS; đã chạy lại API 7261 và 7262 theo cấu hình local, cả hai trả trường taxCode hiện rỗng. Trang chủ 3000/3002 HTTP 200 và có iframe bản đồ. Chưa nhập mã số thuế thực tế, chưa kiểm thử lưu admin/browser; người dùng cần nhập lại giá trị từng bị API cũ bỏ qua. Thêm lệnh kiểm tra migration có giới hạn sangtest trong tests/SangRental.Identity.Integration/Program.cs.

- Thống nhất frontend local: IN_PROGRESS chờ kiểm tra đăng nhập/browser. Chỉ còn một tiến trình Next tại cổng 3000; proxy HTTPS 7448 cho tài khoản chuyển tiếp tới cổng này, cổng 3002 đã đóng. File scripts/run-customer-auth-frontend.ps1 và scripts/Caddyfile.customer-local. HTTP trang chủ 3000 và HTTPS 7448 trả 200; trang tài khoản 3000 chuyển hướng 307 sang HTTPS, tài khoản và CSRF 7448 trả 200. Chưa kiểm thử đăng nhập thực hoặc chứng chỉ trên browser.

- Thống nhất API local: IN_PROGRESS chờ kiểm thử đăng nhập và gửi email thật trên browser. Đã gộp cấu hình API quản trị/booking/worker và xác thực khách vào scripts/run-api-sangtest.ps1, frontend trỏ HTTPS 7261, các script khách gọi script chung; dừng API 7262. Kiểm thử cô lập xác thực khách, reset, quyền, bảo mật booking, thông báo booking và Brevo mock PASS. Kiểm thử SQL sangtest reset khách, quyền/CSRF/concurrency admin, booking/concurrency/idempotency và outbox PASS; các bộ xác minh dọn dữ liệu tổng hợp. Worker thật tạm dừng trong lúc kiểm thử email mô phỏng, sau đó bật lại; log xác nhận thăm dò outbox. HTTP API 7261 facets 200, admin ẩn danh 401, frontend 3000 và tài khoản/CSRF HTTPS 7448 200; 7262 không lắng nghe. Chưa gửi/nhận email thật hoặc kiểm thử browser, đăng nhập thực qua proxy.

- Cổng local cũ: COMPLETED. Ghi cổng chuẩn và quy tắc không dùng lại frontend 3002/API 7262 trong AGENTS.md; frontend/.env.example trỏ API HTTPS 7261. Đã rà soát cấu hình và script đang dùng: không còn địa chỉ khởi chạy 3002/7262. Kiểm tra local chỉ thấy 3000, 7261, 7448 trong nhóm cổng tương ứng; trang chủ, API health và CSRF trả 200. Không thay cấu hình hệ điều hành để chặn cổng.

- Nút về đầu trang bài viết: IN_PROGRESS chờ kiểm tra browser. Tách nút và hành vi hiện có để dùng chung cho trang chủ và chi tiết bài viết, giữ ẩn nút khi chat trang chủ mở. ESLint mục tiêu và TypeScript PASS; chưa xác minh thao tác cuộn thực tế.

- Header trang khách: IN_PROGRESS chờ kiểm tra trực quan desktop/mobile và luồng đặt xe. Thống nhất trang chủ, tài khoản, bài viết và đặt xe sử dụng HomeHeader; giữ footer đặt xe, menu và liên kết hiện có của header trang chủ. Cụm thương hiệu dùng logo cấu hình, chữ Sang màu tối/Rental xanh và tagline chữ hoa theo mẫu. File frontend/src/app/layout.tsx, frontend/src/components/layout/site-chrome.tsx, frontend/src/components/home/home-header.tsx; không thêm package. ESLint, TypeScript PASS; HTTP HTTPS trang chủ, tài khoản và một bài viết trả 200, đường dẫn đặt xe giả trả 404. Chưa kiểm tra trực quan hay trang đặt xe hợp lệ.

- Menu header khách: IN_PROGRESS chờ kiểm tra browser. Thay Xe máy và Ô tô bằng Tin tức (mục tin tức trang chủ) và Đặt xe (danh sách mẫu xe). ESLint mục tiêu, TypeScript PASS; chưa kiểm tra điều hướng desktop/mobile thực tế. Không thêm package.

- Điều hướng Đặt xe trên header: IN_PROGRESS chờ kiểm thử browser. Khi đang ở trang chủ, bấm Đặt xe hoặc nút xem xe sẽ cuộn trực tiếp tới đội xe, kể cả khi URL đã có #doi-xe; giữ điều hướng thông thường khi ở trang khác và tôn trọng giảm chuyển động. ESLint và TypeScript PASS; chưa kiểm tra cuộn thực tế trên browser.

- Nút thẻ xe mobile: IN_PROGRESS chờ kiểm tra trực quan. Dưới 768px, nút liên hệ và đặt ngay xếp dọc, chiếm chiều rộng vùng nội dung thẻ; từ 768px trở lên giữ bố cục ngang. ESLint mục tiêu và TypeScript PASS; không thêm package.

- Xóa tài khoản khách hàng/nhân viên: BLOCKED chờ quyết định cách xử lý khách đã có lịch sử đặt xe. Nhân viên đã có nút Xóa và API DELETE với kiểm tra quyền, CSRF, phiên bản và audit; chưa xác minh phiên bản runtime/browser. Khách đã có bật/tắt tài khoản, chưa có chức năng xóa; Booking.CustomerId có khóa ngoại tới tài khoản. Chưa sửa code, chưa chạy test hoặc thay đổi database. Tiếp theo: triển khai và kiểm thử sau khi thống nhất chính sách cho tài khoản có lịch sử.

- Xóa tài khoản khách hàng/nhân viên: IN_PROGRESS chờ chạy lại API và kiểm thử browser. Theo quyết định người dùng, DELETE khách trong transaction serializable chuyển CustomerId các booking về NULL, giữ snapshot và giao dịch, xóa Identity và ghi audit; xác thực Admin, CSRF, phiên bản. Admin thêm nút xác nhận xóa. Nhân viên đã có nút và API DELETE. Build API và bộ kiểm thử PASS; ESLint mục tiêu và TypeScript admin PASS; SQL sangtest booking-creation PASS gồm xóa đồng thời, CSRF, ẩn danh, stale, audit và giữ dữ liệu đơn; dữ liệu giả dọn sạch. SQL nhân viên PASS và dọn sạch. Chưa kiểm tra browser; API local đang chạy bản cũ cần khởi động lại để nhận endpoint. TestServer không xác minh giới hạn body Kestrel. File: AdminCustomerEndpoints.cs, customer-accounts.tsx, BookingCreationTests.cs, checkpoint; không thêm package hay migration.

- Lỗi chat AI: IN_PROGRESS chờ kiểm tra trên trình duyệt. Đã tái hiện POST qua HTTPS 7448 trả 403 do kiểm tra origin so sánh với HTTP nội bộ; sửa xác định origin theo host và giao thức proxy, kiểm tra nguồn lạ vẫn 403. Gemini cũng trả 503 ngẫu nhiên; bổ sung thử lại tối đa một lần cho lỗi mạng/502/503/504, không thử lại 429. Kiểm tra thực tế HTTPS với câu hỏi trong ảnh trả 200; 4 test origin/retry, ESLint và TypeScript PASS. Chưa kiểm tra browser; câu trả lời về đăng ký hiện chưa có dữ liệu hướng dẫn trong ngữ cảnh AI. File frontend/src/app/api/chat/route.ts, frontend/src/lib/chat/request-origin.ts, fetch-gemini.ts, frontend/tests/chat-origin.test.mjs, chat-retry.test.mjs; không thêm package.

- Nút tạm dừng tin tức trang chủ: COMPLETED. Đã bỏ nút tạm dừng/tiếp tục và trạng thái liên quan; giữ chuyển bài tự động, nút trước/sau, dừng khi người dùng tương tác và chế độ giảm chuyển động. ESLint mục tiêu PASS; chưa kiểm tra trực quan trên browser. File frontend/src/components/home/home-news.tsx và checkpoint; không thêm package.

- Gợi ý nội dung tiếp theo ở đánh giá và tin tức: IN_PROGRESS chờ kiểm tra trực quan mobile/tablet. Khi có nhiều thẻ, mobile hiển thị thẻ rộng 84% và tablet 56% để lộ thẻ tiếp theo; tablet cảm ứng 1024–1279px cũng áp dụng. Một thẻ giữ bố cục cũ; desktop giữ lưới cũ, vuốt và điều hướng không đổi. ESLint mục tiêu và TypeScript PASS; chưa xác minh browser hoặc thiết bị thật. File frontend/src/components/home/customer-reviews.tsx, home-news.tsx và checkpoint; không thêm package.

- Ẩn nút chuyển tin tức trên mobile: COMPLETED. Hai nút mũi tên ẩn dưới 640px, giữ ở tablet/desktop và giữ vuốt ngang. ESLint mục tiêu PASS; chưa kiểm tra browser. File frontend/src/components/home/home-news.tsx và checkpoint; không thêm package.

- Hai thẻ và phần thẻ tiếp theo trên tablet: IN_PROGRESS chờ kiểm tra browser. Đã chỉnh đánh giá và tin tức: khi có ít nhất 3 thẻ, tablet dùng chiều rộng 44% để lộ một phần thẻ thứ ba; mobile giữ 84%, desktop giữ lưới cũ; tablet cảm ứng 1024–1279px cũng áp dụng. Nếu có 2 thẻ, tablet hiển thị đủ cả hai. ESLint mục tiêu và TypeScript PASS; chưa kiểm tra trực quan/thiết bị thật. File frontend/src/components/home/home-news.tsx, customer-reviews.tsx và checkpoint; không thêm package.

- Thu gọn mục lục bài viết: IN_PROGRESS chờ kiểm tra trực quan. Khung co theo nội dung, giới hạn chiều rộng và không tràn màn hình; giảm padding, khoảng cách và cỡ chữ liên kết, giữ điều hướng tới tiêu đề. ESLint mục tiêu PASS; chưa kiểm tra browser. File frontend/src/components/articles/article-content.tsx và checkpoint; không thêm package.

- Thu nhỏ thêm mục lục bài viết: IN_PROGRESS chờ kiểm tra trực quan. Giới hạn khung tối đa 18rem, giảm padding và khoảng cách dòng, giữ liên kết mục lục và không vượt chiều rộng màn hình. ESLint mục tiêu PASS; chưa kiểm tra browser. File frontend/src/components/articles/article-content.tsx và checkpoint; không thêm package.

- Mở/đóng mục lục bài viết: IN_PROGRESS chờ kiểm tra trình duyệt. Mặc định đóng, nút Mục lục có mũi tên xoay và aria-expanded; nội dung trượt mở/đóng, hỗ trợ giảm chuyển động và không nhận focus khi đóng. Giữ liên kết tới tiêu đề. ESLint mục tiêu và TypeScript PASS; chưa kiểm tra trực quan/bàn phím thực tế. File frontend/src/components/articles/article-content.tsx và checkpoint; không thêm package.

- Mở rộng khung mục lục bài viết: IN_PROGRESS chờ kiểm tra trực quan. Tăng chiều ngang khung tối đa lên 28rem và tự co theo màn hình; giữ nút đóng/mở và hiệu ứng hiện có. ESLint mục tiêu PASS; chưa kiểm tra browser. File frontend/src/components/articles/article-content.tsx và checkpoint; không thêm package.

- Đóng ảnh album khi bấm bên ngoài: IN_PROGRESS chờ kiểm tra thực tế browser/cảm ứng. Cho phép bấm vùng nền tối hoặc khoảng trống quanh ảnh để đóng; bấm trên ảnh và các nút chuyển ảnh không đóng. ESLint mục tiêu và TypeScript PASS; chưa kiểm tra trực quan hoặc cảm ứng. File frontend/src/components/home/customer-album.tsx và checkpoint; không thêm package.

- Dấu phân cách chú thích ảnh album: COMPLETED. Đổi dấu ? thành dấu - giữa chú thích và số thứ tự ảnh. ESLint mục tiêu PASS; chưa kiểm tra trực quan browser. File frontend/src/components/home/customer-album.tsx và checkpoint; không thêm package.

- Sửa nội dung đánh giá khách hàng: IN_PROGRESS chờ khởi động lại API local và kiểm thử browser. Thêm nút/form sửa nội dung, giữ tên, điểm, ảnh và trạng thái; API kiểm tra quyền quản lý đánh giá hiện có, CSRF, validation, rowversion và audit ContentUpdated. Build API/integration PASS; ESLint và TypeScript admin PASS; SQL sangtest PASS gồm quyền, CSRF, nội dung rỗng/quá dài, hai lượt sửa đồng thời, nội dung công khai và audit; test dọn fixture. API 7261 đang chạy bản cũ, chưa kiểm tra browser. File admin/sangrental-admin/components/customer-reviews.tsx, backend/SangRental.Api/CustomerReviewEndpoints.cs, tests/SangRental.Identity.Integration/CustomerReviewTests.cs và checkpoint; không thêm package/migration.

- Xóa đánh giá khách hàng: IN_PROGRESS chờ khởi động lại API local và kiểm tra browser. Thay nút ẩn bằng nút xóa có xác nhận, giữ nút công bố cho đánh giá đã ẩn; API DELETE xóa bản ghi, kiểm tra quyền/CSRF/rowversion và ghi audit trong cùng lần lưu. Avatar không còn truy cập qua API sau khi xóa nhưng file media vật lý chưa được dọn vì storage hiện chỉ hỗ trợ xóa media chưa commit. Build integration/API, ESLint và TypeScript admin PASS; SQL sangtest PASS kiểm tra quyền, CSRF, version cũ, xóa đồng thời, công khai, avatar và audit, fixture đã dọn. API local đang chạy bản cũ; chưa kiểm tra browser. File CustomerReviewEndpoints.cs, customer-reviews.tsx, CustomerReviewTests.cs và checkpoint; không thêm package/migration.

- Icon thao tác đánh giá admin: IN_PROGRESS chờ kiểm tra trực quan. Thay nút chữ Sửa nội dung và Xóa bằng icon sửa hiện có và Font Awesome thùng rác đỏ, theo kiểu thao tác admin; giữ nhãn trợ năng, title và hành vi cũ. ESLint mục tiêu và TypeScript admin PASS; chưa kiểm tra browser. File admin/sangrental-admin/components/customer-reviews.tsx và checkpoint; không thêm package.

- Danh sách đánh giá dạng bảng admin: IN_PROGRESS chờ kiểm tra browser. Chuyển thẻ đánh giá sang bảng theo kiểu mẫu xe, gồm ảnh/đổi ảnh, khách hàng, điểm, nội dung, trạng thái và thao tác; nội dung dài cuộn trong ô, sửa nội dung trực tiếp, giữ công bố đánh giá ẩn và xóa. Bảng cuộn ngang trên màn hình hẹp. ESLint mục tiêu và TypeScript admin PASS; chưa kiểm tra trực quan/tương tác browser. File admin/sangrental-admin/components/customer-reviews.tsx và checkpoint; không thêm package.

- Lỗi xóa đánh giá: IN_PROGRESS chờ kiểm tra thao tác admin thực tế. Trước sửa API 7261 trả DELETE customer-reviews/id 404 do tiến trình API cũ; đã khởi động lại API bằng scripts/run-api-sangtest.ps1. Kiểm tra endpoint DELETE và PUT content ẩn danh sau khởi động trả 401 (đã đăng ký và yêu cầu đăng nhập), trước đó DELETE 404. Kiểm thử SQL dữ liệu giả customer-review-sangtest PASS; ESLint admin PASS. Giao diện phân biệt lỗi 404, quyền/phiên, xung đột. Không xóa đánh giá thật; chưa kiểm tra xóa qua browser đăng nhập. File admin/sangrental-admin/components/customer-reviews.tsx và checkpoint; không thêm package.

- Điều tra lỗi tạo đánh giá: IN_PROGRESS chờ mã lỗi thực tế từ phiên admin. SQL sangtest với đánh giá giả qua TestServer PASS, bao gồm tạo và xác thực/CSRF; không chứng minh request browser thật. Thông báo cũ gom mọi lỗi nên chưa xác định nguyên nhân; đã phân biệt HTTP 400, 401/403, 404 và hiển thị mã HTTP khác, giữ cảnh báo tránh tạo trùng khi không chắc kết quả. ESLint mục tiêu PASS. Browser access host không khả dụng, chưa tái hiện hoặc xác minh nguyên nhân thật; cần người dùng tải lại danh sách, kiểm tra bản ghi rồi thử và cung cấp thông báo mới. File admin/sangrental-admin/components/customer-reviews.tsx và checkpoint; không thêm package.

- Bổ sung phân quyền trang admin: BLOCKED chờ quyết định phạm vi quyền xem/thao tác và ai được quản lý nhân viên/phân quyền. Đã đối chiếu menu, chỉ có 4 page permissions; nhiều API trang còn lại yêu cầu AdminAccess và một số thao tác nhạy cảm có quy tắc riêng. Phát hiện page.employees hiện cho Staff/Manager được cấp quyền tạo/sửa tài khoản và cấp quyền cho người khác; cần quyết định để tránh mở rộng quyền ngoài ý muốn. Chưa sửa code, chưa chạy test hoặc thay đổi quyền/database. Tiếp theo: sau khi chốt, lập mapping trang/API/quyền thao tác, triển khai và kiểm thử authorization/CSRF/concurrency theo phạm vi.


- Ph?n quy?n nh?n vi?n v? qu?n l?: IN_PROGRESS. Ng??i d?ng x?c nh?n quy?n trang bao g?m thao t?c; ri?ng t?o t?i kho?n v? c?p quy?n ch? Admin. ?? x?c nh?n POST/PUT nh?n vi?n y?u c?u AdminAccess v? giao di?n ch? hi?n bi?u m?u cho Admin; DELETE v?n theo quy?n trang. ?? b? sung ki?m th? policy v? ki?m th? API cho Manager c? quy?n trang nh?ng kh?ng ???c t?o/c?p quy?n, c?ng ki?m th? policy Staff. Ch?a ho?n thi?n mapping c?c trang c?n thi?u v? quy?n service/API; ch?a x?c minh ??y ?? thao t?c, CSRF, concurrency, idempotency ho?c browser. C?c ki?m th? SQL c? ghi d? li?u ch?a ch?y. Build integration v?i OutDir ri?ng PASS, 0 l?i/c?nh b?o; ki?m th? --page-permission-only PASS. Build m?c ??nh b? kh?a b?i API local ?ang ch?y; kh?ng d?ng API. C?c ki?m th? API SQL m?i ch?a ch?y. File tests/SangRental.Identity.Integration/PagePermissionTests.cs, AdminEmployeeTests.cs. Ti?p theo: ho?n thi?n mapping theo trang v? ?i?u ch?nh ki?m tra service, b?o to?n quy t?c nh?y c?m theo ??c t?; ch?y ki?m th? ph? h?p tr??c khi ??nh d?u ho?n th?nh.
- Phân quyền trang quản trị — IN_PROGRESS, 28/12/2026. Đã nối quyền trang loại xe, hãng xe, mẫu xe, kho xe, đơn đặt, voucher, đối soát, cài đặt hệ thống và phí giao tại trang nơi nhận/trả; quyền trang nhân viên chỉ Admin được tạo tài khoản hoặc sửa/cấp quyền. API và service kiểm tra quyền riêng; xác nhận thanh toán thủ công và giấy tờ đơn vẫn chỉ Admin. Quyền cài đặt hệ thống bao gồm cấu hình Brevo. Đã giữ CSRF, kiểm tra phiên bản và audit hiện có; không đổi schema hoặc dữ liệu.
- Kiểm thử: build integration và Next admin PASS; ESLint mục tiêu, TypeScript PASS; kiểm thử policy và API authorization/CSRF không kết nối database PASS cho Staff và Manager. Chưa kiểm thử ghi SQL, concurrency, idempotency và browser cho các quyền mới; không đánh dấu COMPLETED. API local cần chạy bản mới để áp dụng. Tiếp theo: được phép sử dụng database test thì chạy và bổ sung kiểm thử thao tác có dữ liệu tổng hợp, gồm thu hồi xe, đối soát, phân quyền, cạnh tranh và xử lý lặp; xác minh browser với từng vai trò.
- Kiểm thử phân quyền SQL — IN_PROGRESS, 28/12/2026. Người dùng cho phép tạo và dọn dữ liệu tổng hợp tại localhost:1436/sangtest; xác minh đúng database và không có migration chờ. Build integration PASS; các bộ --page-permission-sangtest, --payment-reconciliation-sangtest, --booking-return-sangtest và --admin-employees-sangtest PASS. Đã kiểm tra Staff/Manager thao tác danh mục, giá mẫu, hồ sơ kho, voucher, đơn trả xe và đối soát; kiểm tra truy cập chéo, CSRF, cạnh tranh, phiên bản cũ, gửi lặp cùng actor/khác actor, audit, cấp/thu hồi quyền và dọn fixture. Lần đầu test voucher lỗi do hai request thử nghiệm dùng chung cookie CSRF; sửa test dùng hai client độc lập và chạy lại PASS. Không sửa dữ liệu cấu hình hệ thống hiện có; thao tác ghi cài đặt/Brevo và browser chưa xác minh. API local 7261 đang chạy bản cũ, chưa khởi động lại. File test mới PagePermissionSqlTests.cs; cập nhật AdminEmployeeTests.cs, BookingReturnTests.cs, PaymentReconciliationTests.cs, PagePermissionTests.cs, Program.cs. Không thêm package hoặc migration. Tiếp theo: kiểm tra browser và các thao tác chưa được test trên fixture an toàn, rồi cập nhật API local khi thích hợp.
- Biểu tượng tải lại — COMPLETED, 28/12/2026. Thay các nút Tải lại và Tải lại danh sách trong quản trị bằng Font Awesome faArrowsRotate, giữ thao tác, trạng thái vô hiệu hóa, nhãn trợ năng và tooltip. Đã sửa customer-accounts.tsx, employee-accounts.tsx, inquiry-list.tsx, customer-album.tsx, customer-reviews.tsx. ESLint mục tiêu và TypeScript PASS; chưa kiểm tra trực quan trên browser. Không thêm package.
- Trạng thái đơn hàng — IN_PROGRESS, 28/12/2026. Đã đổi nhãn trạng thái Đã thu hồi thành Đã trả xe trong danh sách, bộ lọc và chi tiết đơn; ESLint mục tiêu và TypeScript PASS, chưa kiểm tra browser. Người dùng chọn thêm thao tác xác nhận giao xe sau khi kiểm tra điều kiện bàn giao. Hệ thống chưa ghi nhận bàn giao, chưa có luồng xác minh tiền đến hạn/thu tiền mặt và biên bản hai bên; không suy diễn giao xe từ giờ nhận hoặc thanh toán. Đang chờ người dùng chọn cách ghi nhận biên bản đã ký (tải ảnh/PDF hay ký điện tử). Tiếp theo: thiết kế và triển khai các điều kiện theo đặc tả, lưu bằng chứng riêng tư, quyền/audit/idempotency/concurrency; sau đó nối trạng thái và bộ lọc Đã giao xe, kiểm thử với dữ liệu tổng hợp. Không đổi schema hay database trong bước này. File booking-list.tsx, booking-detail.tsx.
- Bản in đơn thuê xe — IN_PROGRESS, 28/12/2026. Đã tạo bố cục in A4 theo ảnh tham khảo với thông tin công ty từ cấu hình công khai, dữ liệu đơn, bảng tiền, ô trống đính kèm giấy tờ và chữ ký; số tiền đã ghi nhận lấy từ dữ liệu backend, không giả định đã thanh toán. Giao diện màn hình giữ nguyên. File booking-detail.tsx, booking-detail-print.css; không thêm package. ESLint mục tiêu và TypeScript PASS; chưa kiểm tra print preview, phân trang hoặc máy in thực tế. Tiếp theo: mở đơn dữ liệu tổng hợp và đối chiếu bản xem trước trên browser.
- Ảnh giấy tờ trong bản in — IN_PROGRESS, 28/12/2026. Bản in lấy ảnh CCCD/GPLX đã lưu qua API giấy tờ và chỉ khi tài khoản có quyền Admin; giữ ô đính kèm khi chưa có ảnh, báo khi tải thất bại và chờ ảnh tải xong trước khi in. File booking-detail.tsx, booking-detail-print.css; không thêm package. ESLint mục tiêu, TypeScript và git diff --check PASS. Chưa xác minh print preview hoặc máy in thực tế; cần thử bằng đơn có ảnh tổng hợp.
- Logo bản in đơn — IN_PROGRESS, 28/12/2026. Logo cấu hình hiện trả HTTP 200 qua proxy admin; cố định kích thước logo để không bị co khi tên công ty dài, tải ảnh ngay và chờ ảnh trước khi in. Nếu logo cấu hình lỗi, dùng biểu tượng SangRental có sẵn. ESLint mục tiêu, TypeScript và git diff --check PASS; chưa kiểm tra print preview thực tế. File booking-detail.tsx, booking-detail-print.css; không thêm package.
- Khung ảnh giấy tờ bản in — IN_PROGRESS, 28/12/2026. Hai khung CCCD/GPLX trên bản in dùng tỷ lệ thẻ 85,6 × 53,98 mm và ảnh căn giữa, cắt lấp đầy khung; ảnh gốc không thay đổi. Kiểm tra cú pháp CSS và git diff --check PASS; chưa kiểm tra print preview với ảnh thực tế, ảnh khác tỷ lệ có thể bị cắt mép. File booking-detail-print.css; không thêm package.

## Khắc phục ảnh bài viết tải không ổn định — 28/12/2026
- Trạng thái: IN_PROGRESS. API trước đây trả 503 ngay khi quá hai ảnh nội dung tải đồng thời; đã chuyển sang chờ lượt có hỗ trợ hủy, giữ giới hạn hai lượt.
- File: backend/SangRental.Infrastructure/Media/ContentMediaEndpoints.cs; không thêm package.
- Kiểm thử: build API --no-restore thành công, 0 lỗi và cảnh báo. Chưa xác minh tải đồng thời hoặc ảnh cụ thể trên browser với API đã khởi động lại.
- Tiếp theo: khởi động lại API và kiểm tra danh sách bài viết, mã phản hồi ảnh; kiểm tra storage nếu vẫn có ảnh lỗi.

- Thu gọn bản in đơn — IN_PROGRESS, 28/12/2026. Bỏ nhãn trạng thái và phương án thanh toán trong bản in; giảm khoảng cách và kích thước khung ảnh giấy tờ, dành tối thiểu 24 mm cho chữ ký. Giữ giao diện màn hình. File: admin/sangrental-admin/components/booking-detail.tsx, booking-detail-print.css; không thêm package. ESLint mục tiêu và git diff --check PASS. Chưa kiểm tra phân trang trong print preview hoặc máy in; nội dung dài có thể tràn sang trang tiếp theo. Tiếp theo: kiểm tra bản xem trước A4 với dữ liệu tổng hợp và nội dung dài.

- Chân trang bản in đơn — IN_PROGRESS, 28/12/2026. Đưa thông tin công ty xuống cuối vùng in A4 bằng bố cục flex, giữ khoảng trống chữ ký; nội dung dài vẫn được phép sang trang thay vì cắt. File booking-detail-print.css, không thêm package. Kiểm tra cú pháp CSS và git diff --check PASS; chưa xác minh print preview hoặc máy in. Tiếp theo: kiểm tra bản xem trước A4 với dữ liệu tổng hợp.

- Đổi nhanh trạng thái đơn — BLOCKED, 28/12/2026. Người dùng muốn chọn mọi trạng thái ngay tại danh sách; hiện backend chỉ hỗ trợ xác nhận thanh toán thủ công và thu hồi xe với điều kiện riêng, chưa có thao tác hủy hay đảo trạng thái. Chờ quyết định phạm vi thao tác hợp lệ hoặc quy tắc chuyển trạng thái; không sửa code hoặc dữ liệu, chưa chạy kiểm thử. Tiếp theo: thực hiện theo quyết định và kiểm thử quyền, đồng thời, xử lý trùng.

- Đổi nhanh trạng thái đơn — IN_PROGRESS, 28/12/2026. Người dùng chọn chỉ thao tác hợp lệ hiện có. Admin có thể xác nhận thanh toán hoặc thu hồi xe ngay tại cột trạng thái khi tính năng tương ứng được bật và đơn phù hợp; dùng xác nhận và API hiện có, tải lại danh sách sau thao tác hoặc lỗi. File admin/sangrental-admin/components/booking-list.tsx; không thêm package. ESLint mục tiêu, TypeScript và git diff --check PASS. Chưa kiểm thử browser, quyền thực tế, đồng thời và xử lý trùng qua SQL; không ghi database. Tiếp theo: kiểm thử bằng môi trường dữ liệu test được phép và kiểm tra thao tác trên browser.

- Menu trạng thái đơn — IN_PROGRESS, 28/12/2026. Đổi hiển thị cột trạng thái sang nhãn bo tròn có menu chọn; Admin chọn xác nhận thanh toán hoặc thu hồi xe theo điều kiện và cấu hình hiện có, vẫn xác nhận trước khi gọi API. Chưa cho phép mọi chuyển đổi vì cần quy tắc hủy, hoàn tiền, phân bổ xe và chuyển ngược từ người dùng. File admin/sangrental-admin/components/booking-list.tsx; không thêm package. ESLint, TypeScript, git diff --check PASS; chưa kiểm tra browser hoặc SQL/concurrency/idempotency. Tiếp theo: chờ quy tắc nghiệp vụ và xác minh các thao tác với dữ liệu test được phép.

- Hủy đơn nhanh — BLOCKED, 28/12/2026. Người dùng chốt không chuyển ngược đơn đã hủy/đã trả, tiền xử lý thủ công ngoài hệ thống và giải phóng xe ngay. Đặc tả chỉ cho giải phóng khi chưa bàn giao; hệ thống chưa ghi nhận bàn giao nên chưa thể tự xác minh xe đã giao. Đang chờ người dùng chọn xác nhận thủ công trước hủy hoặc chỉ hủy đơn chưa thanh toán. Chưa sửa code, chưa chạy kiểm thử, không ghi database. Tiếp theo: triển khai phương án đã chọn, giữ audit, chống trùng, khóa đồng thời, lịch sử thanh toán và kiểm thử tương ứng.

- Hủy đơn với xác nhận chưa giao xe — IN_PROGRESS, 28/12/2026. Đã thêm lựa chọn hủy cho Admin và SweetAlert xác nhận xe chưa giao; backend yêu cầu xác nhận, CSRF và Admin, khóa đồng thời với thanh toán/thu hồi/phân bổ, ghi audit, giải phóng lịch, giữ lịch sử tiền và áp dụng thời hạn giấy tờ hiện có. Không cho hủy đơn đã trả hoặc chuyển ngược. Đã thêm bộ kiểm thử SQL tổng hợp cho quyền, CSRF, xác nhận, gửi lặp đồng thời, audit và giải phóng xe. File BookingEndpoints.cs, booking-list.tsx, BookingCancelTests.cs, BookingCreationTests.cs, Program.cs; không thêm package. Build API và integration PASS, ESLint, TypeScript, git diff --check PASS. Chưa chạy SQL/browser; đang chờ quyền ghi sangtest. Cần bổ sung/kiểm tra cạnh tranh hủy với thanh toán và thu hồi, bảo toàn giao dịch tiền và lỗi mạng trước khi hoàn tất.

- Kiểm thử hủy đơn trên sangtest — IN_PROGRESS, 28/12/2026. Người dùng cho phép ghi dữ liệu tổng hợp và xóa sau kiểm thử. Chạy PASS: hủy đơn, quyền Staff, CSRF, xác nhận chưa giao, gửi hủy đồng thời, audit, giữ lịch sử xác nhận thanh toán và giải phóng xe; hủy đồng thời thu hồi chỉ một thao tác thành công; hủy đồng thời xác nhận thanh toán không kích hoạt lại đơn và giữ audit thanh toán. Cả ba lần chạy đều báo kiểm tra dọn fixture PASS. Build integration và git diff --check PASS. File kiểm thử BookingCancelTests.cs, BookingCreationTests.cs, Program.cs; không thêm package. Chưa xác minh print/browser hoặc cạnh tranh với webhook SePay; cần kiểm thử tương ứng trước khi đánh dấu chức năng hoàn tất.

- Tên lựa chọn đổi trạng thái đơn — IN_PROGRESS, 28/12/2026. Menu hiển thị đủ bốn tên trạng thái giống bộ lọc; trạng thái không thể chuyển được vô hiệu hóa và giữ nguyên xác nhận/API hiện có. Không có tùy chọn Tất cả vì không phải trạng thái của đơn. File admin/sangrental-admin/components/booking-list.tsx; không thêm package. ESLint mục tiêu, TypeScript và git diff --check PASS; chưa kiểm tra trực quan trên browser. Tiếp theo: kiểm tra menu và popup trên browser với đơn tổng hợp.

- Trạng thái đã giao xe trong bộ lọc — BLOCKED, 28/12/2026. Hệ thống chưa ghi nhận bàn giao thực tế; không suy diễn từ thanh toán hoặc giờ nhận. Đang chờ người dùng chọn cách lưu biên bản hai bên đã ký (ảnh/PDF hoặc ký điện tử), trước khi triển khai xác nhận giao, điều kiện và bộ lọc. Chưa sửa code hoặc database, chưa chạy kiểm thử. Tiếp theo: thực hiện sau khi chốt cách lưu biên bản.

- Bàn giao với ký điện tử — BLOCKED, 28/12/2026. Người dùng chọn ký điện tử trực tiếp. Đã xác định đặc tả yêu cầu giấy tờ, tiền đến hạn, xe, ảnh/video, chữ ký hai bên và bằng chứng bất biến; code hiện chưa có xác nhận bàn giao hoặc xác nhận tiền mặt đến hạn. Đang chờ chốt thời hạn lưu bằng chứng và xác nhận dùng mẫu in hiện tại/cùng thiết bị. Chưa sửa code hoặc database; chưa kiểm thử. Tiếp theo: sau khi chốt, thiết kế lưu riêng tư, quyền, kiểm tra điều kiện, xử lý đồng thời/chống trùng và đồng bộ hủy, trả xe, bộ lọc.

- Bàn giao ký trực tiếp — IN_PROGRESS, 28/12/2026. Người dùng chốt ký trên cùng thiết bị, dùng thông tin mẫu in hiện có, giữ bằng chứng tới khi có chính sách lưu trữ. Đã tạo component vùng ký tay độc lập; chưa nối giao diện hay lưu chữ ký. Đặc tả OPEN-07 còn mở về cơ sở pháp lý chữ ký; hệ thống chưa có xác nhận tiền mặt đến hạn, lưu biên bản/bằng chứng bất biến và trạng thái bàn giao. File admin/sangrental-admin/components/handover-signature-pad.tsx; không thêm package. ESLint và TypeScript PASS; chưa kiểm thử browser, bảo mật, SQL, thanh toán, đồng thời hoặc idempotency. Tiếp theo: chốt mục đích/cơ sở áp dụng chữ ký, thiết kế và triển khai đầy đủ backend lưu riêng tư, điều kiện bàn giao, đồng bộ hủy/trả và lọc trạng thái; không dùng component để vận hành trước khi hoàn thành.

- Popup ký bàn giao và mẫu chữ ký công ty — BLOCKED, 28/12/2026. Người dùng yêu cầu chọn Đã giao xe mở popup mẫu in, chữ ký/dấu mộc công ty do Admin cấu hình sẵn, khách ký trực tiếp trên cùng thiết bị; giữ bằng chứng đến khi có chính sách. Đã xác định logo hiện có là đường dẫn công khai, quyền trang cài đặt có thể cấp cho vai trò khác, vì vậy không dùng lưu chữ ký/dấu mộc ở đó; cần API lưu riêng tư và giới hạn Admin, snapshot bất biến, audit, điều kiện giao và chống trùng, tích hợp hủy/trả và trạng thái. Cơ sở pháp lý chữ ký còn OPEN-07; đang chờ xác nhận mục đích bằng chứng nội bộ. Vùng ký độc lập đã có từ bước trước; chưa nối popup, cấu hình hay backend, chưa chạy kiểm thử mới và không sửa database. Tiếp theo: hoàn thiện sau khi xác nhận mục đích, kiểm thử bảo mật, thanh toán, đồng thời, idempotency và browser.

- Bàn giao ký điện tử — IN_PROGRESS, 28/12/2026. Người dùng xác nhận trước mắt dùng chữ ký và dấu mộc làm bằng chứng nội bộ; khách ký trong popup mẫu in trên cùng thiết bị, ảnh chữ ký/dấu mộc công ty do Admin cấu hình, giữ bằng chứng đến khi có chính sách. Đã rà soát: lưu media private có mã hóa hiện có, nhưng chưa có aggregate bàn giao, xác nhận tiền mặt đến hạn hay kho cấu hình chữ ký riêng tư; dotnet-ef local chưa được khôi phục. Chưa sửa code hoặc database trong lượt xác nhận; component vùng ký từ lượt trước chưa được tích hợp. Tiếp theo: triển khai cấu hình ảnh riêng tư chỉ Admin, snapshot và xác nhận giao bất biến, điều kiện tiền/giấy tờ/xe, khóa đồng thời với hủy/trả, popup và bộ lọc; kiểm thử bảo mật, CSRF, xử lý đồng thời/idempotency và browser. Không đánh dấu hoàn tất.

- Bằng chứng bàn giao nội bộ — IN_PROGRESS, 28/12/2026. Đã khôi phục dotnet-ef 10.0.13 và tạo mã nguồn migration cùng model CompanySigningAsset/HandoverRecord: phiên bản ảnh công ty, chữ ký khách, snapshot được bảo vệ và hash, một bàn giao mỗi đơn, bảo vệ append-only qua DbContext. Migration chỉ tạo hai bảng, chưa áp dụng database. Build Release trong lúc tạo migration thành công; dotnet-ef cảnh báo phiên bản 10.0.13 thấp hơn runtime 10.0.16. Không chạy kiểm thử SQL, UI hay bảo mật. Chưa có API lưu/read riêng tư, xác nhận điều kiện tiền/giấy tờ/xe, popup, cấu hình Admin, trạng thái/lọc và đồng bộ hủy-trả; không sử dụng để vận hành. File domain CompanySigningAsset.cs, HandoverRecord.cs, SangRentalDbContext.cs, migration BookingHandoverEvidence và snapshot; không thêm package. Tiếp theo: hoàn thiện toàn bộ API/UI và kiểm thử, sau đó xin phép riêng trước khi áp dụng migration database.

- Kiểm thử migration bàn giao — IN_PROGRESS, 28/12/2026. Người dùng cho phép kiểm thử database và yêu cầu xóa dữ liệu test. Chạy migration BookingHandoverEvidence trong transaction trên sangtest sau khi xác minh hai bảng chưa tồn tại; kiểm tra insert asset tổng hợp, unique index một biên bản/đơn, từ chối sửa asset qua DbContext. PASS; rollback và xác minh hai bảng cùng dữ liệu test không còn PASS. Build integration PASS; chưa áp dụng migration lâu dài vào database. File tests/SangRental.Identity.Integration/HandoverMigrationTests.cs, Program.cs và checkpoint; không thêm package. Chưa có API/UI bàn giao hoặc kiểm thử bảo mật, thanh toán, đồng thời và browser; tiếp tục triển khai.

- Áp dụng migration bàn giao lâu dài — IN_PROGRESS, 28/12/2026. Theo yêu cầu người dùng, đã xác minh script API local dùng sangtest, migration BookingHandoverEvidence là migration duy nhất chờ và hai bảng chưa tồn tại; áp dụng thành công vào SQL Server local sangtest. Xác minh migration đã ghi history, không còn migration chờ, hai bảng và unique index tồn tại; không tạo dữ liệu test. Không thay SangRentalDb vì có 37 migration chờ ngoài phạm vi. Build integration PASS. File tests/SangRental.Identity.Integration/HandoverMigrationTests.cs, Program.cs và checkpoint. Chức năng ký/giao xe vẫn chưa hoàn thiện; tiếp tục triển khai API/UI và kiểm thử.

- Cấu hình chữ ký công ty — IN_PROGRESS, 28/12/2026. Thêm API lưu chữ ký và dấu mộc vào media riêng tư, phiên bản bất biến và audit, yêu cầu Admin/CSRF; thêm biểu mẫu cấu hình chỉ cho Admin. Cả API và biểu mẫu đang khóa mặc định bằng Handover:Enabled/NEXT_PUBLIC_HANDOVER_ENABLED cho đến khi hoàn thiện và kiểm thử toàn bộ luồng. Build API, ESLint mục tiêu và TypeScript PASS; chưa kiểm thử upload, quyền, CSRF, lưu trữ, trùng lặp hoặc browser; chưa có popup ký, xác nhận giao hoặc bộ lọc. File backend/SangRental.Api/CompanySigningEndpoints.cs, Program.cs; admin/sangrental-admin/components/company-signing-settings.tsx, app/(admin)/system-settings/page.tsx. Không thêm package. Tiếp theo: hoàn thiện đọc ảnh có audit, snapshot, API bàn giao và kiểm tra thanh toán/giấy tờ/xe, chống trùng và khóa hủy/trả, tích hợp popup và trạng thái; sau đó kiểm thử bắt buộc trước khi bật.

- Đọc ảnh ký công ty — IN_PROGRESS, 28/12/2026. Đã thêm API đọc từng phiên bản chữ ký/dấu riêng tư, kiểm tra hash, yêu cầu Admin, ghi audit và cấm cache. Chưa kiểm thử quyền, audit, storage hoặc browser; popup, lưu biên bản, điều kiện bàn giao và liên kết trạng thái chưa triển khai. Build API trong sandbox bị từ chối ghi obj; đang yêu cầu chạy ngoài sandbox. File backend/SangRental.Api/CompanySigningEndpoints.cs; không thêm package. Tiếp theo: xác minh API và hoàn thiện các phần còn lại trước khi bật Handover.
- Xác minh bổ sung: build API --no-restore ngoài sandbox PASS, 0 lỗi và cảnh báo. Các kiểm thử bảo mật, lưu trữ và toàn bộ luồng bàn giao vẫn chưa chạy.
- Xem trước bàn giao — IN_PROGRESS, 28/12/2026. Thêm API Admin đọc trạng thái điều kiện: đơn, xe/bảo trì, khoản tiền đã xác minh, ảnh giấy tờ và cấu hình chữ ký; ảnh không được coi là bằng chứng giấy tờ hợp lệ. API chỉ dùng để xem trước, luôn trả canFinalize=false, khóa theo Handover:Enabled. Thêm popup từ lựa chọn Đã giao xe khi NEXT_PUBLIC_HANDOVER_ENABLED=true, hiển thị tóm tắt, ảnh chữ ký/dấu công ty và vùng ký khách; nút xác nhận bị vô hiệu và chữ ký chưa được lưu. Build API, ESLint mục tiêu và TypeScript PASS; chưa kiểm thử API/SQL, quyền, CSRF, concurrency, xử lý trùng, browser. Chưa triển khai xác nhận tiền đến hạn, ảnh/video xe, lưu biên bản, điều kiện cuối trong transaction, đồng bộ hủy/trả, trạng thái/bộ lọc. Giữ feature flag tắt; không sử dụng vận hành. File HandoverReadinessEndpoints.cs, Program.cs, handover-dialog.tsx, booking-list.tsx; không thêm package. Tiếp theo hoàn thiện các phần còn thiếu và kiểm thử bắt buộc trước khi bật.
- Trường dấu mộc trong Cài đặt hệ thống — IN_PROGRESS, 28/12/2026. Admin luôn thấy mục chữ ký và dấu mộc; nếu API đang khóa hoặc không thể truy cập, trường tải và nút lưu bị vô hiệu, hiển thị lý do thay vì báo đang tải vô hạn. API vẫn khóa theo Handover:Enabled vì toàn bộ luồng chưa hoàn thiện; chưa thể upload khi khóa. ESLint mục tiêu và TypeScript PASS; chưa kiểm thử browser hoặc tải ảnh thật. File page.tsx, company-signing-settings.tsx; không thêm package. Tiếp theo hoàn thiện và kiểm thử lưu private, quyền, audit và bàn giao trước khi bật.
- Tải chữ ký/dấu mộc công ty — IN_PROGRESS, 28/12/2026. Tách cờ CompanySigning:Enabled khỏi Handover:Enabled và bật riêng trong scripts/run-api-sangtest.ps1; API vẫn yêu cầu Admin, HTTPS/CSRF khi ghi, media private và audit. API kiểm tra media enabled trước khi báo có thể cấu hình. Build API --no-restore vào OutDir riêng PASS, 0 lỗi/cảnh báo; chưa kiểm thử tải ảnh thật, quyền, CSRF hoặc browser; API local cần khởi động lại bằng script để nhận thay đổi. Chưa bật chức năng bàn giao. File CompanySigningEndpoints.cs, scripts/run-api-sangtest.ps1; không thêm package. Tiếp theo kiểm thử tải/đọc, bảo mật, xử lý lỗi và tiếp tục luồng bàn giao.
- Khởi động lại API để bật tải dấu mộc — IN_PROGRESS, 28/12/2026. Xác định API cũ trên 7261 chạy trước cấu hình mới; đã khởi động lại đúng API bằng scripts/run-api-sangtest.ps1, tiến trình mới nghe trên 7261. Kiểm tra HTTPS không đăng nhập trả 401, phù hợp yêu cầu xác thực. Chưa kiểm tra phiên Admin hoặc tải ảnh thật; cần tải lại trang và xác minh. Không thay database hay bật bàn giao.
- Định dạng chữ ký PNG — IN_PROGRESS, 28/12/2026. Form và API yêu cầu chữ ký công ty PNG thật, giữ byte gốc trong lưu trữ private; ảnh dấu mộc giữ định dạng được hỗ trợ. Vùng ký khách đã xuất PNG, nhưng chưa có API lưu chữ ký khách hoặc biên bản nên chưa thể xác minh lưu khách. Build integration PASS; media-only PASS 73 kiểm tra gồm PNG giữ nguyên byte sau mã hóa/đọc và từ chối JPEG giả đuôi PNG; ESLint và TypeScript PASS. API local đã khởi động lại trên 7261. Chưa kiểm thử upload HTTP thực tế, browser hoặc dữ liệu chữ ký cũ. File CompanySigningEndpoints.cs, company-signing-settings.tsx, MediaTests.cs; không thêm package. Tiếp theo hoàn thiện API bàn giao lưu chữ ký khách PNG và kiểm thử toàn luồng.
- Dấu mộc PNG — IN_PROGRESS, 28/12/2026. Form và API chỉ chấp nhận ảnh dấu mộc PNG thật, lưu private giữ nguyên byte; chữ ký công ty tiếp tục chỉ nhận PNG. Các ảnh đã lưu trước đó không bị chuyển đổi. Build API, ESLint mục tiêu và TypeScript PASS; API local đã khởi động lại và nghe trên 7261. Chưa kiểm thử upload HTTP/browser. File CompanySigningEndpoints.cs, company-signing-settings.tsx; không thêm package. Tiếp tục hoàn thiện lưu chữ ký khách và biên bản bàn giao.
- Ảnh chữ ký và dấu mộc gộp — IN_PROGRESS, 28/12/2026. Thay hai trường bằng một khung chọn ảnh PNG có xem trước; API lưu một ảnh private giữ nguyên byte và liên kết cùng phiên bản cho chữ ký/dấu. Popup bàn giao và trang cài đặt hiển thị một ảnh gộp hoặc hai ảnh với phiên bản cũ; không đổi schema/dữ liệu cũ. Build API, ESLint mục tiêu, TypeScript PASS; API local khởi động lại và nghe trên 7261. Chưa kiểm thử upload HTTP, browser, quyền/CSRF hoặc xử lý lỗi lưu. File CompanySigningEndpoints.cs, company-signing-settings.tsx, handover-dialog.tsx; không thêm package. Tiếp theo kiểm thử với ảnh tổng hợp và hoàn thiện luồng bàn giao.
- Bố cục xem trước dấu mộc — IN_PROGRESS, 28/12/2026. Ảnh chọn trước đây chỉ được giới hạn chiều cao trực tiếp, chưa có khung kích thước cố định; đổi sang khung rộng tối đa 384px, cao 144px, cắt tràn và giữ toàn bộ ảnh theo tỷ lệ để tránh ảnh kéo giãn vùng tải. Không xử lý lại dữ liệu PNG. ESLint mục tiêu và TypeScript PASS; chưa tái hiện hoặc xác minh ảnh thực tế trên browser. File company-signing-settings.tsx; không thêm package. Tiếp theo kiểm tra với ảnh người dùng sau khi tải lại giao diện.
- Bố trí logo và chữ ký/dấu mộc — IN_PROGRESS, 28/12/2026. Chuyển trường chữ ký/dấu mộc vào cùng hàng với logo công ty trên màn hình rộng; màn hình nhỏ xếp dọc. Giữ quyền Admin, lưu ảnh riêng và các trường hiện có. ESLint mục tiêu và TypeScript PASS; chưa kiểm tra browser/responsive hoặc upload thực tế. File system-settings/page.tsx, system-settings.tsx, company-signing-settings.tsx; không thêm package. Tiếp theo kiểm tra trực quan và tiếp tục luồng bàn giao.
- Đồng nhất khung tải logo và dấu mộc — IN_PROGRESS, 28/12/2026. Đổi trường chữ ký/dấu mộc sang cùng kiểu viền, khoảng cách, khung ảnh 144×96 và bố cục ngang như logo; giữ chọn ảnh khác, xem ảnh cũ và nút lưu riêng. ESLint mục tiêu và TypeScript PASS; chưa kiểm tra trình duyệt/responsive. File company-signing-settings.tsx; không thêm package. Tiếp theo kiểm tra trực quan.
- Nút bỏ ảnh chữ ký/dấu mộc — IN_PROGRESS, 28/12/2026. Thêm nút X khi hover/focus, hiển thị trên màn hình cảm ứng; bấm xóa ảnh đang chọn hoặc ẩn ảnh đã lưu để chọn ảnh thay thế. Ảnh đã lưu vẫn được dùng đến khi lưu ảnh mới, có thông báo trên giao diện; không xóa bằng chứng/lịch sử. ESLint mục tiêu và TypeScript PASS; chưa kiểm tra browser hoặc upload thực tế. File company-signing-settings.tsx; không thêm package. Tiếp theo kiểm tra tương tác trên browser.
- Tự lưu ảnh chữ ký/dấu mộc — IN_PROGRESS, 28/12/2026. Bỏ liên kết Chọn ảnh khác và nút Lưu; chọn PNG trong khung sẽ tự gửi lưu, hiển thị trạng thái và thông báo thành công/lỗi, nút X vẫn cho chọn thay thế. Ảnh đã lưu trước vẫn có hiệu lực tới khi ảnh mới được lưu. ESLint mục tiêu, TypeScript PASS; chưa kiểm thử upload thực tế hoặc browser. File company-signing-settings.tsx; không thêm package. Tiếp theo kiểm tra tương tác và lỗi mạng.
- Lưu ảnh cùng Lưu cài đặt — IN_PROGRESS, 28/12/2026. Bỏ tự tải lên khi chọn; ảnh PNG được giữ để xem trước và chỉ gửi khi bấm Lưu cài đặt. Hai API lưu tuần tự, nếu cấu hình đã lưu nhưng ảnh lỗi thì hiển thị kết quả từng phần; ảnh cũ vẫn được giữ đến khi ảnh mới lưu thành công. ESLint mục tiêu và TypeScript PASS; chưa kiểm thử browser, upload hoặc lỗi mạng. File company-signing-settings.tsx, system-settings.tsx; không thêm package. Tiếp theo xác minh các trường hợp thành công và lưu một phần trên browser.
- Xóa ảnh khung đăng ký tư vấn — BLOCKED, 28/12/2026. Đã bỏ trường và CSS inline riêng khỏi admin, API đọc/ghi, domain/EF model, kiểu frontend và kiểm thử liên quan; giữ upload/logo chung cho logo công ty và hãng xe. Đã chuẩn bị migration 20261228010000_RemoveInquiryImage xóa cột sangrental.SystemSettings.InquiryImageUrl; Down chỉ tạo lại cột rỗng, không khôi phục giá trị đã mất. Kiểm tra chỉ đọc sangtest trên 127.0.0.1:1436: migration này là migration duy nhất chờ. Chưa chạy migration, chưa xóa tệp ảnh trong kho dùng chung; cần phê duyệt riêng vì phá hủy dữ liệu và xác minh ảnh không còn được tham chiếu trước khi xóa tệp. Build integration/API PASS; ESLint admin, TypeScript admin/frontend, git diff --check PASS. Chưa test SQL ghi, browser hoặc migration. File system-settings.tsx, SystemSettingsEndpoints.cs, SystemSettings.cs, SangRentalDbContext.cs, migration/snapshot, frontend/src/lib/catalog/api.ts, HomeOfferTests.cs; không thêm package. Tiếp theo sau phê duyệt: sao lưu giá trị cần bảo toàn, áp dụng migration đúng sangtest, xác minh schema/API và kiểm tra tệp ảnh có chia sẻ.
- Áp dụng xóa cột ảnh tư vấn — IN_PROGRESS, 28/12/2026. Người dùng phê duyệt migration trên local sangtest; đã xác minh host 127.0.0.1:1436, database sangtest, chỉ migration 20261228010000_RemoveInquiryImage đang chờ và cột tồn tại. Kiểm tra trước migration không thấy URL ảnh tư vấn trùng trường logo công ty/hãng. Migration PASS, ghi history, không còn migration chờ, cột InquiryImageUrl không còn và LogoUrl vẫn tồn tại. API local đã khởi động lại; GET /api/site-settings HTTP 200 và không có trường đã xóa. Build integration PASS; chưa kiểm tra browser/admin hoặc các tham chiếu ảnh ngoài hai trường logo; chưa xóa tệp media trong kho dùng chung. File RemoveInquiryImageMigrationTests.cs, Program.cs và checkpoint; không thêm package. Tiếp theo xác minh browser và xác định an toàn tệp media trước khi xử lý.
- Căn giữa ảnh giấy tờ bản in — IN_PROGRESS, 28/12/2026. Căn giữa theo chiều ngang khung ảnh CCCD/GPLX và khung thay thế trong từng cột khi in; giữ kích thước và phần còn lại. git diff --check PASS; chưa kiểm tra print preview hoặc máy in thực tế. File booking-detail-print.css; không thêm package. Tiếp theo kiểm tra xem trước bản in với dữ liệu tổng hợp.
- Hai khung giấy tờ bản in — IN_PROGRESS, 28/12/2026. Tách CCCD và GPLX thành hai khung riêng, căn giữa tiêu đề và ảnh trong từng khung khi in; giữ hai cột và kích thước ảnh. git diff --check PASS; chưa kiểm tra print preview hoặc máy in. File booking-detail-print.css; không thêm package. Tiếp theo kiểm tra bản in với dữ liệu tổng hợp.
- Chữ ký bản in đơn — IN_PROGRESS, 28/12/2026. Tách dòng bên cho thuê/bên thuê, lời nhắc ký, vùng ảnh chữ ký/dấu mộc công ty và vùng ký khách cùng cao, sau đó tên công ty/khách. Với Admin, lấy ảnh từ API riêng tư hiện có, chờ tải trước khi cho in và báo lỗi tải; tài khoản khác không được đọc ảnh này. Hỗ trợ ảnh gộp và cấu hình ảnh cũ. ESLint, TypeScript, git diff --check PASS; chưa kiểm thử trình duyệt/print preview, API thực tế hoặc ảnh dài trên A4. File booking-detail.tsx, booking-detail-print.css; không thêm package. Tiếp theo kiểm tra print preview với dữ liệu tổng hợp và quyền thực tế.
- Tăng ảnh dấu mộc bản in — IN_PROGRESS, 28/12/2026. Tăng vùng ảnh và vùng ký khách cùng chiều cao từ 25 lên 35 mm; ảnh gộp được dùng toàn bộ bề rộng vùng ký, ảnh giữ nguyên tỷ lệ. git diff --check PASS; chưa kiểm tra print preview hoặc phân trang A4. File booking-detail-print.css; không thêm package. Tiếp theo kiểm tra bản in thực tế.
- Nhãn số tiền đã nhận — IN_PROGRESS, 28/12/2026. Đổi nhãn Đã ghi nhận thành Đã nhận tại chi tiết đơn, bản in và popup kiểm tra bàn giao; giữ các câu ghi nhận thu hồi/xử lý có nghĩa nghiệp vụ khác. ESLint mục tiêu và TypeScript PASS; chưa kiểm tra browser/print preview. File booking-detail.tsx, handover-dialog.tsx; không thêm package. Tiếp theo kiểm tra trực quan.

- Card xe Phù hợp — IN_PROGRESS, 28/12/2026. Nhãn trường tạo mẫu đã được đổi sẵn thành Phù hợp; card trang chủ thêm nhãn xanh đậm và nội dung summary khi có dữ liệu. File: frontend/src/components/catalog/catalog-card.tsx; không thêm package. git diff --check PASS; ESLint đang chạy, chưa kiểm tra trực quan trên browser. Tiếp theo: xác nhận ESLint và giao diện với dữ liệu mẫu.
- Cập nhật card xe Phù hợp: ESLint mục tiêu PASS. Chưa kiểm tra trực quan trên browser; trạng thái IN_PROGRESS.
- Card xe Phù hợp — IN_PROGRESS, 28/12/2026: đổi nhãn sang #C2410C, nội dung #1F2937 và tăng cỡ chữ từ text-xs lên text-sm. File catalog-card.tsx; không thêm package. ESLint mục tiêu và git diff --check PASS; chưa kiểm tra trực quan trên browser. Tiếp theo: kiểm tra giao diện với dữ liệu mẫu.
- Tăng tên xe trên card trang chủ — IN_PROGRESS, 28/12/2026: tăng font từ 1.125rem lên 1.25rem trong frontend/src/app/globals.css; không thêm package. ESLint component và git diff --check PASS. Chưa kiểm tra trực quan trên browser; tiếp theo kiểm tra bố cục tên xe dài trên màn hình nhỏ.
- Nền card xe trang chủ — IN_PROGRESS, 28/12/2026: đổi nền card sang #fffbf6 trong frontend/src/components/catalog/catalog-card.tsx; không thêm package. ESLint mục tiêu và git diff --check PASS; chưa kiểm tra trực quan trên browser. Tiếp theo: kiểm tra màu nền trên giao diện.
- Viền card xe trang chủ — IN_PROGRESS, 28/12/2026: đổi viền 4px từ trắng sang #fffbf6 để khớp nền card trong frontend/src/components/catalog/catalog-card.tsx; không thêm package. ESLint mục tiêu và git diff --check PASS; chưa kiểm tra trực quan trên browser. Tiếp theo: kiểm tra giao diện card.
- Nền card xe trang chủ — IN_PROGRESS, 28/12/2026: theo yêu cầu bỏ #fffbf6 và khôi phục nền cùng viền trắng trong frontend/src/components/catalog/catalog-card.tsx; không thêm package. ESLint mục tiêu và git diff --check PASS; chưa kiểm tra trực quan trên browser.
- Khung Phù hợp trên card trang chủ — IN_PROGRESS, 28/12/2026: thêm nền #FFF4E5, bo góc 8px và khoảng đệm trong catalog-card.tsx; không thêm package. ESLint mục tiêu và git diff --check PASS; chưa kiểm tra trực quan trên browser. Tiếp theo: kiểm tra bố cục với nội dung dài và màn hình nhỏ.
- Checkbox chọn ảnh mẫu xe — IN_PROGRESS, 28/12/2026: làm gọn ô chọn, nền trắng và dấu chọn màu chủ đạo; giữ checkbox thật, nhãn trợ năng và focus bàn phím. File admin/sangrental-admin/components/model-images.tsx; không thêm package. ESLint mục tiêu và git diff --check PASS; chưa kiểm tra trực quan hoặc thao tác bàn phím trên browser. Tiếp theo: xác minh chọn nhiều ảnh trên giao diện.
- Checkbox ảnh hình tròn — IN_PROGRESS, 28/12/2026: bỏ nền bao ngoài, đổi ô chọn thành hình tròn trong admin/sangrental-admin/components/model-images.tsx; giữ trạng thái chọn và focus bàn phím, không thêm package. ESLint mục tiêu và git diff --check PASS; chưa kiểm tra trực quan trên browser. Tiếp theo: xác minh giao diện và thao tác bàn phím.
- Ảnh mẫu xe sai phần mở rộng — IN_PROGRESS, 28/12/2026: cho phép ảnh Catalog có đuôi không khớp định dạng được giải mã, vẫn kiểm tra nội dung và chuyển mã; không thay quy tắc ảnh Content hoặc tài liệu riêng tư. File ImageProcessingService.cs, MediaTests.cs; không thêm package. git diff --check PASS; test --media-only chưa chạy được do DLL obj bị từ chối ghi, build riêng bị chặn đọc NuGet.Config trong sandbox và lần chạy ngoài sandbox không hoàn tất, đã dừng. Chưa kiểm tra tải ảnh qua API/browser. Tiếp theo: chạy test media và kiểm tra tạo mẫu sau khi build/restart API.
- Đồng bộ nhận diện ảnh — IN_PROGRESS, 28/12/2026: xử lý chung nhận diện định dạng thực tế cho mọi mục đích ảnh; logo vẫn giới hạn JPEG/PNG/WebP theo nội dung, chữ ký vẫn yêu cầu PNG thực tế; hỗ trợ ảnh sai đuôi video trong editor, bỏ kiểm tra tên/MIME không đáng tin ở ba biểu mẫu. File ImageProcessingService.cs, ContentMediaEndpoints.cs, SystemSettingsEndpoints.cs, CompanySigningEndpoints.cs, MediaTests.cs, booking-detail.tsx, company-signing-settings.tsx, booking-form.tsx; không thêm package. dotnet --media-only PASS 74 (không SQL), ESLint các component và git diff --check PASS. Chưa kiểm thử API/browser và luồng ảnh/giấy tờ thực tế; cần khởi động lại API sau build và xác minh các luồng.
- Build và khởi động lại API — COMPLETED, 28/12/2026: dừng API cũ, build SangRental.Api --no-restore thành công 0 lỗi/0 cảnh báo, khởi động script local run-api-sangtest.ps1; API lắng nghe HTTPS 7261 và GET /api/site-settings trả HTTP 200. Không thay package hoặc database. Chưa kiểm thử tải ảnh qua API/browser.
- Giao diện chọn ảnh mẫu xe — IN_PROGRESS, 28/12/2026: bỏ hướng dẫn và ẩn nút xóa khi chưa chọn ảnh; nút hiện khi chọn ảnh để giữ thao tác xóa. File admin/sangrental-admin/components/model-images.tsx; không thêm package. ESLint và git diff --check PASS; chưa kiểm tra browser.
- Xóa từng ảnh mẫu xe — IN_PROGRESS, 28/12/2026: thay chọn nhiều ảnh bằng nút thùng rác trên từng ảnh đã lưu, hiện khi hover/focus hoặc thiết bị cảm ứng; dùng xác nhận và API ngừng sử dụng hiện có, chặn thao tác lặp. File admin/sangrental-admin/components/model-images.tsx; không thêm package. ESLint và git diff --check PASS; chưa kiểm tra browser/API với ảnh thật. Tiếp theo: kiểm tra hover, cảm ứng, bàn phím và xác nhận xóa.
