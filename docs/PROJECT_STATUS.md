# Chuyển đổi Admin sang Next.js — 06/12/2026

- Trạng thái: IN_PROGRESS. Nguồn được xác nhận: docs/admin-UI/dropx-admin-v1.0.0, Next.js 16.4.5; LICENSE yêu cầu giữ ghi công DataDropX có liên kết.
- Đã sao chép source vào admin/sangrental-admin, không sao chép node_modules, .next hoặc .git. Source sao chép vẫn là template demo, chưa phải Admin SangRental và không được dùng vận hành.
- Đã cài dependency theo package-lock bằng npm ci --ignore-scripts thành công. Chưa thay branding, menu, auth hoặc tích hợp nghiệp vụ.
- Template gốc sao chép: production build, lint và typecheck PASS; typecheck đầu chạy đồng thời trước khi build sinh kiểu thất bại, chạy lại sau build PASS. Chưa kiểm thử browser hay API; chưa thay database, chạy migration hoặc seed.
- Tiếp theo: loại bỏ demo khỏi ứng dụng, đổi branding/menu, triển khai xác thực cookie/CSRF cùng origin; sau đó chuyển từng nhóm API và màn hình, kiểm thử từng nhóm. Giữ Blazor và source gốc; không thay cấu hình vận hành trước nghiệm thu.
- Cần kiểm thử trên database được phê duyệt; các phần giá/mẫu cũ chưa được xác minh SQL/browser theo CURRENT_TASK.


## Tiếp tục chuyển đổi — 06/12/2026

- IN_PROGRESS. Người dùng xác nhận giá và phụ thu được thiết lập trong luồng thêm mẫu; voucher riêng. Giữ các quy tắc đã chốt, không tách giá/phụ thu thành bước bắt buộc ở trang khác.
- Đã đổi tên hiển thị, biểu tượng logo, header; trang tổng quan chỉ thông báo đang tích hợp, menu tạm chỉ có tổng quan; bỏ hiển thị Sonner provider. Các route demo vẫn tồn tại và có thể truy cập trực tiếp: chưa an toàn để vận hành.
- Đã thêm sweetalert2 11.26.25, NotificationService và API client cùng origin với CSRF; chưa nối vào màn hình, chưa kiểm thử bảo mật hoặc API thực tế. HTTPS reverse proxy chưa cấu hình, auth/authorization chưa triển khai.
- Kiểm thử sau thay đổi: lint PASS, typecheck PASS. Chưa build sau thay đổi, chưa browser/API/SQL. Template trước thay đổi build PASS.
- File: config/navigation.ts, config/site.ts, app/layout.tsx, app/(admin)/dashboard/page.tsx, components/ui/logo.tsx, components/layout/header.tsx, sidebar.tsx, components/providers/index.tsx, services/api-client.ts, services/notification-service.ts, package.json, package-lock.json, docs/PROJECT_STATUS.md.
- Tiếp theo: bảo vệ route demo và xác thực server, thiết lập proxy HTTPS, login/logout/session, CSRF, kiểm thử bảo mật; sau đó catalog với giá/phụ thu trong thêm mẫu, ảnh, fleet và voucher. Favicon, breadcrumb, các route nghiệp vụ, API backend và browser chưa làm. Không migration/seed hoặc kiểm thử ghi database khi chưa được phép.

## Vô hiệu hóa demo và branding — 06/12/2026

- IN_PROGRESS. Thêm proxy Next chặn trực tiếp các nhóm route demo và dashboard demo con bằng 404; giữ nguyên component. Header/logo/metadata đã đổi SangRental, thêm favicon SVG và nhãn breadcrumb Tổng quan; các route nghiệp vụ chưa tạo.
- Build production PASS; lint PASS. Kiểm thử HTTP bằng Next production server tạm: /dashboard 200, /app/calendar, /pages/user/profile, /auth/simple/login, /dashboard/analytics, /components/buttons đều 404; favicon 200. Server tạm đã dừng. TypeScript đã được build kiểm tra; chưa kiểm thử trực quan hoặc authentication.
- File: admin/sangrental-admin/proxy.ts, public/sangrental-icon.svg, app/layout.tsx, components/layout/auth-brand.tsx, components/layout/breadcrumb.tsx, docs/PROJECT_STATUS.md.
- Tiếp theo: cấu hình HTTPS reverse proxy cùng origin; thiết lập đăng nhập/đăng xuất, xác minh session và quyền ở server, kiểm thử cookie/CSRF; rồi chuyển các nhóm API và nghiệp vụ. Proxy demo hiện chặn /auth trên Next; reverse proxy phải định tuyến /auth đến backend trước Next. Không dùng ứng dụng cho vận hành trước khi hoàn tất bảo mật.

## Nền tảng xác thực — 06/12/2026

- IN_PROGRESS. Đã thêm Caddyfile mẫu: định tuyến /auth/*, /api/* và /media/* tới backend trước khi chuyển các route khác sang Next; upstream backend phải là HTTPS có chứng chỉ tin cậy. Chưa cài/chạy Caddy hoặc xác minh HTTPS; cấu hình chưa sẵn sàng vận hành.
- Đã thêm trang đăng nhập và từ chối truy cập, nút đăng xuất, server-side session gọi /auth/session qua SANGRENTAL_API_ORIGIN HTTPS và yêu cầu role Admin. Lệnh login/logout dùng API client và CSRF; logout tái sử dụng service backend. Chưa nối chức năng nghiệp vụ.
- Production build PASS, lint PASS, typecheck PASS sau build. Typecheck chạy đồng thời khi build tái tạo route types lỗi tạm, chạy lại sau build PASS. HTTP Next server tạm: /dashboard chưa có cookie 307 tới /account/login, trang login và access-denied 200, /app/calendar 404. Server đã dừng.
- Chưa xác minh Caddy, TLS, cookie, CSRF, login/logout, hết hạn, thu hồi, 401/403 với backend thật hoặc browser. Login/logout ghi audit nên chưa được phép kiểm thử ghi database. Không coi bảo mật hoàn thành; chưa triển khai API/catalog/fleet/voucher.
- File: Caddyfile, services/admin-session.ts, app/(admin)/layout.tsx, app/(auth)/account/login/page.tsx, app/(auth)/account/access-denied/page.tsx, components/layout/logout-button.tsx, components/layout/header.tsx, docs/PROJECT_STATUS.md.
- Tiếp theo: kiểm thử HTTPS proxy và bảo mật trong môi trường được phép; tiếp tục API và chức năng độc lập an toàn. Giá/phụ thu nằm trong luồng thêm mẫu; voucher riêng. Không migration/seed hay ghi database.

## Loại xe và hãng xe — 06/12/2026

- IN_PROGRESS. Thêm API quản trị danh sách loại/hãng với tên, phân trang 50 và rowversion; sửa/xóa loại và sửa hãng gọi CatalogFleetCommandService, giữ AdminAccess, HTTPS/CSRF, If-Match. API xóa hãng, tạo loại/hãng hiện có được tái sử dụng.
- Thêm hai trang và menu loại/hãng, dùng component DropX, hiển thị/lưu/xóa, phân trang và NotificationService. Chưa đối chiếu hoàn chỉnh với Blazor: thay đổi trạng thái loại, quy tắc/chi tiết hiển thị, thông báo lỗi, breadcrumb, tìm kiếm/lọc và browser còn phải kiểm tra; chưa xác minh API/SQL/concurrency/authorization thực tế.
- Backend build --no-restore OutDir tách biệt PASS 0 lỗi/cảnh báo. Next production build PASS, typecheck sau build PASS, lint PASS. Không thực hiện kiểm thử ghi database.
- File: backend/SangRental.Api/CatalogManagementEndpoints.cs, Program.cs; admin/sangrental-admin/components/catalog-management.tsx, app/(admin)/catalog/categories/page.tsx, app/(admin)/catalog/brands/page.tsx, config/navigation.ts, docs/PROJECT_STATUS.md. Không thêm package, migration hoặc schema.
- Tiếp theo: kiểm thử HTTP không SQL cho endpoint mới và authorization/CSRF; hoàn thiện chức năng loại/hãng và trạng thái, sau đó mẫu xe/giá/phụ thu, ảnh, công bố, fleet, bảo trì, voucher. Caddy chưa được kiểm tra thực tế; backend phiên thật và mọi kiểm thử ghi chờ xác nhận database test và phạm vi dữ liệu. Policy AdminAccess yêu cầu role Admin, khớp kiểm tra session Next hiện tại.

## Tiếp tục loại xe và hãng xe — 06/12/2026

- IMPLEMENTED — PENDING VERIFICATION theo xác nhận của người dùng. Đã đối chiếu Blazor: thêm chọn hoạt động khi tạo loại, đổi trạng thái loại qua API có If-Match, ẩn sửa hãng không hoạt động; bổ sung tìm kiếm và lọc qua API trước phân trang, breadcrumb và thông báo lỗi trùng mã, quyền, CSRF và concurrency. Sửa một số chữ tiếng Việt bị lỗi mã hóa. Chưa xác minh đầy đủ và không đánh dấu COMPLETED.
- Service hiện có tạo mã loại/hãng từ tên và từ chối mã trùng; frontend không tạo mã hoặc tự thêm hậu tố. Các quy tắc xóa, transaction và audit vẫn do service hiện có xử lý.
- Kiểm thử: build API --no-restore OutDir tách biệt PASS; Next production build PASS, typecheck sau build PASS, lint PASS. Chưa kiểm thử SQL, browser, API thật, phân quyền/CSRF/rowversion thực tế hoặc các bộ lọc với database. Chưa xác minh đầy đủ hành vi đối chiếu Blazor.
- File: CatalogManagementEndpoints.cs, components/catalog-management.tsx, components/layout/breadcrumb.tsx, config/navigation.ts, config/site.ts, các chuỗi giao diện logo/header/sidebar/dashboard/access-denied và checkpoint. Không thêm package, không sửa schema hay dữ liệu.
- Còn lại: kiểm thử API an toàn và browser; xác minh database test trước kiểm thử ghi; hoàn thiện mẫu xe với giá/phụ thu trong lúc thêm, ảnh, công bố, fleet, bảo trì, voucher và bảo mật HTTPS thực tế. Không đánh dấu hoàn tất trước khi kiểm thử.

## Mẫu xe, giá/phụ thu và ảnh — 06/12/2026

- IN_PROGRESS. API mới đọc mẫu và tùy chọn; tạo nháp có giá/phụ thu gọi CreateModelDraftWithPriceAsync; đăng ký endpoint sắp xếp hiện có và thêm endpoint đổi hiển thị qua service. Các endpoint giữ AdminAccess, CSRF, rowversion theo chức năng. Đã có trang danh sách/thứ tự/trạng thái và trang thêm mẫu với giá, phụ thu, ảnh, xác nhận duyệt; ảnh có upload, show/hide/primary/retire. Khi có lỗi sau tạo nháp chuyển đến quản lý ảnh, chưa có trang duyệt lại tương ứng.
- Chưa kiểm chứng tính tương đương toàn bộ Blazor, validation/form, API, upload, quyền, CSRF, concurrency, replay hoặc browser và SQL. Chưa triển khai trang công bố/duyệt lại, xe vật lý, bảo trì, voucher. Đừng dùng vận hành.
- Kiểm thử: build backend PASS 0 cảnh báo/lỗi; Next production build PASS, typecheck PASS; lint chạy lại sau chỉnh chú thích ảnh PASS không cảnh báo. Chưa build lại sau chỉnh chú thích. Không kiểm thử ghi DB, migration hay seed.
- File: CatalogManagementEndpoints.cs, Program.cs, components/model-list.tsx, model-create.tsx, model-images.tsx, app/(admin)/catalog/models/**, config/navigation.ts, components/layout/breadcrumb.tsx, checkpoint. Không thêm package.
- Tiếp theo: chạy lại lint/build sau chỉnh chú thích; xây dựng màn kiểm duyệt/công bố và phục hồi sau upload lỗi, rồi fleet/bảo trì/voucher. Kiểm thử backend/HTTPS/browser và database chỉ trong phạm vi được duyệt.

## Duyệt lại và sửa giá mẫu — 06/12/2026

- IN_PROGRESS. Đã thêm API đọc nội dung kiểm duyệt mẫu/loại; trang duyệt lại dùng API công bố hiện có và If-Match, có đường dẫn từ danh sách và trang ảnh. Sau lỗi upload/công bố có thể mở ảnh rồi duyệt lại mẫu đã lưu. Đã thêm API và trang xem lịch sử/sửa giá và phụ thu theo mẫu, gọi service hiện có; giá/phụ thu vẫn nhập tại bước thêm mẫu.
- Form tạo mẫu dùng khóa gửi và lưu mã yêu cầu, chữ ký tên/loại/hãng trong sessionStorage để thử lại trong cùng phiên nếu chưa nhận kết quả; backend dùng lại logic kiểm tra mẫu đã có. Chưa chứng minh idempotency khi mất session, nhiều tab, ảnh tải xong nhưng mất phản hồi hoặc concurrency. Không coi yêu cầu chống trùng là hoàn tất.
- Chưa hoàn thiện đối chiếu toàn bộ Blazor: editor nội dung rich text, trạng thái/hiển thị đầy đủ, phục hồi chi tiết từng ảnh, định dạng tiền, lịch sử giá đầy đủ; chưa kiểm thử SQL, API thật, browser, quyền, CSRF, rowversion và các lỗi một phần. Chưa chuyển fleet, bảo trì, voucher; không dùng vận hành.
- Kiểm thử thực tế: build API PASS 0 lỗi/cảnh báo; Next production build PASS, typecheck sau build PASS, lint PASS. Không ghi database, migration hoặc seed.
- File: CatalogManagementEndpoints.cs; components/publication-form.tsx, model-pricing.tsx, model-create.tsx, model-images.tsx, model-list.tsx, catalog-management.tsx; routes catalog tương ứng; checkpoint. Không thêm package.
- Tiếp theo: kiểm chứng và hoàn thiện phục hồi/chống trùng; triển khai fleet, bảo trì, voucher và đối chiếu Blazor; kiểm thử bảo mật và DB khi được duyệt môi trường.

## Đội xe, bảo trì và voucher — 06/12/2026

- IN_PROGRESS. Đã thêm trang kho xe/tạo xe, chi tiết xe, hồ sơ, biển số, lifecycle, lập lịch bảo trì, trang checklist/hoàn tất; tái sử dụng API và service có sẵn. Bổ sung API đọc chi tiết đợt bảo trì và checklist. Đã thêm API/trang voucher riêng, gọi SaveVoucherAsync và dùng If-Match khi sửa.
- Chưa hoàn thiện đối chiếu Blazor: phân trang lịch sử biển/bảo trì/checklist, giờ Việt Nam, chi tiết thông báo lỗi/validation, hiển thị và các trường hợp thao tác; chưa xác minh chính xác chức năng API/bảo mật, concurrency, idempotency, browser hoặc SQL. Chưa được đánh dấu hoàn thành. Không sử dụng vận hành.
- Build API PASS 0 lỗi/cảnh báo; sau chỉnh điều hướng, Next production build, typecheck và lint PASS. Không ghi DB, migration hoặc seed.
- File: backend/SangRental.Api/FleetReadEndpoints.cs, CatalogManagementEndpoints.cs, Program.cs; components/fleet-list.tsx, vehicle-detail.tsx, maintenance-detail.tsx, voucher-manager.tsx; routes fleet/vouchers, config/navigation.ts; checkpoint. Không thêm package.
- Tiếp theo: chạy lại build/typecheck/lint; hoàn thiện ba nhóm và đối chiếu, rồi rich text, tiền/lịch sử giá, hiển thị mẫu, phục hồi upload và idempotency; kiểm thử backend/browser/DB khi được phép.

## Tiếp tục chuyển đổi Admin — kiểm tra và trang chờ tích hợp

- Trạng thái: IN_PROGRESS. Đã bổ sung route và menu đơn đặt xe, xe đang thuê, khách hàng, yêu cầu liên hệ, bài viết và thông tin liên hệ; các trang chỉ thông báo chưa tích hợp, không có dữ liệu giả. Chưa chuyển đầy đủ bố cục minh họa của Blazor.
- Đã hiển thị thời điểm lịch sử biển số và lịch bảo trì theo Asia/Ho_Chi_Minh; chưa kiểm thử browser hoặc dữ liệu API thật. Viết hướng dẫn `admin/sangrental-admin/DEVELOPMENT.vi.md` cho API HTTPS, Next và Caddy; Caddy chưa có trong PATH nên chưa chạy/kiểm chứng proxy hoặc đăng nhập. Truy cập trực tiếp HTTP :3001/auth/csrf trả 404.
- Kiểm thử mới: Next production build PASS; typecheck sau build PASS; lint PASS. Không chạy backend build do không sửa backend. Browser, API thật, TLS, auth, authorization, CSRF, SQL, concurrency và idempotency NOT_RUN/BLOCKED; kiểm thử ghi chờ người dùng xác nhận database test và phạm vi. Không migration, seed hay ghi database.
- File: admin/sangrental-admin/app/(admin)/{orders,rentals,customers,inquiries,articles,contact-settings}/page.tsx; components/unavailable-feature.tsx, components/vehicle-detail.tsx, components/maintenance-detail.tsx, lib/vietnam-time.ts, config/navigation.ts, DEVELOPMENT.vi.md; docs/PROJECT_STATUS.md.
- Còn lại: cài/cấu hình và xác minh Caddy cùng backend HTTPS; đối chiếu đầy đủ chức năng Blazor, xử lý phân trang lịch sử/checklist, rich text, giá, upload, chống trùng và UI; chuyển bố cục các trang chờ, dashboard dữ liệu thật; kiểm thử bảo mật, browser và SQL trên môi trường được phép. Không đánh dấu hoàn thành và không dùng vận hành.

## Tiếp tục kiểm thử HTTPS và database — 06/12/2026

- IN_PROGRESS. Caddy 2.11.9 tại thư mục WinGet, CA local được tin cậy trong kho chứng chỉ người dùng Windows; API test, Next dev và Caddy chạy tại 7261, 3001, 7443. URL https://localhost:7443/account/login. API dùng `--test-database`, chưa ghi dữ liệu.
- `SangRentalTestDb` còn pending `20261205150036_InitialCreate`, `20261205173802_ModelSurchargePolicies`; schema GUID chưa tương thích. Đã lập `docs/review/ADMIN_NEXT_TEST_DATABASE_PROPOSAL.md`, chờ duyệt tạo database test riêng và áp Up; chưa tạo DB, chạy migration, seed hay ghi dữ liệu.
- Qua proxy HTTPS: CSRF 200, session 401, API danh mục 401, media không tồn tại 404, login 200, dashboard 307, demo calendar 404. curl Windows cần `--ssl-no-revoke` vì CA cục bộ không có dịch vụ thu hồi; vẫn kiểm tra chứng chỉ. Browser login/logout, cookie/session, 403, hết hạn, thu hồi, SQL, CRUD, concurrency, idempotency và upload chưa kiểm thử.
- Đã chuyển bố cục dashboard, đơn và xe đang thuê theo DropX; ghi rõ chưa tích hợp, vô hiệu thao tác và không dùng số liệu giả. Chưa xác minh browser hoặc chỉ số thực. Backend build PASS 0 lỗi/cảnh báo; Next production build, typecheck sau build, lint PASS. Không thêm package.
- File: ba trang `app/(admin)/{dashboard,orders,rentals}/page.tsx`, `DEVELOPMENT.vi.md`, đề xuất database, checkpoint. Còn các trang chờ và catalog/fleet/voucher cần đối chiếu, hoàn thiện và kiểm thử; chưa đủ điều kiện thay Blazor.

- Cập nhật: người dùng đã duyệt phương án database; đã xác minh tên chưa tồn tại, tạo `SangRentalAdminNextTest_20261206` trên `127.0.0.1:1436`, xác nhận trống, áp đúng hai migration Up và kiểm tra migration history có đúng hai bản. Không seed hoặc sửa database cũ. API hiện chạy trỏ riêng database mới qua biến môi trường tạm; chưa tạo tài khoản và chưa chạy kiểm thử ghi. Các test runner vẫn giới hạn `SangRentalTestDb` và chưa được điều chỉnh.

- Kiểm thử HTTP thực với tài khoản test được tạo bằng provisioning ứng dụng: PASS đăng nhập qua proxy HTTPS, từ chối login thiếu CSRF, cookie Secure/HttpOnly/path, session, đọc danh mục có quyền, logout, cookie sao chép bị thu hồi. Tài khoản test đã vô hiệu, audit được giữ. Chưa xác minh đăng nhập trên browser, SameSite, 403, hết hạn, dữ liệu CRUD, concurrency và idempotency; chưa có tài khoản hoạt động để người dùng đăng nhập.

## Tiếp tục môi trường và danh mục — 06/12/2026

- IN_PROGRESS. `--test-database`, provisioning test và các runner SQL trỏ cố định database `SangRentalAdminNextTest_20261206` trên local 1436; bỏ tự chạy migration trong Identity và ContentMedia runner. Backend đã build và chạy lại với cấu hình mới. Hướng dẫn tạo Admin bằng mật khẩu nhập trong terminal tương tác; chờ người dùng thực hiện, không lưu mật khẩu.
- Danh sách loại/hãng thêm sắp xếp theo tên hoặc mã qua API trước phân trang. SQL/API mới PASS 12 kiểm tra gồm tạo, mã tiếng Việt, tìm kiếm/lọc, sửa/xóa bản ghi test, quyền Staff và RowVersion cũ. Brand DELETE PASS 38; status SQL guard PASS. Kiểm thử status HTTP FAIL tại biểu mẫu Blazor SSR `Status form rendered` sau các kiểm tra API; chưa kết luận nguyên nhân hoặc nghiệm thu nhóm.
- Pricing SQL/SSR PASS 45, bao gồm giá, voucher, đồng thời và quyền; test fixture được giữ trong database mới. Build backend/test runner PASS, lint/typecheck Next PASS trước thay đổi trang chờ. Các trang khách, liên hệ, bài viết và cài đặt liên hệ có thêm bố cục biểu mẫu/danh sách vô hiệu, không có dữ liệu giả; chưa kiểm tra browser.
- File chính: LocalTestDatabaseConfiguration.cs, AdminProvisioningService.cs, AdminBootstrapCommand.cs, CatalogManagementEndpoints.cs, catalog-management.tsx, unavailable-feature.tsx, CatalogManagementTests.cs, các test runner và DEVELOPMENT.vi.md. Không thêm package, migration hoặc thay đổi schema; không sửa database cũ.
- Chưa có tài khoản development hoạt động; browser, responsive, SameSite, hết hạn, mẫu xe, ảnh và các nhóm khác vẫn cần kiểm thử/hoàn thiện. Không đánh dấu hoàn thành.

- Bổ sung: kiểm thử Chrome thực PASS đăng nhập sai, đăng nhập/đăng xuất, redirect, cookie SameSite Strict/Secure/HttpOnly, danh sách loại và giao diện đăng nhập mobile. Ban đầu FAIL do Node không tin cậy chứng chỉ API; khởi động lại Next với `NODE_USE_SYSTEM_CA=1` khắc phục, không tắt TLS. Test tự tạo/vô hiệu tài khoản riêng. Account `admin-dev` chưa có khi kiểm tra; người dùng sẽ nhập mật khẩu trong terminal.
- Kiểm thử media nội dung cục bộ PASS 19; không dùng Cloudflare R2. Test loại/hãng tăng lên 14 PASS gồm trùng mã. Thêm ô nhập VND cho tạo/sửa giá và định dạng lịch sử cùng thời điểm kết thúc; Chrome xác nhận 150.000,50 gửi 150000.50. Next production build, typecheck sau build và lint PASS; chưa kiểm thử luồng lưu giá trên browser hoặc giá trị biên. Session hết hạn, upload mẫu, concurrency/idempotency nhiều tab và các chức năng còn lại chưa nghiệm thu.

- Test session hết hạn PASS 3 với đồng hồ kiểm thử tiến 31 phút. CKEditor 49.1.0 là dependency hiện dùng ở Blazor; thử cài cho Next trực tuyến bị treo và chế độ offline FAIL ENOTCACHED với `@ckeditor/ckeditor5-editor-multi-root`. Không thay package/lock, chưa triển khai rich text; cần khôi phục quyền truy cập npm hoặc chuẩn bị dependency đầy đủ. Tiếp tục các phần độc lập, không đánh dấu hoàn thành.

- Cập nhật: npm ping thành công; cài `ckeditor5` 49.1.0 thành công khi đặt timeout/retry. Đã thêm editor cơ bản cho mô tả ở trang tạo mẫu, gửi HTML qua trường ẩn và kiểm tra độ dài; Chrome PASS nhập nội dung và đồng bộ trường gửi. Chưa có upload ảnh/video trong editor, chưa kiểm tra giữ nguyên nội dung cũ hoặc sanitization end-to-end; trang kiểm duyệt vẫn dùng textarea để bảo toàn nội dung. Không coi rich text hoàn tất. File: rich-text-editor.tsx, model-create.tsx, package.json/package-lock.json và browser test.

- Đã thêm phân trang phía client (10 mục/trang) cho lịch sử biển số, bảo trì và checklist; API vẫn trả toàn bộ dữ liệu, chưa kiểm thử browser hoặc tính mở rộng. Next production build/typecheck/lint PASS sau thay đổi. Test status HTTP cũ đã sửa đường dẫn tab setup và phân trang; giờ vượt qua các kiểm tra SSR trạng thái và tạo loại, nhưng FAIL HTTP 400 ở `model creation checkbox` do test vẫn gửi form tạo mẫu cũ tại `/catalog`; cần chuyển test theo luồng tạo/duyệt mới thay vì bỏ kiểm tra.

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

### Tiếp tục Admin Next.js — xác minh môi trường và nhóm 1

- Trạng thái: IN_PROGRESS. Mục tiêu: nghiệm thu lần lượt các nhóm Admin Next.js; nhóm loại/hãng đang kiểm tra, các nhóm sau chưa nghiệm thu.
- Đã đối chiếu kết nối SQL thực tế của tiến trình API 21452 qua sys.dm_exec_sessions: database `SangRentalAdminNextTest_20261206`. Cấu hình API dùng `--test-database`. UserManager chỉ đọc xác nhận `admin` active, role Admin, không bị khóa; người dùng xác nhận đăng nhập bằng `admin`.
- `--catalog-management-only` PASS 14 trên database test: tạo, mã trùng, tìm/lọc, sửa/xóa fixture test, từ chối Staff và RowVersion cũ. Runner tạo tài khoản riêng, vô hiệu riêng các tài khoản đó; không sửa `admin`. Không chạy lại `--status-isolated`.
- Còn lại nhóm 1: browser CRUD và validation, lọc/sắp xếp/phân trang, thông báo, CSRF/If-Match và đối chiếu Blazor; chưa tuyên bố hoàn thành. Nhóm 2–7 chưa nghiệm thu.
- Chưa thay code/package/schema; không restart dịch vụ. Bước tiếp theo: kiểm tra browser bằng dữ liệu/tài khoản test tách biệt và bổ sung kiểm thử còn thiếu; giữ nguyên dữ liệu/tài khoản người dùng.

- Cập nhật nhóm 1: mở rộng `tests/SangRental.Identity.Integration/CatalogManagementTests.cs` với thiếu If-Match cho loại/hãng, thiếu CSRF khi sửa loại, page/sort không hợp lệ, quyền Staff và RowVersion cũ cho hãng. Build test runner riêng trong `artifacts/catalog-verification` PASS 0 lỗi/cảnh báo; `--catalog-management-only` PASS 21 trên database test. Chạy trước đó đạt 19; bản cuối đạt 21. Không chạy `--status-isolated`, không thay code ứng dụng hoặc package.
- Chưa nghiệm thu: browser CRUD/tìm/lọc/sắp xếp/phân trang và đối chiếu Blazor, các ca lỗi còn lại; các nhóm 2–7 vẫn chưa hoàn thành. Tiếp tục bằng phiên thử nghiệm riêng, không ảnh hưởng phiên `admin`.
