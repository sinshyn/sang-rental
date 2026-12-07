# Kế hoạch Landing, Catalog, Inquiry và Booking

Ngày lập: **18/11/2026**. Tài liệu bàn giao cho model thực thi; **chưa triển khai**.

## 1. Cách hiểu yêu cầu và trạng thái sẵn sàng

Chủ dự án muốn website khách có landing theo Stitch, danh sách/lọc xe máy và ô tô, chi tiết mẫu xe, ảnh và nội dung đã duyệt từ catalog SQL Server thật. Card và trang chi tiết có hai hành động khác nhau: **Liên hệ** gửi yêu cầu tư vấn; **Đặt ngay** đi vào báo giá/checkout/hold/thanh toán.

Trong phiên lập kế hoạch, chủ dự án đã xác nhận mở rộng phạm vi:

1. Cho phép **luồng duyệt/xuất bản tối thiểu** để có dữ liệu công khai; giao diện quản trị catalog đầy đủ vẫn làm sau.
2. Thêm **inquiry và booking thực sự**, không chỉ hiển thị hai nút bị vô hiệu hóa.
3. Mục tiêu nghiệm thu cuối là **vận hành thu tiền thật**; phải chốt giá/phí và xác minh SePay trước nghiệm thu.

Đây là ngoại lệ phạm vi mới, hẹp, đối với quyết định hoãn ngày 18/11 trong TASK_BOARD. Không diễn giải thành cho phép triển khai toàn bộ catalog CRUD, quản lý thông số/bản dịch đa ngôn ngữ hoặc tất cả các mục hoãn.

**Trạng thái:** sẵn sàng triển khai từng lát catalog/publication tối thiểu và inquiry theo hợp đồng đề xuất dưới đây sau khi kiểm baseline. **Chưa sẵn sàng thực thi trọn luồng tính tiền hoặc mở thu tiền thật**: còn G-PRICE, G-PROVIDER, G-MONEY, G-OPS, G-PRIVACY và G-LIVE ở mục 4. Không tự lấp các quyết định này bằng số liệu trong Stitch hoặc dữ liệu test.

Không thể đồng thời hứa hoàn thành toàn bộ chỉ bằng sửa frontend và giữ nguyên mọi service Fleet: booking thật cần schema mới, khóa lịch và phối hợp các thao tác bảo trì/ngừng xe/đổi mẫu đang có. Các thay đổi bắt buộc này được tách thành các lát riêng có hồi quy.

## 2. Căn cứ đã đọc và baseline

- HEAD: `63d54df85dd37d75ca4b5da51e5a97b57d0f1ccd`.
- Working tree trước khi tạo kế hoạch: modified `docs/decisions/DECISIONS.md`, `docs/planning/PROGRESS_LOG.md`, `docs/planning/TASK_BOARD.md`; untracked `docs/planning/AI-Plan/`, `docs/promt/`. Các thay đổi này có sẵn, không thuộc implementation tương lai để tự revert.
- Đã đọc AGENTS gốc, `frontend/AGENTS.md`; ba tài liệu v2.7/UIUX và desktop/mobile HTML trong `docs/important/` (không nằm trực tiếp tại docs/). Không thấy nguồn Word trong inventory đã kiểm; dùng nguồn v2.7, không tuyên bố đã đọc Word.
- Quyết định/tiến độ: TASK_BOARD, DECISIONS, OPEN_QUESTIONS, PROGRESS_LOG, PROJECT_RULES, ARCHITECTURE, REQUIREMENTS, DESIGN_SYSTEM, UIUX_V27_ADDENDUM, API_CONTRACTS, SECURITY_PRIVACY, TEST_MATRIX, hướng dẫn TESTING_IDENTITY_CATALOG/DEPLOYMENT và Changes ảnh 13/11.
- Roadmap có sẵn: `docs/planning/AI-Plan/list-todo.md` là tài liệu planning, không phải phê duyệt implementation. Mục ghi chưa biết 7 nhóm hoãn được giải quyết bằng TASK_BOARD và xác nhận trực tiếp trong phiên này. Không sửa file roadmap có sẵn trong phiên lập kế hoạch.
- Đã xem mã nguồn frontend, Api Program/AdminEndpoints/exception handler, Domain CatalogFleet, Setup/Command/lifecycle/profile, media endpoints/image service/storage, DbContext/configuration, DI, test runners, scripts và CI liên quan.
- Công cụ tìm thấy trong PATH: Git, rg, .NET, Node, npm. Không chạy restore/build/test, không đọc secret hoặc truy vấn database trong phiên lập kế hoạch. Trạng thái runtime/dữ liệu thực chưa xác minh.
- Frontend khai báo Next 16.4.5, React 19.3.1, TS 5.9.3, Tailwind 4.3.5. Đã đối chiếu tài liệu Next cài tại `frontend/node_modules/next/dist/docs/`: fetching-data, page, fetch và image. `params/searchParams` là Promise; fetch chỉ rõ no-store; ảnh đã encode có thể dùng Image unoptimized. Khi code phải đọc lại hướng dẫn đúng API sẽ dùng, không dựa vào Next phiên bản khác.

### 2.1. Hiện trạng đối chiếu code

| Vị trí thực tế | Hành vi hiện có / giới hạn |
|---|---|
| `frontend/src/app/page.tsx` / `Home()` | Chỉ hero preview và 6 category tĩnh; chưa fetch API, nút đặt bị disable |
| `layout.tsx` / `RootLayout`, SiteHeader, SiteFooter | VI, system font, noindex; header liên kết anchor; chưa danh sách/chi tiết/checkout |
| `frontend/.env.example` | Có API_BASE_URL server-side; chưa dùng vào catalog |
| `AdminEndpoints.MapAdminEndpoints` | Các GET/POST catalog nội bộ yêu cầu Admin; không được mở anonymous nhóm này |
| `CatalogFleetSetupService.CreateCategoryAsync` | Tạo category và bản VI Draft; chưa Reviewed/Published |
| `CreateModelAsync` | Tạo model Draft; **không tạo VehicleModelTranslation** |
| `CatalogFleetCommandService.PublishModelAsync` | Có guard model/category/brand, VI Reviewed đúng revision, ảnh approved có source/rights; spec tồn tại phải Verified; chưa HTTP/UI publication |
| `InTransactionAsync` cùng class | Chấp nhận ambient transaction; nếu chưa có thì mở Serializable và commit. Có thể tái dùng cho publication nhưng phải khóa/version ở service mới, không gọi thẳng làm public mutation |
| `CatalogMediaEndpoints.MapCatalogMediaEndpoints` | API và Admin dùng chung adapter; preview chỉ Admin; public GET `/media/catalog/{imageId}/{fileName}` kiểm trạng thái model/category/brand và quyền ảnh |
| `CatalogImageService.UploadAsync/ChangeAsync` | Metadata/audit SQL, ảnh GUID v7 mới; approve/primary/hide/retire, lock theo model và rowversion |
| `SangRentalDbContext` / `CatalogFleetModelConfiguration.Configure` | Catalog/Fleet + Identity; guard append-only history; chưa Booking/Inquiry/Pricing/Payment/Outbox |
| `ScheduleMaintenanceAsync`, `CompleteMaintenanceAsync` | Serializable + lock `SangRental:Maintenance:Vehicle:{id}`; chưa biết hold/allocation tương lai |
| Lifecycle/Profile services | Activate/retire/restore, profile/model, registration đã có guards/version; cần phối hợp inventory khi thêm booking |
| `ApiExceptionHandler.TryHandleAsync` | Validation 400, auth 403, concurrency 412/428, DB 503, business 409; không đưa SQL/stack trace ra ngoài |
| `scripts/smoke.mjs` | 18 ca lịch sử; SQL cố tình rỗng; frontend assertion còn gắn câu preview cũ; script sinh artifacts và khởi động host |
| Integration runner | Console executable, không phải xUnit; Main có media-only. Full runner migrate/ghi **SangRentalTestDb** được allowlist, có TestServer API/Admin và fixture SQL |

Code callers hiện tại: API và các SSR POST Admin gọi Setup/Command/Image services; frontend chưa gọi chúng. PublishModelAsync được guard runner kiểm, chưa là chức năng publication dùng bởi người quản trị. Không tìm thấy module inquiry/quote/hold/booking/payment trong code nghiệp vụ; các tên trong đặc tả là định hướng.

Kết quả 13/11 được nhật ký ghi: 33 media, 246 integration, 36 guards, 15 JS, 18 smoke PASS; không phải bằng chứng chạy mới. Database Development được ghi nhận 16 bảng Catalog và 2 migrations, Identity chỉ test DB; phải kiểm lại trước implementation, không tự migrate Development.

## 3. Phạm vi, giả định và phương án

### 3.1. Phạm vi xác nhận

- Landing responsive theo cấu trúc/thẩm mỹ Stitch; danh sách/lọc, chi tiết model; dữ liệu backend thật.
- Duyệt nội dung **tiếng Việt tối thiểu** cho category/model và publish; không mở bộ quản lý dịch.
- Liên hệ ghi inquiry thật, quản trị tiếp nhận; không hold/thu tiền.
- Đặt ngay mở checkout đúng model, quote server, hold model 15 phút, payment verified + allocation rồi mới Confirmed; có màn hình quản trị đơn/đối soát tối thiểu để vận hành.
- Sandbox/test trước, mục tiêu live có điều kiện; không có quyền triển khai production trong nhiệm vụ lập kế hoạch này.

### 3.2. Giả định thiết kế đề xuất, chưa phải chính sách được duyệt

- UI VI trước; routes `/`, `/xe`, `/thue-xe-may`, `/thue-o-to`, `/xe/[code]`. Dùng Code unique sẵn có để không phụ thuộc workflow sửa slug; không tạo thêm slug/index. Đổi route nếu repo đã thay trước implementation phải ghi lý do và cập nhật links/tests đồng bộ.
- Bộ lọc đầu: family, categoryCode, brandCode, q theo tên VI/commercialName. Không suy loại xe từ tên hoặc hard-code category IDs. Thêm giá/ngày khả dụng sau khi pricing/inventory đạt gate, không hiển thị filter giả.
- Không yêu cầu đăng ký tài khoản khách. Checkout dùng guest session riêng có quyền tối thiểu; không tái dùng cookie Admin.
- Public text là plain text đã duyệt, không render HTML tùy ý; chưa thêm CMS rich text/sanitizer.
- Không thêm package frontend cho filter/form đơn giản; tái dùng Tailwind/Button/Font Awesome/SweetAlert2. C# dùng validation hiện có hoặc validation tường minh, không mặc nhiên thêm FluentValidation/AutoMapper/JWT.
- Thông số kỹ thuật chưa có workflow xác minh đầy đủ: **không hiển thị bảng thông số/điểm phù hợp** trong lát đầu; không lấy nội dung marketing làm bằng chứng ABS/cc/ghế. Nếu cần thêm phải đề xuất riêng.

### 3.3. So sánh phương án

| Phương án | Đánh giá |
|---|---|
| Copy Stitch với data hard-code | Ít file nhưng sai yêu cầu catalog thật, chứa giá/review/cam kết không được duyệt; loại |
| Frontend gọi API Admin bằng cookie/tài khoản ngầm | Lộ biên quản trị và credentials/quyền; loại |
| Làm toàn bộ CMS/catalog CRUD/i18n trước | Phạm vi quá rộng, trái phần hoãn; chưa chọn |
| **API public DTO đọc riêng + publication tối thiểu + Next server rendering; inquiry/booking chia lát** | **Chọn**: tái dùng EF/media/auth/UI hiện có, không mở quyền Admin. Schema chỉ thêm ở lát inquiry/booking thực sự cần |

Mục tiêu ít thay đổi được áp dụng theo từng lát. Catalog thuần đọc không cần schema. Inquiry/booking thật không thể đạt yêu cầu bằng frontend-only hoặc không đổi schema.

### 3.4. Ngoài phạm vi và phần hoãn còn giữ

- Không chọn ngôn ngữ toàn website; không Translation API/cache/override đa ngôn ngữ. VI dùng trong publication tối thiểu là ngoại lệ được duyệt.
- Không trang tra cứu đơn công khai theo mã/điện thoại. Trạng thái **checkout hiện hành có xác thực guest** và xác nhận giao dịch bắt buộc để khách biết kết quả; không biến thành công cụ dò đơn.
- Không đầy đủ sửa/ẩn/retire catalog UI; publication một chiều tối thiểu cho Draft, không tái xuất bản/chỉnh mẫu đã Published trong lát này. Quy trình thu hồi khẩn trước live phải được duyệt theo G-MONEY/G-LIVE, không tự bypass DB.
- Không quản lý thông số và bản dịch đầy đủ; không gia hạn/thay xe/quá hạn/sự cố; không ledger adjustment/dispute/refund tự động; không offline sync.
- Không module giao/nhận giấy tờ/chữ ký/OTP trong đợt này. Booking chưa upload giấy tờ được phép theo đặc tả, nhưng không bổ sung chức năng bàn giao bỏ qua kiểm tra.
- Không full CMS, blog, Maps/review integration, dashboard doanh thu, nhân sự/MFA mới. Các gate bảo mật live vẫn phải đạt theo rủi ro thực tế.
- Không tự đổi OPEN/CR, chạy migration Development/live, commit/push/deploy hoặc cài package trong phiên lập kế hoạch.

## 4. Các cổng quyết định trước phần phụ thuộc

| Gate | Cần chủ trì xác nhận / bằng chứng | Chặn phần nào; phần độc lập vẫn làm |
|---|---|---|
| G-PRICE | Đơn vị tính thuê, phần ngày lẻ/tối thiểu, múi giờ, thứ tự giảm 3/7/15/30 + online, làm tròn VND, phí giao/trả và thuế nếu áp dụng; giá/phí và % trả trước thực cho từng mẫu; buffer theo family | Chặn quote có tiền và booking live. Cho phép catalog, publication, inquiry và schema draft để review |
| G-PROVIDER | Tài khoản/ngân hàng, phương án SePay thực được hỗ trợ, cơ chế xác thực webhook, định danh giao dịch, đối soát, chi phí, HTTPS domain; thử chuyển nhỏ và đối chiếu ngân hàng thật | Chặn adapter live; không tự bịa HMAC/header/khả năng hoàn tiền của provider. OPEN-01 giữ nguyên |
| G-MONEY | Quy trình được duyệt cho đơn hủy, quá hold, paid-but-no-inventory, tiền sai/thừa/thiếu; người chịu trách nhiệm, bằng chứng, chính sách hoàn/cancellation và kênh hỗ trợ | Chặn thu tiền thật nếu chưa có quy trình xử lý tiền thủ công hợp lệ. Hoãn UI refund không đồng nghĩa bỏ nghĩa vụ xử lý tiền. OPEN-05/CR-04 chưa tự đóng |
| G-OPS | Nguồn/quyền ảnh hero/logo/xe, nội dung VI, hotline/Zalo/địa chỉ thật nếu hiển thị; địa điểm nhận/trả và điều khoản đặt xe đã duyệt | Chặn công bố claim/kênh liên hệ/chính sách chưa xác minh; vẫn dựng layout trung tính/catalog hợp lệ |
| G-PRIVACY | Thông báo và căn cứ thu tên/điện thoại/email/note khách, quyền truy cập và retention contact; không đánh đồng retention này với giấy tờ OPEN-07 | Chặn thu dữ liệu khách thật; test bằng dữ liệu giả. Không mở upload CCCD/GPLX |
| G-NOTIFY | Brevo sender/domain, template được duyệt, credentials ngoài repo, xử lý lỗi/retry; thông báo Admin inquiry/booking qua outbox | Chặn nghiệm thu email thật; không chặn commit inquiry hoặc tính đúng payment |
| G-LIVE | UAT có chứng cứ, TLS/proxy/secrets/keyring/SQL ít quyền, backup-restore, giám sát/reconciliation, rollout/rollback; quyền tài chính và bảo vệ tài khoản phù hợp | Chặn go-live; cần phê duyệt riêng thao tác migration/deploy, không suy từ phê duyệt kế hoạch |

**Không có giá trị mặc định tài chính được duyệt trong kế hoạch.** Các giá mẫu, mức giảm, phụ phí, cam kết và tài khoản trong Stitch không dùng làm cấu hình thật. Chưa đủ nội dung G-PRICE thì dừng bước S08 tính tiền, tiếp tục các lát không phụ thuộc. Không yêu cầu lại quyết định Identity/SQL/cookie đã duyệt.

## 5. Tiêu chí nghiệm thu và truy vết

| AC | Kết quả quan sát được | Bước / kiểm chứng |
|---|---|---|
| AC-01 | Landing có header/nav, hero, bộ chọn family/danh mục, catalog, CTA và footer theo Stitch; không copy thông tin giả | S04–S06; V01/V02 |
| AC-02 | `/xe`, hai trang family và detail tải qua HTTP từ API/SQL thật; không fallback xe mock khi API lỗi | S03–S06; T01/T07, V03 |
| AC-03 | Chỉ model/category Active+Published, brand Active, VI Reviewed đúng revision và ảnh hợp lệ được trả public | S02–S03; T01–T04 |
| AC-04 | Publication tối thiểu chỉ Admin, HTTPS/CSRF/version/reason/approve rõ ràng; lưu audit cùng transaction; Staff/Manager không tự publish qua route mới | S02; T05/T06 |
| AC-05 | Lọc family/category/brand/q, kết hợp, xóa lọc, phân trang, URL reload/back hoạt động; không lẫn family | S03/S05; T07/T08, V03 |
| AC-06 | Detail đúng model; Draft/Hidden/Retired/không có → 404; không lộ biển/VIN/asset/actor/storage key | S03/S06; T02/T04/T09 |
| AC-07 | Ảnh qua `/media/catalog/...`, preview/private không public; ảnh hỏng có fallback; cache catalog khác cache ảnh | S03/S06; T03/T10, V04 |
| AC-08 | Mobile 360/390/768 và desktop 1280/1440 không tràn ngang; menu/filter/gallery thao tác bàn phím, focus/label/contrast rõ | S04–S06/S15; V01/V02/V04 |
| AC-09 | Empty khác network/DB error; loading/retry hữu hạn; không lộ stack/secret; metadata và 404 đúng; noindex cho môi trường chưa phát hành | S03–S06; T09/T11, V05 |
| AC-10 | Liên hệ mang model đã chọn, validation server+inline; inquiry được lưu và Admin nhận thông báo; không tạo hold/payment | S07/S12; T12/T13, V06 |
| AC-11 | Đặt ngay chuyển checkout đúng model; giá chỉ từ quote server với policy version/snapshot; không tin total client | S08/S10; T14/T15, V07 |
| AC-12 | Hold 15 phút theo model, không vượt sức chứa/trùng buffer/bảo trì; hết hạn giải phóng; replay không nhân đôi | S09/S10; T16–T19 |
| AC-13 | Chỉ Confirmed khi required payment verified + allocation commit; redirect/ảnh/hold hết hạn không confirm | S11/S13; T20–T23, V08 |
| AC-14 | Admin thấy inquiry, booking, trạng thái tiền/đối soát và xe gán; cash chỉ quản lý/Admin đúng quyền; cookie/CSRF/revocation giữ đúng | S12; T13/T24 |
| AC-15 | Lặp submit/webhook/poll/outbox và restart không nhân đôi tiền/đơn/email logic; audit/financial snapshot bất biến | S10–S13; T18/T21/T25 |
| AC-16 | Tiếp tục giữ 7 nhóm hoãn trừ ngoại lệ được xác nhận; không tự triển khai tra cứu công khai/refund tự động | S01/S15; review diff và V09 |
| AC-17 | Fleet/media/Identity hiện có không hồi quy; booking và Fleet dùng protocol khóa phối hợp | S09/S14; T19/T26 + bộ tests cũ |
| AC-18 | Hợp đồng và tests giá đã được chủ dự án duyệt; không có rate/fee/rounding tự đặt | S08; bảng ca số học được duyệt và T14 |
| AC-19 | Xác minh SePay live, xử lý tiền bất thường, bảo mật/vận hành và quyền publish dữ liệu thật đều đạt trước go-live | S13–S15; G-* và UAT có bằng chứng |

Không đánh dấu toàn tác vụ DONE nếu mới đạt AC catalog hoặc chỉ sandbox. Có thể bàn giao từng lát với danh sách AC đạt/chưa đạt.

## 6. Kiến trúc và hợp đồng đề xuất

**Tất cả tên file/class/hàm/route “mới” ở phần dưới là đề xuất, chưa có trong repository.** Trước code, model thực thi phải ghi contract hiện hành vào API_CONTRACTS, ghi migration/schema proposal cho phần thêm bảng, không giả mô tả này là API đã chạy.

### 6.1. Public catalog và publication tối thiểu

Luồng mới: Browser → Next Server Component → fixed API_BASE_URL → PublicCatalogEndpoints → IPublicCatalogQueryService → SQL projection DTO. Ảnh browser tải public media origin đã cấu hình; không chuyển cookie Admin tới API public.

| HTTP mới | Request / response / guard |
|---|---|
| GET `/api/catalog/facets` | Anonymous; family tùy chọn `Motorcycle|Car`; categories và brands **có model public** để không lộ danh mục nháp; items code/name |
| GET `/api/catalog/models` | family/categoryCode/brandCode/q/page; featured tùy chọn true/false; page mặc định 1, 1..100000, pageSize cố định 12; lấy 13 xác định hasNext; sort DisplayOrder rồi Id; DTO dưới |
| GET `/api/catalog/models/{code}` | Code regex hiện có; 200 detail hoặc 404 với mã catalog.model_not_found, không phân biệt nháp/không tồn tại |
| POST `/api/admin/catalog/categories/{id}/publication` | Admin, HTTPS/CSRF, If-Match category; reason, confirmApproval, nội dung VI; chỉ Draft→Published |
| POST `/api/admin/catalog/models/{id}/publication` | Admin, HTTPS/CSRF, If-Match model; reason, confirmApproval, nội dung VI; chỉ Draft→Published; parent phải public, ảnh đã duyệt; giữ PublishModelAsync guard |

Filter validation: code đúng regex `^[a-z0-9][a-z0-9_-]{0,63}$`, q trim tối đa 100, page nguyên dương; giá trị/repeated param sai trả 400 request.invalid. Không raw SQL ghép chuỗi; dùng Contains parameterized, không để `%`/`_` biến thành wildcard không chủ định. Tìm theo collation hiện hành, chưa hứa tìm không dấu. Code lọc hợp lệ nhưng không có match trả 200 items rỗng; URL family không khớp category không tự nhảy family. Query lạ không thành option đặc quyền includeDraft. Không giá/minPrice/date filter cho đến S08–S09.

DTO card: `{code,displayName,summary?,family,category:{code,name},brand:{code,name},isFeatured,primaryImage:{imageId,contentPath,mediaType,width,height,altText}}`. Detail thêm description và `images[]`; max 20 ảnh, sort primary trước rồi DisplayOrder/Id. Các ID SQL bigint công khai nếu cần biểu diễn thành chuỗi trong TS/JSON để không mất chính xác >2^53. Card route dùng code, không chọn xe vật lý. Không expose entity, rowversion public, VIN, plate, assetCode, audit, source/rights references, storageKey, hash private, raw HTML.

Giá/availability không có trong DTO catalog lát đầu; sau S08 thêm quote server cho lựa chọn thời gian cụ thể, không biến giá mẫu thành base rate không có hiệu lực. Featured không đồng nghĩa “được yêu thích nhất” hoặc rating thật. Không có featured thì section featured được ẩn hoặc đổi thành “Khám phá các mẫu xe” dùng list public rõ ràng, không tự sửa flag DB.

Query public dùng AsNoTracking, filter tại SQL trước projection/pagination. Predicate dùng chung cho list/detail/facets; yêu cầu VI model Reviewed+SourceRevision==ContentRevision, category VI Reviewed+đúng revision, tên không rỗng; tối thiểu một ảnh đủ đúng gate public media hiện có. Không bắt buộc có spec; không trả spec trong lát đầu. Model translation đã duyệt là nguồn tên/mô tả, không fallback commercialName chưa duyệt khi thiếu translation.

Public ảnh: không sửa gate hoặc chính sách immutable đang có. Không yêu cầu image translation Reviewed để ảnh được đọc vì gate hiện tại duyệt ở image; nếu alt/caption chưa được duyệt thì **không trả caption/raw alt nháp**, dùng tên model VI đã duyệt làm alt trung tính. Không dùng storage key từ browser. Primary không hợp lệ thì chọn ảnh hợp lệ đầu; không ảnh hợp lệ thì model không vào catalog public.

Publication tối thiểu:
- Một màn Admin `/catalog/publication` với hai form chọn category/model ID, load rowversion và nội dung hiện có, preview plain text; explicit checkbox duyệt nội dung VI và reason. Dùng request SSR mới, không principal circuit cũ.
- Category VI name max160, description max2000; model displayName max200, summary/description/SEO theo max length thực trong EF configuration (đọc trước code); code và slug dùng code sẵn có, không cho đổi. Không thêm nhập thông số hoặc ngôn ngữ khác.
- Trong Serializable transaction, khóa publication theo parent→model; khóa ảnh cùng resource `SangRental:CatalogImages:{modelId}` khi đọc điều kiện ảnh. Reload/version check trước thay đổi; server tự set actor/time/revision Reviewed, PublishedAt/By. Không nhận trạng thái/actor/timestamp/revision tùy ý từ client.
- Category/model đang Published/Hidden/Retired từ chối mutation này (409); stale 412, thiếu version 428. Với model có VI draft sẵn có thì update và approve trong cùng transaction; bump content revision khi nội dung đổi và đặt SourceRevision tương ứng, bump rowversion model/category để stale form không ghi đè. Một approval không tách audit khỏi transaction. Tái dùng PublishModelAsync sau approval VI trong ambient transaction; không gọi service với version tùy chọn bỏ trống từ endpoint.
- Ảnh thiếu quyền hoặc spec tồn tại nhưng chưa Verified: không xóa spec/ép Verified để publish, báo lỗi và đưa nội dung đó vào danh sách cần xử lý/duyệt phạm vi riêng. Không phát minh chức năng spec management.

GET catalog JSON: `Cache-Control: no-store`; Next fetch `cache:'no-store'`, không ISR/force-cache/use cache giữ catalog cũ. List/detail phải đọc predicate mới mỗi request. Media vẫn immutable+ETag; ảnh đã công khai có thể còn ở cache sau hide, không hứa thu hồi tuyệt đối. Race thay trạng thái giữa các GET có thể khiến ảnh 404; fallback UI, không tự bypass gate. Nếu projection cần nhiều query, dùng một statement hoặc snapshot nhất quán được xác minh; không ghép bước đọc riêng làm lộ row đã ẩn trong cùng response.

### 6.2. Next UI, hình ảnh và Stitch

- `API_BASE_URL` chỉ server, không nhận từ query; adapter URL allowlist theo config, timeout hữu hạn, redirect upstream không theo sang host tùy ý, không forward cookies/header auth. Bọc kết quả thành kiểu success/empty/unavailable/invalid/notFound; kiểm runtime DTO tối thiểu, không chỉ TS cast.
- Thêm cấu hình server `CATALOG_MEDIA_BASE_URL` là origin public mà browser truy cập được, không secret. Chỉ ghép contentPath đúng `/media/catalog/{id}/{guid-file}` vào origin cho phép; không dùng `new URL()` mù với `//evil` hoặc absolute URL từ payload. Dev cho localhost HTTP, môi trường thật HTTPS; API server URL nội bộ không gửi ra browser.
- Dùng Next Image với dimensions từ DTO, `unoptimized` cho ảnh catalog đã encode và immutable; explicit image origin/path nếu config yêu cầu, không remote wildcard; lazy-load dưới fold. Chưa resize/re-encode pipeline cũ. Không thêm optimizer proxy có cache vượt gate public. Hero chỉ ảnh local có nguồn/quyền được duyệt; nếu chưa có dùng nền CSS Coastal, không tải ảnh Google Stitch làm asset thật.
- Header navigation tới route đang có, mobile menu đóng bằng Escape/trả focus, aria-expanded. Không tạo href="#" hoặc link tới trang chưa xây. Giữ main-content skip link trên mọi page.
- Search/filter là GET URL, label rõ; mỗi page family khóa family tương ứng, đổi filter về page1; phân trang giữ query. Không lấy dữ liệu tất cả về browser rồi lọc bỏ qua SQL.
- Detail dùng gallery ảnh public, tên/mô tả/category/brand; breadcrumb, CTA model code, link quay về danh sách giữ filter khi phù hợp. 404 dùng notFound; upstream 503/timeout không biến thành 404 hoặc empty.
- Metadata tên/mô tả theo text đã duyệt; không Offer/AggregateRating giả, không JSON-LD giá chưa có. Giữ noindex đến gate phát hành; trang lỗi/checkout/session luôn noindex/no-store. Không HTML injection trong description/SEO.

| Khối Stitch | Cách thực hiện trong phạm vi này |
|---|---|
| Header, hero, surface coastal, cards, footer | Tái tạo responsive trong JSX/Tailwind; giữ tokens Ocean/Turquoise/Sand/Navy/Ivory và font system; không copy script/CDN Material Symbols |
| Hero lead form, thanh tìm kiếm | Form inquiry sau S07; bộ chọn family/category trước; date/location/quote chỉ enable sau S08–S10. Không label “Tìm xe có sẵn” nếu chỉ lọc catalog |
| 6 nhóm xe / featured | Nhóm từ category dữ liệu thật; không hứa đủ 6 nếu chưa duyệt; không bịa giá/đời xe/số lượng |
| Service claims, phụ kiện, ưu đãi, FAQ, liên hệ | Chỉ nội dung do G-OPS/G-PRICE duyệt; không giữ số 42 xe, 15.000 khách, 15 phút, 24/7, free giao/huỷ hoặc giá mẫu |
| Review/Maps/blog/travel guide | Không copy review/địa chỉ/rating từ Stitch; chưa tích hợp CMS/Maps/blog. Ẩn phần chưa có dữ liệu, không dựng card giả hoặc broken link |
| Bottom contact / desktop floating | Gọi/Zalo chỉ có link khi thông tin thật đã duyệt; chưa có thì bỏ kênh đó. CTA đặt đi checkout/model selector khi đã sẵn sàng, không giả nhận yêu cầu |

### 6.3. Inquiry thật, outbox và quyền khách

Mới: Inquiry gồm ID nội bộ, public reference ngẫu nhiên, modelId (optional cho form tổng), tên, một kênh liên hệ cần thiết, note bounded, trạng thái New/Contacted/Closed, UTC, rowversion; không lưu giấy tờ. Không public list/query theo điện thoại. Model cụ thể phải đủ public tại lúc gửi; lưu snapshot tên model để Admin đọc lịch sử nếu model bị ẩn sau đó.

POST `/api/inquiries`: JSON modelCode?, name, phone/email theo schema tối thiểu đã duyệt, note?; client không truyền status/actor/price. Name 1..160, note <=1000, ít nhất một contact hợp lệ sau trim; không tự ép mọi số quốc tế về VN. Rate limit/body limit, Origin/CSRF đúng adapter, Idempotency-Key. Tạo Inquiry + audit hệ thống + notification outbox cùng transaction; trả 201 reference và lời xác nhận đã nhận tư vấn, **không** nói giữ xe thành công. Thử lại cùng key/payload trả cùng kết quả; key khác payload 409; lỗi không log PII.

Guest session API không dùng cookie Admin: token ngẫu nhiên ít nhất 256-bit, DB chỉ hash, scope inquiry/checkout thuộc session, TTL kỹ thuật có cấu hình. Next giữ token trong HttpOnly Secure SameSite cookie, không localStorage/URL; mutation qua Next BFF allowlist route, kiểm Origin và CSRF token theo session, chống request cross-site. API dùng guest credential riêng, không tin header actor từ client. Không proxy toàn bộ `/api/*` hay forward cookie browser sang API Admin. Khóa hợp đồng session/expiry/multiple tabs ở S01 trước code.

Outbox lưu event/template reference, correlation và trạng thái Pending/Sent/Retry/DeadLetter, không dữ liệu nhạy cảm dư thừa; Admin có thông báo bền vững/inbox inquiry. Brevo thực qua worker và secrets ngoài Git; retry backoff, lease chống hai worker gửi cùng logical event, chấp nhận provider delivery có thể at-least-once và dùng dedup khi thực tế hỗ trợ. Không tuyên bố exactly-once email nếu provider không bảo đảm.

### 6.4. Giá, hold, booking và inventory

Các aggregate/bảng mới cần schema proposal và migration review, chưa có trong code: PricingPolicyVersion/DiscountRule/DeliveryZone; Quote; BookingHold; Booking; BookingPriceSnapshot; HoldCapacityReservation; VehicleAllocation; GuestSession; RequestIdempotency; PaymentObligation/Transaction/Reconciliation; NotificationOutbox; BusinessAuditEvent. Có thể giảm/tách bảng nếu chứng minh cùng invariant; không tái dùng CatalogFleetAuditEvent cho tiền/PII một cách gượng ép. Kiểu tiền decimal chính xác, UTC, FK/index/unique/rowversion/check constraints và retention được ghi rõ trước migration.

Hợp đồng **mới đề xuất**, cần khóa DTO đầy đủ tại S01/S08:

| Endpoint | Hành vi / guard |
|---|---|
| POST `/api/quotes` | modelCode, pickup/return UTC, location IDs; server tính từ policy đã duyệt; trả quoteId/version, line items/discount/fees/total/requiredOnline/remaining, expiresAt. Không nhận amount tin cậy |
| POST `/api/booking-holds` | Guest + CSRF ở BFF, Idempotency-Key; quoteId/contact/termsVersion; kiểm quote và inventory dưới khóa; hold 15 phút bằng clock server, tạo PendingPayment và snapshot. Trả bookingRef/holdExpiresAt/amount; không trả plate |
| GET `/api/checkout/{reference}` | Chỉ guest sở hữu; trả trạng thái checkout tối thiểu, số tiền và hướng dẫn payment đã xác minh; không dò đơn bằng reference đơn thuần |
| POST `/api/checkout/{reference}/cancel` | Guest sở hữu, idempotency và version; trước giao giải phóng giữ/phân bổ độc lập với hoàn tiền; nếu đã trả tiền ghi case xử lý thủ công đã duyệt, không giả refund |
| POST `/api/payments/webhooks/sepay` | Provider-authenticated, không cookie/CSRF browser; xác thực đúng tài liệu provider thực đã kiểm tại S13; durable receipt, dedup và reconcile |
| GET `/api/admin/inquiries`, `/api/admin/bookings`, `/api/admin/payments/reconciliations` | Admin tối thiểu; phân trang/DTO no-store; không log/raw expose contact vượt nhu cầu |
| POST `/api/admin/cash-collections/{id}/approve|reject` | Admin hoặc Manager có permission cụ thể; staff không confirm; reason/version/idempotency/audit; chỉ làm khi G-MONEY duyệt contract và phạm vi thu tiền còn lại |

Các POST public đều HTTPS, giới hạn kích thước/tần suất và input validation; status 400 invalid, 401 guest hết hạn, 403 sai quyền, 404 không thuộc session/không tồn tại (không lộ), 409 quote_expired/capacity_unavailable/idempotency_conflict, 412 stale, 428 thiếu version khi có mutation versioned, 429 rate limited, 503 chưa cấu hình/DB/provider unavailable. Không trả 200 giả khi disabled. Các trạng thái booking/payment/hold/allocation độc lập, không một enum tổng hợp.

Inventory protocol đề xuất ban đầu ưu tiên đúng hơn throughput:
1. Tất cả command ảnh hưởng lịch/capacity lấy **cùng khóa transaction toàn lịch** `SangRental:Inventory:Calendar` trước các khóa VIN/vehicle/maintenance hiện có. Không dùng một khóa mới chỉ ở booking mà bỏ Fleet.
2. Serializable transaction; validate model/policy/quote/UTC trước rồi recheck các điều kiện mutable dưới khóa. Chống tạo quá nhiều hold bằng guest/IP rate limits.
3. Để hold theo model không oversell trên các khoảng thuê khác nhau, giữ reservation nội bộ theo slot xe khả thi với khoảng buffer. Đây là **giữ sức chứa tạm**, không xác nhận gán biển cho khách; chỉ tạo VehicleAllocation chính thức khi xác minh tiền. Không chỉ dùng công thức count xe Ready trừ count hold toàn cửa sổ: công thức đó sai khi lịch bảo trì/phân bổ khác nhau.
4. Reservation không hiệu lực khi hold hết hạn dựa server UTC kể cả worker chưa chạy; kiểm nửa khoảng [start,end), buffer từ policy snapshot, maintenance mở/quá giờ chưa release tiếp tục chặn. Không chọn xe LostLocked/AccidentLocked/Maintenance/PendingInspection/Retired hoặc đang sử dụng chưa được trả/kiểm tra. Không chỉ dựa ReadyForRentAtUtc.
5. Khi thanh toán đến: lấy cùng khóa, recheck expiry + xe khả thi + lịch, phân bổ; nếu candidate không còn hợp lệ có thể tìm slot khác cùng model trong transaction. Không còn xe → PaymentAllocationException, giữ tiền và case reconciliation; không Confirmed.
6. Bảo trì/ngừng khai thác/đổi model của xe có reservation/allocation hiệu lực phải từ chối 409 hoặc chuyển workflow ngoại lệ đã được phê duyệt; trong lát này chọn từ chối, không tự hủy đơn/thay xe. Profile chỉ sửa màu/năm/VIN không đổi model không được sửa snapshot booking cũ. Create/activate/restore/release cũng đi protocol khi thay đổi capacity.
7. Hết hạn/hủy giải phóng reservation/allocation phù hợp và audit trong transaction; worker idempotent có lease, request có thể xử lý expiry khi cần. Không xóa lịch sử.
8. Nếu cần throughput nhiều cửa hàng sau này mới thiết kế lock theo model với thứ tự deterministic. Chưa thay bằng rowversion/unique index đơn lẻ.

Giao thức slot reservation là thiết kế kỹ thuật đề xuất; trước schema phải chứng minh bằng test crossing intervals/maintenance/race. Nếu không chứng minh được, dừng S09 để sửa protocol, không đơn giản hóa thành đếm xe. Không tiết lộ candidate vehicle cho khách.

### 6.5. Thanh toán thật và phục hồi

- Chỉ RequiredOnline là phần tiền thuê sau giảm theo policy; không tạo security deposit riêng. Receipt immutable theo provider transaction ID (unique provider+identity), số tiền, reference và receiving account đã xác minh. Raw payload không ghi log; lưu tối thiểu/retention theo review bảo mật.
- Webhook valid được ghi nhận bền vững trước acknowledgement đúng cơ chế provider; duplicate không cộng tiền, không chạy allocation/outbox lần hai. Ack/retry/auth semantics phải lấy từ tài liệu SePay thực tại thời điểm thực hiện, không tự giả trường/signature.
- Sai account/reference/amount, ít/thừa tiền, late webhook, no capacity → reconciliation có audit/cảnh báo; không tự hoàn, không tự xác nhận booking. Không trả kết quả “thất bại” có thể khiến khách trả lần hai nếu trạng thái chưa rõ.
- Tách Payment verified, Hold active, Allocation committed. Chuyển Confirmed + Allocation + snapshot bất biến + outbox trong transaction ứng dụng. Provider/network không nằm trong SQL transaction kéo dài. Có worker reconcile nếu host crash sau nhận webhook.
- Poll checkout chỉ GET trạng thái server; không nhận amount/status từ URL. Chuyển route/đóng popup không làm mutation tài chính. Khi unknown, UI “đang xác minh”, có kênh hỗ trợ thật, không đưa lại nút thanh toán thiếu kiểm soát.
- Sandbox/demo provider không map được đường cập nhật Settled ở Production; không nút Admin “giả thanh toán thành công”. Chuyển khoản thực bằng tài khoản doanh nghiệp đã xác minh, thử nghiệm nhỏ được chủ dự án cho phép riêng. Không chạy thử tiền thật chỉ vì kế hoạch có bước này.
- Refund UI vẫn hoãn; live bắt buộc có quy trình thủ công đã duyệt cho cancel/exception, record evidence và không retry unknown. Nếu chưa có thì G-MONEY không đạt, không bật live.

### 6.6. Ràng buộc schema và transitions tối thiểu cần khóa trước migration

Các bảng dưới đây đều **mới đề xuất**, không phải schema đã có. Không tạo bảng chỉ để phục vụ ví dụ, nhưng không được bỏ constraint tương đương nếu gộp bảng.

| Aggregate | Dữ liệu / ràng buộc tối thiểu |
|---|---|
| GuestSession | Hash token unique, Created/Expires/RevokedAt UTC; không raw token trong DB/log. Token bootstrap chỉ HTTPS, cấp qua BFF origin hợp lệ, rate limit; không cấp quyền Admin |
| RequestIdempotency | Unique `(guestSessionId, operation, key)`, canonical request hash, resource reference và kết quả an toàn; trạng thái xử lý nguyên tử với mutation. Key trùng khác hash →409; không cache response của guest khác |
| Inquiry | ModelId nullable FK, snapshot tên, contact theo G-PRIVACY, status và rowversion; public reference ngẫu nhiên unique; không FK bắt buộc sang Booking/Hold/Payment |
| PricingPolicyVersion | Model FK, immutable published version, interval hiệu lực UTC, currency VND, money decimal precision cố định, discount 0..100, prepaid >0..100, fees/buffer không âm; phần ngày/làm tròn chỉ sau G-PRICE |
| Quote | Guest/model/policy version, khoảng thuê, location versions, line items, expiry UTC và số tiền server; không sửa quote đã dùng để tạo booking |
| Booking/Hold | Public reference unique, guest/model/quote FK, lifecycle riêng, created/expiry/period UTC, rowversion; check end>start và expiry>created. Không store giấy tờ/plate trong DTO public |
| BookingPriceSnapshot | Unique booking, policy/terms/locations/line items/totals đã chốt; immutable. Adjustment/refund không update snapshot |
| HoldCapacityReservation | Hold FK, candidate vehicle FK nội bộ, khoảng [start,end) có buffer, state/releasedAt; index theo vehicle/time/state. Unique index không thay SQL calendar lock/overlap guard |
| VehicleAllocation | Booking/physical vehicle FK, khoảng lịch, active/released và lý do; không hard delete. Unique logical allocation reference cho retry; chống overlap bằng protocol S09 |
| PaymentObligation/Transaction | Nghĩa vụ required online/remaining riêng, money precision/currency; unique `(provider, providerTransactionId)` cho receipt; confirmed transactions immutable; các khoản không match vẫn có reconciliation record, không bị mất vì FK booking không xác định |
| PaymentReconciliation | Receipt reference, lỗi phân loại, trạng thái Pending/UnderReview/Resolved, actor/reason/evidence reference và rowversion; resolution không sửa raw verified receipt hoặc tự giả refund |
| NotificationOutbox | Unique business event + recipient/template logical key, status/attempt/nextRetry/leaseUntil/correlation; payload tối thiểu có quyền; audit giữ lịch sử, không xóa để retry |
| BusinessAuditEvent | Entity/action/actor type+reference/time/reason/correlation, append-only; không nhét name/phone/raw webhook/secret vào message |

Guest transport đề xuất: POST `/api/guest-sessions` được gọi bởi BFF cố định, trả opaque credential chỉ cho server Next; API mutations dùng credential này và kiểm scope/expiry. Next cung cấp endpoint bootstrap dưới `/api/rental/session` với Origin check, cookie HttpOnly/Secure/SameSite và CSRF session token cho browser; không cho query/path quyết định upstream. GET không tạo hold/payment hoặc cấp quyền phụ. TTL session/expiry cookie/cách thu hồi phải ghi thành cấu hình kỹ thuật trước code; không tự dùng nó làm retention PII. Multi-tab dùng một session có thể sở hữu nhiều booking, không cookie chỉ giữ một reference bị tab sau ghi đè. Nếu cần thu gọn BFF route, giữ nguyên các invariant này và viết tests ownership/CSRF.

| From / event | Guard | To / side effect / actor |
|---|---|---|
| Inquiry New → operator contacted/closed | Quyền Admin tối thiểu + version | Contacted/Closed, audit; không tạo booking tự động |
| Quote valid → create hold | Guest sở hữu, policy/terms còn hợp lệ, capacity dưới khóa, idempotency | Hold Active + Booking PendingPayment + snapshot + reservation commit |
| Hold Active → expiry | Server now >= expiresAt, cùng calendar lock | Expired + Booking HoldExpired, release reservation, audit; không sửa receipt tiền |
| PendingPayment → verified money | Verified required amount/reference/account, hold còn hiệu lực, allocation thành công trong transaction | Confirmed + Payment obligation settled tương ứng + allocation + outbox |
| PendingPayment → receipt không đủ điều kiện confirm | Hold hết hạn/sai tiền/no capacity | Không Confirmed; receipt và reconciliation/cảnh báo bền vững; actor hệ thống |
| PendingPayment/Confirmed → cancel trước giao | Guest sở hữu hoặc Admin theo policy được duyệt, version/idempotency | Cancelled + release; tiền giữ ledger, manual money case theo G-MONEY nếu cần |
| Outbox Pending/Retry → dispatch | Worker lease hợp lệ, retry đến hạn | Sent hoặc Retry/DeadLetter; không rollback booking/payment |
| Payment Unknown → reconcile | Bằng chứng provider/ngân hàng được xác minh | Verified hoặc tiếp tục UnderReview; không tự retry chuyển tiền/hoàn |

Không tạo transition trực tiếp Booking→Active/UsageCompleted từ checkout; đó là workflow bàn giao/trả sau. Quyền cash không bao gồm quyền xác nhận đã giao xe. Mọi transition phải có test repeated event, crash và unauthorized actor phù hợp. Những tên trạng thái ở đây là hợp đồng đề xuất; tên enum có thể khác nếu mapping rõ và không gộp mất ý nghĩa.

## 7. Bản đồ file và hàm dự kiến

### 7.1. Lát catalog và publication — không đổi schema

| File hiện có / mới | Hàm hoặc trách nhiệm |
|---|---|
| Mới `backend/SangRental.Application/Catalog/PublicCatalogContracts.cs` | DTO, `IPublicCatalogQueryService.GetFacetsAsync/ListModelsAsync/GetModelAsync`, query validation |
| Mới `backend/SangRental.Infrastructure/Persistence/PublicCatalogQueryService.cs` | Predicate/projection EF public; không SaveChanges |
| Mới `backend/SangRental.Api/PublicCatalogEndpoints.cs` | `MapPublicCatalogEndpoints`, binding/validation/cache/error; anonymous GET riêng |
| Mới `backend/SangRental.Application/Catalog/CatalogPublicationContracts.cs` | DTO whitelist publication và version |
| Mới `backend/SangRental.Infrastructure/Persistence/CatalogPublicationService.cs` | `PublishCategoryAsync`, `ApproveAndPublishModelAsync`; locks/version/VI/audit, gọi PublishModelAsync trong ambient transaction |
| Mới `backend/SangRental.Api/CatalogPublicationEndpoints.cs` | Map mutation Admin riêng, reuse SecureMutationFilter; không đổi policy nhóm cũ |
| Sửa `backend/SangRental.Api/Program.cs` | Map hai adapter mới, không đổi login/health/migrations startup |
| Sửa `backend/SangRental.Infrastructure/DependencyInjection.cs` | AddScoped query/publication services; không đổi connection/TLS |
| Mới `admin/SangRental.Admin/Components/Pages/CatalogPublication.razor` | SSR route tối thiểu cho approval; service dùng request mới |
| Sửa `admin/.../Components/Pages/Catalog.razor` | Thêm link publication, giữ form tạo và quản lý ảnh hiện có |
| Mới `tests/SangRental.Identity.Integration/PublicCatalogTests.cs`, `CatalogPublicationTests.cs` | Partial runner có SQL/TestServer, fixture mới, không đổi fixtures ảnh cũ |
| Sửa `tests/.../Program.cs` | Gọi test mới đúng bước; nếu thêm switch thì xử lý rõ, giữ media-only |
| Sửa frontend `page.tsx/Home`, `layout.tsx/metadata`, `SiteHeader`, `SiteFooter`, `globals.css` | Shell/landing/metadata/responsive; không sửa shared coastal.css nếu không cần tránh ảnh hưởng Admin |
| Mới `frontend/src/lib/catalog/{types,query,api}.ts` | DTO, parse filters, fixed-origin server fetch/error mapping; tách pure parser khỏi server-only adapter |
| Mới `frontend/src/components/catalog/{vehicle-card,catalog-filters,vehicle-gallery,catalog-results,catalog-page}.tsx` | Component dùng chung cho list/family/detail; client island nhỏ cho menu/gallery cần thiết |
| Mới `frontend/src/components/home/landing-sections.tsx`, `components/layout/mobile-navigation.tsx` | Stitch layout hợp lệ, không data mẫu |
| Mới `frontend/src/app/xe/page.tsx`, `thue-xe-may/page.tsx`, `thue-o-to/page.tsx`, `xe/[code]/page.tsx` | List/family/detail, `generateMetadata`, params Promise |
| Mới loading/error/not-found ở segment phù hợp | Shell error/empty/loading; tránh copy nhiều bản. Đặt trong route group nếu cần layout dùng chung, không đổi URL đã khóa |
| Sửa `frontend/.env.example`, có điều kiện `next.config.ts` | Media public origin/config; không wildcard/bỏ TLS; không secret NEXT_PUBLIC |
| Mới `scripts/catalog.test.mjs` | Pure query/DTO/path validation qua node:test, tận dụng Node TS stripping như notifications.test |
| Sửa `scripts/smoke.mjs`, `.github/workflows/ci.yml` | Cập nhật assertion preview hợp lý, ca routes/API error/no-secret; CI gọi test mới |

Không sửa Domain/configuration/migrations trong lát catalog trừ khi phát hiện blocker schema có bằng chứng: dừng đề xuất thay vì tự tạo migration. Không sửa CatalogMediaEndpoints/LocalMediaStorage/ImageProcessingService chỉ để hiển thị ảnh. Không thay PublishModelAsync guard; nếu cần helper predicate dùng chung thì chỉ refactor nhỏ có test parity, không đổi semantics âm thầm.

### 7.2. Lát inquiry/booking — file mới đề xuất và điểm cần phối hợp

| Nhóm file | Hàm/trách nhiệm dự kiến |
|---|---|
| Domain mới `Inquiries/Inquiry.cs`, `Bookings/BookingEntities.cs`, `Pricing/PricingEntities.cs`, `Payments/PaymentEntities.cs`, `Notifications/NotificationOutbox.cs` | State/records/transition rules riêng, không giant entity hoặc status tổng hợp |
| Application mới thư mục Inquiries/Pricing/Bookings/Payments/Notifications | DTO/interfaces: `IInquiryService.CreateAsync`, `IPricingService.QuoteAsync`, `IBookingService.CreateHoldAsync/CancelAsync/GetCheckoutAsync`, `IPaymentReconciliationService.ProcessAsync`; contracts outbox/provider/session/idempotency |
| Infrastructure mới `Persistence/{InquiryService,PricingService,BookingService,InventoryService,PaymentReconciliationService,GuestSessionService,RequestIdempotencyService}.cs` | Workflow/transactions/locks/ownership/snapshot; chia file theo aggregate |
| Infrastructure mới `Persistence/BookingModelConfiguration.cs`, `PricingModelConfiguration.cs`, `InquiryModelConfiguration.cs`, `PaymentModelConfiguration.cs` | EF mappings/FK/check/index; DbContext OnModelCreating gọi rõ; ProtectHistory bổ sung audit/ledger/snapshot bất biến |
| Infrastructure mới `Persistence/InventoryCalendarLock.cs` | AcquireAsync cho protocol chung; tái dùng SqlApplicationLock |
| Hiện có `CatalogFleetCommandService.cs` | CreateReadyVehicleAsync, ScheduleMaintenanceAsync, CompleteMaintenanceAsync và DeleteDraftVehicleAsync: phối hợp capacity/lock; không đổi hành vi checklist/quyền |
| Hiện có `CatalogFleetSetupService.CreateDraftVehicleAsync` | Phối hợp thứ tự lock create với protocol mới nếu tham gia calendar; không đổi Draft thành Ready |
| Hiện có `CatalogFleetLifecycleService` | ActivateVehicleAsync/RetireVehicleAsync/RestoreVehicleAsync và helper: capacity guard + chung khóa trước khóa cũ |
| Hiện có `CatalogFleetProfileService.UpdateVehicleProfileAsync` | Khi đổi model cần chặn reservation/allocation; giữ snapshot và registration history. ChangeVehicleRegistrationAsync không đổi gán model nhưng phải review thứ tự lock nếu dùng helper chung |
| Infrastructure mới `Payments/{SePayOptions,SePayWebhookVerifier,SePayAdapter}.cs`, `Notifications/BrevoEmailSender.cs` | Provider thực sau G-PROVIDER/G-NOTIFY; không invented signature/default key |
| Infrastructure mới `Workers/{HoldExpiryWorker,OutboxWorker,PaymentReconciliationWorker}.cs` | Lease, retry/backoff, no fake success; TimeProvider/cancellation, kill/restart recovery |
| Api mới `InquiryEndpoints.cs`, `QuoteEndpoints.cs`, `BookingEndpoints.cs`, `PaymentEndpoints.cs`, `AdminOperationsEndpoints.cs` | DTO/policy/rate/guest ownership/no-store; group public và Admin tách biệt |
| Api Program, ApiExceptionHandler và DI | Wiring/config validation/stable error codes theo resource; không biến mọi lỗi thành 200 |
| Admin mới `Pages/{Inquiries,Bookings,BookingDetails,PaymentReconciliations,Pricing}.razor` | Giao diện vận hành tối thiểu có quyền, SSR version/antiforgery; không dashboard/full CMS/refund UI |
| Frontend mới `src/app/lien-he/page.tsx`, `dat-xe/page.tsx`, `thanh-toan/page.tsx` | Inquiry/quote/checkout/payment result trong session; không standalone tra cứu booking |
| Frontend mới `src/app/api/rental/[...operation]/route.ts` hoặc các route tường minh tương đương | BFF **allowlist đóng**, không catch-all proxy tùy ý; CSRF/Origin/body limit/guest cookie/timeout, response no-store |
| Frontend mới `components/rental/{inquiry-form,checkout-form,payment-status}.tsx`, `lib/rental/*` | Form validation/submit lock/Idempotency-Key/polling, NotificationService sau kết quả backend |
| Hiện có notification-core.ts, notifications.json | Chỉ mở union keys + sáu dictionaries nếu cần notification nghiệp vụ; không thay API service/ownership; chạy prepare-ui-assets tạo bản Admin đồng bộ |
| Tests mới partial `InquiryTests`, `PricingTests`, `InventoryBookingTests`, `PaymentTests`, `OutboxTests` | Console runner thật/SQL races; không thay integration SQL bằng EF InMemory |
| EF migration files/snapshot mới | Chỉ sinh sau S01/S08 schema review; giữ 3 migration hiện có. Tên timestamp do EF sinh, không bịa file đã tồn tại |
| backend/frontend .env.example, README, API_CONTRACTS, ARCHITECTURE, TEST_MATRIX, SECURITY_PRIVACY, TASK_BOARD, DECISIONS, PROGRESS_LOG, DEPLOYMENT | Contract/config/bằng chứng/OPEN cập nhật khi implementation thực tế được giao; không sửa tài liệu nguồn |

Đây là bản đồ tác động **dự kiến**, không yêu cầu tạo file rỗng cho đủ danh sách. Chỉ tạo khi bước tương ứng được mở gate; nếu tách/gộp file tương đương phải ghi mapping trong báo cáo, không refactor unrelated code.

## 8. Thứ tự thực hiện chi tiết

### S01 — Kiểm baseline, khóa contract và quyết định còn thiếu

- Đọc lại AGENTS, tài liệu, git status/HEAD/diff; kiểm đúng tồn tại tên file/hàm ở mục 7. Không reset changes có sẵn.
- Cập nhật tài liệu dẫn xuất để ghi đúng **ngoại lệ tối thiểu** publication + inquiry/booking và mục tiêu live do chủ dự án xác nhận; không chuyển mọi ticket hoãn thành IN PROGRESS.
- Chốt DTO/routes ở mục 6 vào API_CONTRACTS; permission/status/errors/version/idempotency/ownership; schema proposal cho bảng mới với state transition from/event/guard/to/actor/audit. Xác nhận các gate giá/tiền với chủ dự án, không tự mặc định.
- Kiểm hiện trạng model/schema và test database được phép; không áp Identity lên Development để làm tests chạy qua. Chốt test fixtures/Git baseline và backup cần thiết cho bước sau.
- Hoàn tất: hợp đồng catalog/publication/inquiry có thể code; các ô G-PRICE/G-PROVIDER/G-MONEY chưa có câu trả lời giữ BLOCKED. Test-only giả lập không được coi là policy live.

### S02 — Duyệt/xuất bản tối thiểu trên Admin

- File: Publication contracts/service/endpoints/page + link Catalog + DI/Program + tests ở 7.1.
- Viết test trước cho Draft VI, parent unavailable, ảnh thiếu duyệt, spec chưa verified, quyền/CSRF, version cũ, hai publish đồng thời.
- Implement category approve+publish và model VI approve+PublishModelAsync trong transaction; nguồn actor server, no-store. Không thêm hide/edit đã Published/full translation.
- Kiểm T05/T06 và hồi quy media/publication guard cũ. Hoàn tất khi fixture test publish được và GET Admin vẫn protected; dữ liệu thật chỉ do Admin duyệt sau G-OPS, không startup seed hoặc SQL sửa trạng thái.

### S03 — Public catalog read API

- File: PublicCatalog contracts/query/endpoints, DI/Program, PublicCatalogTests.
- Build predicate public SQL + projection; facets/list/detail/pagination/query validation, cache và ProblemDetails.
- Kiểm T01–T04/T07–T11 trên SQL/TestServer; anonymous có DTO public, Admin group không bị mở. Không phát sinh SaveChanges/audit trên GET.
- Hoàn tất khi fixture Published đọc được, Draft không lọt qua tất cả filters/detail/facets; API lỗi DB là lỗi thật, không trả mock.

### S04 — Shell và landing theo Stitch

- File: Home/RootLayout/SiteHeader/SiteFooter/globals + home/layout components.
- Tạo bố cục và navigation responsive, hero CSS nếu chưa có asset; category/featured từ API, section dữ liệu thiếu có empty/ẩn theo bảng 6.2. Không kéo raw HTML/CDN scripts/fonts/Material Symbols vào app.
- Khi chưa S07/S10, CTA có trạng thái chưa sẵn sàng rõ ràng tạm thời; không dùng đó làm nghiệm thu cuối AC-10/11. Không thu thông tin qua form không backend.
- Kiểm lint/typecheck/build, V01/V02/V05. Hoàn tất lát layout khi links đúng/không fake claims; chưa đánh dấu toàn landing có booking thật hoàn thành.

### S05 — List/family và bộ lọc

- File: catalog adapter/query/types/components, các list pages, error/loading boundaries, .env.example.
- Server fetch timeout/no-store, normalize query an toàn, form GET, paging giữ filter và reset page khi đổi lọc. No API_BASE_URL nội bộ/cookie Admin ở bundle.
- Kiểm T07/T08/T11, browser reload/back và 0 results/network failure. Hoàn tất khi không chỉ lọc trang đầu client và family không bị query override.

### S06 — Detail/gallery/SEO và ảnh

- File: xe/[code]/page, gallery/card/media URL helper và metadata.
- Dùng code stable, image public dimensions/unoptimized/fallback, alt VI an toàn; description text. Không image timestamp cache-busting; không response admin preview URL.
- Kiểm T02/T03/T09/T10 và V04/V05. Hoàn tất khi ảnh lỗi không vỡ layout, hidden/notfound 404, API lỗi hiển thị unavailable, data thật lên detail.

### S07 — Inquiry + guest security + tiếp nhận tối thiểu

- File: Inquiry/GuestSession/RequestIdempotency domain/application/EF/service/endpoints, BFF và lien-he form; Admin Inquiries; outbox record.
- Sau schema review sinh migration additive riêng, xuất SQL review; kiểm trên test DB đã được phép, không Production/Development. Không tự tăng số migrations assertion trong runner mà bỏ kiểm ranh giới Development.
- CTA model→form mang code; name/contact/note validation; single submit + stable idempotency key cho retry cùng payload; guest cookie/CSRF/Origin; response chỉ reference an toàn. Lưu inquiry/audit/outbox nguyên tử.
- Kiểm T12/T13/V06: Admin nhìn được, Staff bị chặn; outbox event có thật, không hold/payment. Chưa email thật thì ghi G-NOTIFY chưa đạt, không báo “đã gửi email”.
- Hoàn tất: inquiry đầy đủ tới quản trị và thông báo bền vững; khách thật chỉ sau G-PRIVACY.

### S08 — Pricing policy, quote và bộ ca giá được duyệt

- **Dừng nếu G-PRICE chưa chốt.** File: Pricing entities/contracts/service/configuration, Admin Pricing, QuoteEndpoints, quote UI.
- Biến chính sách đã duyệt thành version có thời gian hiệu lực, validation tiền/discount/% trả trước; lưu immutable quote/snapshot. Chỉ edit version nháp; không sửa giá của đơn đã chốt.
- Viết bảng Given/When/Then với số tiền kỳ vọng do chủ dự án duyệt: mốc thời lượng, ngày lẻ, chồng giảm, phí 0/dương, prepaid/remaining, VND rounding/timezone. Không tự lấy 30% làm mặc định toàn hệ thống.
- Kiểm T14/T15. Hoàn tất khi mọi ca giá được duyệt đạt; server bỏ qua/từ chối total client giả và policy hết hiệu lực trả quote expired.

### S09 — Inventory protocol và phối hợp Fleet

- File: InventoryCalendarLock/InventoryService/reservation/allocation mapping và các hàm hiện có ở 7.2.
- Review lock order trước edit: global calendar → VIN/create nếu cần → vehicle maintenance → registration nếu cần. Lấy global trước đọc mutable và khóa cũ; không khóa theo thứ tự đảo ở luồng khác.
- Implement query candidate interval/buffer/maintenance/active holds/allocations, capacity reservation và expiry; chặn Fleet mutation ảnh hưởng lịch. Registration không bị sửa/xóa lịch sử.
- Test T16/T17/T19/T26 trên SQL thật với barrier chạy concurrent requests; chứng minh không oversell với crossing intervals và maintenance open-ended/quá giờ. Không chỉ happy path/EF InMemory.
- Hoàn tất khi các races Fleet↔hold↔confirm đều giữ invariant và tests lifecycle/profile/bảo trì cũ đạt. Nếu không đạt, không mở S10 live.

### S10 — Hold/booking/checkout và quyền sở hữu

- File: Booking entities/contracts/service/endpoints, guest/idempotency, dat-xe/checkout components và Admin Bookings/BookingDetails.
- Đặt ngay lấy đúng code→quote→customer/terms→POST hold idempotent; server kiểm policy+capacity dưới khóa, snapshot cùng booking. Server UTC expiresAt=createdAt+15 phút; UI countdown chỉ hiển thị.
- GET checkout owner-only, hủy trước giao/release độc lập tiền; expiry worker idempotent, đa tab không ghi đè quyền đơn khác. Không biến publicRef thành mật khẩu dò đơn.
- Kiểm T15–T18/V07, back/reload/double-submit/network unknown/session hết hạn; replay trả cùng booking. Hoàn tất lát booking khi pending payment đúng và chưa có false Confirmed.

### S11 — Payment core + sandbox/harness kiểm invariant

- File: Payment entities/contracts/reconciliation/endpoints/workers và thanh-toan/payment-status.
- Implement verified payment event contract nội bộ, immutable receipt/dedup, reconcile amount/reference/account, Confirmed chỉ với hold+allocation, late/no inventory exceptions và outbox.
- Dùng fake provider **chỉ test** để kiểm T20–T23/T25, không endpoint giả settle mở trong Production. Payment status UI phân biệt Pending/UnderReconciliation/Confirmed; không đóng popup là success.
- Hoàn tất core khi restart/duplicate/race không double-settle và money retained trong exception. Chưa đạt live provider, ghi rõ trạng thái sandbox-only.

### S12 — Admin vận hành, outbox/Brevo và luồng tiền thủ công tối thiểu

- File: AdminOperationsEndpoints/pages, quyền theo claim đã duyệt, worker outbox/Brevo, notification keys + generated assets.
- Inquiry inbox, đơn/giá snapshot/hold/assigned vehicle nội bộ, danh sách case cần đối soát; không sửa transaction gốc. Cash request/approve/reject theo BR-24/29/35 nếu phạm vi G-MONEY có thu phần còn lại; reject cần reason, không fake handover.
- Không mở nút refund tự động. Hiển thị workflow xử lý thủ công đã duyệt và reference/evidence thích hợp; nếu policy chưa chốt ghi BLOCKED, không làm checkbox “đã hoàn” từ ảnh.
- Gửi Brevo sau commit qua outbox, retry/backoff/dead-letter/admin alert; failure không rollback payment/inquiry. Generic notification keys đủ 6 locale; không raw response/PII vào popup.
- Kiểm T13/T24/T25, revocation/double-confirm/brevo failure và JS notification regression. Hoàn tất khi có người chịu trách nhiệm đối soát và không phải dùng SQL sửa tay để vận hành.

### S13 — SePay thực và UAT tài chính có kiểm soát

- **Dừng nếu G-PROVIDER/G-MONEY chưa đạt.** Tra cứu tài liệu SePay chính thức hiện hành trước viết verifier/adapter; ghi link/ngày/capability và giới hạn thực. Không reuse ví dụ bất kỳ trên mạng làm auth contract.
- Cấu hình receiving account/reference/webhook/secrets/TLS theo provider; credentials qua env/secret manager, không Git/log. Validation config fail closed, không fallback dummy/live tự bật.
- Chạy sandbox/replay signed/authorized fixtures phù hợp cơ chế thực; sai auth/account/reference/amount/duplicate/out-of-order/late/no capacity/unknown provider trạng thái đều có kiểm chứng.
- Chuyển tiền thật nhỏ và đối chiếu statement chỉ sau chủ dự án cho phép riêng; kiểm số dư/transaction và nhận webhook, ledger, allocation, outbox; kiểm runbook khi provider gián đoạn. Không giả provider có refund API.
- Hoàn tất khi T20–T25 đạt trên core và bằng chứng live G-PROVIDER được xác nhận; không đóng OPEN-01 chỉ vì một test mock xanh.

### S14 — Hồi quy, CI và smoke tích hợp

- File: runner/tests/scripts/CI/docs. Giữ smoke SQL-rỗng tách SQL integration; cung cấp API_BASE_URL cho Next child trỏ đúng API smoke thay vì mặc định process khác. Không dùng mock catalog làm bằng chứng SQL.
- Cập nhật câu preview assertion có ý nghĩa: no fake claims, VI shell, catalog unavailable khi DB rỗng; không xóa checks auth/health/media cũ để pass. SQL fixture riêng phục vụ các ca success.
- Không cập nhật notification assets/vendor bằng tay; script sinh từ nguồn nếu có thêm keys. Không pin package mới chỉ để snapshot UI tĩnh.
- Hoàn tất khi build/lint/typecheck/tests đang áp dụng đạt hoặc báo giới hạn chính xác; CI remote cần bằng chứng chạy riêng.

### S15 — Browser/UAT, gate live và bàn giao

- Chạy V01–V09 trên browser với dữ liệu test; ảnh chụp viewport và kết quả keyboard/focus/network/hydration. Không coi HTTP SSR test là browser QA.
- Đối chiếu AC-01..19; người dùng duyệt nội dung/ảnh/chính sách thật, kiểm G-*; hướng dẫn thao tác Admin, error recovery, back up và rollback. Chốt tồn tại operator xử lý nhận/giao thực tế đúng quy tắc dù module bàn giao nằm ở đợt sau.
- Không deploy/migrate production tự động. Nếu tất cả code tests đạt mà gate tiền/pháp lý/vận hành chưa đạt: bàn giao **đã triển khai/test, chưa được mở thu tiền thật**, ghi blocker rõ.

## 9. Ma trận kiểm thử chi tiết

Mỗi test SQL/API ghi preconditions/actor/request/status+code/DB asserts/audit/outbox. Tên Txx là test cần viết, không phải tests đã tồn tại hoặc đã PASS.

| ID | Ca cần kiểm / kết quả |
|---|---|
| T01 | Public fixture với VI reviewed/current/ảnh approved → list, detail, facets có dữ liệu; GET không ghi DB |
| T02 | Từng biến model/category Draft/Hidden/Retired, brand Retired, VI thiếu/Draft/revision cũ → loại list/facets/detail404; includeDraft/query đặc quyền không mở dữ liệu |
| T03 | Ảnh draft/hidden/retired/thiếu rights hoặc approval → không URL; primary invalid chọn ảnh valid; chỉ ảnh invalid thì model không public; preview anonymous401; private không có URL |
| T04 | Public DTO không có VIN/plate/asset/audit/storageKey/raw refs; name/description HTML chỉ là text; category/brand có tên trùng không làm duplicate model |
| T05 | Admin publication success có revision/review/PublishedAt/actor/audit đồng commit; Staff/Manager403, anonymous401; HTTP/CSRF sai400; reject confirm=false |
| T06 | Publication thiếu/version hỏng/cũ →428/400/412; hai publish đồng thời chỉ một thành công; ảnh retire/approve race không publish bằng stale check; rollback không để VI reviewed mà model chưa commit |
| T07 | Kết hợp filter, no match, page1/page2/hasNext, featured, ties DisplayOrder; không duplicates do join nhiều ảnh/bản dịch; q có dấu/Unicode/%/_ xử lý literal |
| T08 | q>100, page0/âm/non-numeric/quá giới hạn, code/family sai/repeated →400; query hợp lệ nhưng category khác family →rỗng; deterministic sort |
| T09 | Model không tồn tại hoặc private đều404; timeout/SQL unavailable503 không chứa stack/connection/PII; upstream JSON hỏng không biến thành mock/empty |
| T10 | Media đúng URL200 immutable/ETag304; filename sai/private404 no-store; catalog no-store; ẩn model sau GET → request sau không còn data; cache ảnh cũ không được hứa thu hồi |
| T11 | Next build không cần database/API đang chạy; request runtime API hỏng có error shell/retry, không gọi API lúc build làm build fail; metadata và page không cache dữ liệu khác nhau |
| T12 | Inquiry valid201+DB/outbox, cùng key/payload replay cùng reference, khác payload409; invalid contact/note/model400/404; chỉ Inquiry/outbox/audit tăng, không hold/payment |
| T13 | Guest không đọc inquiry khác; Admin xem/đổi trạng thái có version/audit; Staff403; thu hồi quyền có hiệu lực; bảo vệ CSRF/session/rate429/body limit |
| T14 | Ca giá đã duyệt: mốc 3/7/15/30, partial day/rounding/online stacking/prepaid+remaining/fee/VND/timezone; total không âm, % hợp lệ; snapshot giữ giá cũ sau version mới |
| T15 | Sửa total/model/location/quoteVersion trên client, quote hết hạn hoặc private model →không tạo hold sai; 401 khi guest hết hạn; 404 khi lấy checkout khác guest |
| T16 | Hai guest tranh slot cuối →chỉ một hold; booking overlap buffer/maintenance/active allocation đều chặn; end==start theo [start,end) đúng, buffer không cộng hai lần |
| T17 | Crossing intervals trên hai xe lịch khác nhau không oversell; bảo trì end null/quá giờ chưa release; xe khóa/chưa kiểm tra/retired không candidate; candidate nội bộ không expose |
| T18 | Double-click, request replay, mất response, process restart →1 booking/hold và cùng snapshot; reuse key khác payload409; worker expiry hai lần không duplicate side effect |
| T19 | Hold/payment confirm cạnh tranh maintenance/retire/model reassignment/release →không xe retired/maintenance có allocation mới; lỗi version vẫn 412 hợp lệ, không force pass thành 409 duy nhất |
| T20 | Client redirect/ảnh chuyển khoản/webhook sai auth không confirm; webhook hợp lệ nhưng sai amount/account/ref vào reconciliation, không mất evidence tiền |
| T21 | Một provider transaction nhiều webhook đồng thời →1 logical receipt/ledger/allocation/outbox, không cộng lặp; order đảo và retry hợp lệ |
| T22 | Webhook sau hold hết hạn hoặc allocate thất bại →không Confirmed, tiền được giữ lịch sử/case cảnh báo; không tự refund |
| T23 | Crash trước/sau durable receipt, trước/sau allocation/outbox commit; restart reconcile đúng; provider unknown không mời khách trả lần hai mù |
| T24 | Staff confirm cash403; Manager thiếu permission403; Admin/Manager hợp lệ confirm một lần, reject cần lý do; payment không biến thành handover |
| T25 | Brevo fail/retry/outbox lease/restart không rollback tiền/đơn; false email success không xuất hiện; transaction/snapshot/audit không sửa hoặc xóa qua DbContext |
| T26 | Toàn bộ SQL guards/Identity/lifecycle/profile/registration/media cũ đạt; Development migration count/schema không bị test runner chạm ngoài allowlist |

Browser/UAT:
- V01: chụp landing/list/detail/form ở 360,390,768,1280,1440; đối chiếu Stitch về hierarchy, spacing, card ratio, responsive; fixed bottom không che form/footer, safe-area và reduced-motion.
- V02: Tab/ShiftTab/Enter/Space/Escape cho menu/filter/gallery/CTA/form; focus visible, labels/error summaries, accessible names, screen reader kiểm tối thiểu landmarks và lỗi form. Không chỉ màu/icon báo lỗi.
- V03: filter URL refresh/back/forward, family navigation, clear filters/page reset; list→detail đúng code, không link dead.
- V04: gallery ảnh lỗi/chậm/missing, dimensions ngăn layout shift, lazy load; request không dùng Admin preview hoặc nội bộ server URL.
- V05: API down, DB unavailable, timeout, malformed response, no data khác nhau; no hydration warnings; retry không loop, noindex đúng môi trường.
- V06: Liên hệ từ card/detail prefill model; inline validation, success sau commit, submit lặp chỉ một inquiry; không giữ xe/thu tiền.
- V07: Đặt ngay→quote→hold/checkout; đổi giá/thời gian cần quote mới, countdown theo server; refresh/đa tab/back/session timeout an toàn.
- V08: Thanh toán pending/unknown/verified/late/reconciliation qua nguồn server; không flash success trước xác minh; reload chỉ poll, không tạo giao dịch mới.
- V09: Review giao diện không copy số điện thoại/địa chỉ/review/giá/claims từ Stitch, không mở trang tra cứu/refund/offline/i18n hoãn; content/asset quyền rõ.

## 10. Lệnh kiểm chứng cho model thực thi

**Không lệnh nào dưới đây đã được chạy trong phiên lập kế hoạch.** Chạy tại root khi implementation tới đúng bước; không tự cài nếu dependencies đang đầy đủ. Nếu restore cần quyền/network thì báo đúng lỗi, không đổi ACL/TLS/audit để vượt qua.

```powershell
git diff --check
dotnet restore SangRental.slnx --locked-mode
dotnet build SangRental.slnx --no-restore
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run build
node --test scripts/notifications.test.mjs scripts/ui-policy.test.mjs scripts/fleet-forms.test.mjs scripts/catalog.test.mjs
dotnet run --project tests/SangRental.Identity.Integration --no-build --no-restore -- --media-only
dotnet run --project tests/SangRental.Identity.Integration --no-build --no-restore
dotnet run --project tests/SangRental.CatalogFleet.GuardSmoke --no-build --no-restore
dotnet ef migrations has-pending-model-changes --project backend/SangRental.Infrastructure --startup-project backend/SangRental.Api --no-build
node scripts/smoke.mjs
```

- Chỉ gọi scripts/catalog.test.mjs sau khi tạo. Chạy SQL runners **tuần tự**; full runner có migrate/ghi test DB, không gọi nó khi quyền chỉ đọc. Không dùng `dotnet test` thay hai console runners.
- `prepare-ui-assets.mjs` chỉ khi keys/CSS nguồn thay đổi; nó ghi vendor assets, không chạy ở phiên chỉ đọc.
- Catalog phase phải không có pending schema changes. Inquiry/booking phase chỉ đạt model check sau migration **đã review**, không dùng kết quả “no changes” để tự apply migration.
- Khi thêm migration: sinh/script review bằng EF tools hiện có, kiểm SQL không DROP/data loss, unique/idempotency/FK/precision/rowversion; ghi lệnh và đích test rõ. Không tự database update Development/live.
- Smoke build Next trước, tách API đang không SQL khỏi dataset success; không dùng host người dùng đang chạy để sửa dữ liệu. Chỉ dừng process do chính phiên tạo và đã kiểm executable/content root, không kill hàng loạt dotnet/node.
- Browser/SePay/Brevo thật, CI remote, backup-restore là bằng chứng riêng; không suy từ build/test local xanh.

## 11. Rủi ro, điều kiện dừng và rollback

### 11.1. Điều kiện phải dừng phần phụ thuộc

- Thiếu quyết định G-PRICE, G-PROVIDER, G-MONEY hoặc legal/privacy cho dữ liệu thật; không tự chọn số mặc định hoặc go-live.
- Code thực tế khác baseline làm DTO/lock/caller không còn đúng; ghi bằng chứng, cập nhật kế hoạch trước phần phụ thuộc. Điều chỉnh tên file tương đương không đổi nghiệp vụ được phép ghi lý do.
- Publication cần xóa/ép Verified spec, mở Draft public, bypass ảnh, hoặc muốn thêm hide/edit đa ngôn ngữ ngoài ngoại lệ đã duyệt.
- Race inventory chưa chứng minh được đúng hoặc đòi tự hủy/thay xe để “đạt”; không triển khai module hoãn lén.
- Muốn thu tiền thật nhưng không có operator/runbook hoàn/đối soát/hủy và kênh hỗ trợ đã duyệt; hoặc hệ thống bàn giao thực tế không bảo vệ giấy tờ/tiền.
- Migration có destructive operation/chạm DB ngoài test đã duyệt, secret cần lộ vào output, cert cần bỏ xác minh hoặc thay key ring đang dùng.
- Khi blocker xảy ra chỉ dừng phần phụ thuộc, tiếp tục UI/API/query/tests độc lập; báo rõ AC nào chưa đạt, không tuyên bố toàn nhiệm vụ hoàn thành.

### 11.2. Rollback theo lát

1. Trước mỗi lát ghi file/hunk baseline, status/HEAD và schema version, giữ changes có sẵn; không `reset --hard`/restore toàn repo hoặc xóa untracked của người dùng.
2. Catalog: revert đúng hunk/new files của lát sau review, giữ media storage/DB/key ring; không revert guard public hoặc mở data nháp. No schema rollback cần thiết cho S02–S06.
3. Inquiry/booking: thêm feature flags server cho nhận inquiry/nhận hold/khởi tạo payment live; đóng **nhận mới** khi lỗi, vẫn giữ webhook/reconciliation/status/outbox cần thiết cho tiền đã vào. Không tắt webhook để rollback frontend.
4. Migration additive có dữ liệu thật: không down/drop để rollback code; backup và forward fix theo review. Giữ booking/payment/idempotency/audit/outbox/ảnh, không purge. Code rollback phải tương thích schema đã áp dụng.
5. Provider: tắt khởi tạo thu tiền mới, đối soát các payment đang pending/unknown qua runbook; không tự đánh dấu failed/refunded và không retry chuyển hoàn unknown.
6. Release feature flags/default config fail closed; kiểm rollback rehearsal trên staging/test, giữ bằng chứng, không thực hiện production deploy trong nhiệm vụ chỉ lập kế hoạch.

## 12. Checklist bàn giao và tự rà soát kế hoạch

- [ ] Đọc lại baseline hiện thời; bảo toàn các thay đổi docs/planning/AI-Plan/promt có sẵn.
- [ ] Ngoại lệ publication VI tối thiểu + inquiry/booking live đã ghi là xác nhận mới; 7 nhóm hoãn còn lại không bị mở rộng ngoài mục 3.
- [ ] G-PRICE/G-PROVIDER/G-MONEY/G-OPS/G-PRIVACY/G-NOTIFY/G-LIVE có chủ trì, quyết định/bằng chứng; ô thiếu giữ OPEN.
- [ ] AC-01..19 có kết quả đạt/chưa đạt/chưa kiểm, link test/bằng chứng; không thay acceptance bằng snapshot/mock.
- [ ] Liên hệ không hold; Đặt ngay không confirm từ click/redirect; xe vật lý chỉ nội bộ; giữ invariant tiền/xe/ảnh/giấy tờ.
- [ ] File/hàm thêm/sửa có mapping mục 7; package/migration/config thay đổi có lý do. Không sửa nguồn v2.7/Stitch.
- [ ] Lệnh đã chạy ghi đúng exit/result và môi trường; không gọi bộ test có ghi DB ở phiên read-only.
- [ ] Hồi quy Identity/media/Fleet, SQL concurrency, idempotency/recovery, browser và provider thực được phân biệt rõ.
- [ ] Tài liệu dẫn xuất cập nhật sau implementation, roadmap không bị đánh DONE chỉ vì plan tạo xong.
- [ ] Không commit/push/deploy/migrate Development/live nếu chưa có yêu cầu phù hợp.

Mẫu báo cáo mỗi lát: `Sxx | AC liên quan | file/hàm | thay đổi và tác động | package/schema | lệnh/kết quả | OPEN/blocker | rollback | bước tiếp theo`.

Tự đối chiếu: landing/list/detail/data thật → S02–S06; hai CTA thật → S07–S13; ảnh/nội dung duyệt → S02/S03/S06; responsive/SEO/error → S04–S06/S15; không ảnh hưởng luồng cũ → S09/S14; tiền thật → S08/S11–S15 + tất cả gate. Không còn coi publication/inquiry/booking là đã tồn tại. **Kế hoạch toàn phần vẫn có điều kiện, chưa ready để bật thu tiền thật.**

## 13. Ghi nhận phiên lập kế hoạch

Chỉ tạo file kế hoạch này; không sửa application code, tài liệu khác, package, database hoặc migrations. Chỉ dùng lệnh đọc và kiểm diff; không có bằng chứng build/test mới. Các file/hàm/route đề xuất chưa được triển khai. Những quyết định còn cần chủ dự án cung cấp được gom tại mục 4; không cần hỏi lại mục tiêu mở rộng đã xác nhận tại mục 1.

## 14. Nhật ký thực thi (18/11/2026)

Đã triển khai các lát độc lập S02–S06 sau khi xác minh lại mã nguồn:

- Thêm `PublicCatalogContracts`, `PublicCatalogQueryService` và `PublicCatalogEndpoints` cho facets, danh sách/lọc và chi tiết mẫu xe. Predicate công khai giữ các điều kiện Active/Published, bản dịch VI Reviewed đúng revision và ảnh Approved/visible có source/rights/approval; response no-store.
- Thêm publication tối thiểu Draft → Published cho category/model trong `CatalogFleetCommandService`, có policy `catalog.publish`, CSRF/HTTPS, If-Match rowversion, applock giao dịch, kiểm tra parent/media/spec hiện có và audit. Không thêm migration.
- Nối DI/API route trong `DependencyInjection`, `AdminEndpoints`, `Program`.
- Thêm trang Blazor `/catalog/publication` và liên kết điều hướng; form tối thiểu hiển thị preview VI, reason, confirm checkbox và gửi rowversion tới service server-side.
- Thêm adapter server-only và route Next `/`, `/xe`, `/xe/[code]` cùng components filter/card/gallery; không đưa giá, khả dụng, review, hotline hoặc claim chưa được xác minh vào UI. Thêm `CATALOG_MEDIA_BASE_URL` vào `.env.example`.

Kiểm tra đã chạy:

- `dotnet build backend/SangRental.Api/SangRental.Api.csproj --no-restore` — PASS.
- `dotnet build SangRental.slnx --no-restore` — PASS (Domain/Application/Infrastructure/API/Admin/test runners).
- `npm run typecheck` — PASS.
- `npm run lint` — PASS.
- `npm run build` — PASS; routes `/`, `/xe`, `/xe/[code]` đều dynamic server-rendered.
- `node --test scripts/notifications.test.mjs scripts/ui-policy.test.mjs scripts/fleet-forms.test.mjs scripts/catalog.test.mjs` — PASS, 17/17.
- `git diff --check` — không có lỗi whitespace; chỉ có cảnh báo chuyển dòng LF → CRLF của Git.
- `dotnet ef migrations has-pending-model-changes ... --no-build` — chưa chạy được vì `dotnet-ef` chưa được khôi phục (`dotnet tool restore` sẽ là bước cài/khôi phục ngoài phạm vi phiên này); không có migration/schema thay đổi trong các lát đã triển khai.

Chưa chạy SQL integration/guard runners vì chúng migrate và ghi `SangRentalTestDb`, trái với phạm vi phiên này; chưa chạy browser/UAT. Inquiry/booking (S07 trở đi) chưa triển khai: còn G-PRIVACY, G-PRICE, G-PROVIDER, G-MONEY, G-NOTIFY và schema/idempotency/outbox cần review/phê duyệt trước. Các chức năng tạm hoãn khác vẫn giữ nguyên.

### Đối chiếu AC sau phiên thực thi

| AC | Trạng thái | Bằng chứng/giới hạn |
|---|---|---|
| AC-01 | Đạt một phần | Landing đã đọc catalog thật và có responsive shell; CTA inquiry/booking còn khóa có chủ đích vì S07+ chưa đủ gate. |
| AC-02 | Đạt | Public DTO/API chỉ trả dữ liệu công khai đã duyệt; không trả giá/availability chưa xác minh. |
| AC-03 | Đạt | Predicate public yêu cầu model/category Active+Published, VI Reviewed đúng revision, ảnh Approved/visible có nguồn/quyền/phê duyệt. |
| AC-04 | Đạt | Admin publication Draft→Published, policy, CSRF/HTTPS, If-Match, applock và audit. |
| AC-05 | Đạt | Filter family/category/brand/q, phân trang page size 12, URL GET. |
| AC-06 | Đạt | Detail theo code, 404 khi không công khai, không leak bản ghi Draft. |
| AC-07 | Đạt | Ảnh public dùng media route hiện có; API trả image ID dạng string và no-store. Browser cache/UAT chưa chạy. |
| AC-08 | Chưa kiểm chứng đầy đủ | CSS responsive/keyboard labels đã có; chưa chạy browser visual, screen reader hoặc hydration UAT. |
| AC-09 | Đạt một phần | Timeout/API-down/error state và dynamic metadata nền tảng có; chưa có browser/UAT malformed-response evidence. |
| AC-10–AC-15 | Chưa triển khai | Inquiry, pricing, hold/inventory, payment, admin ops, idempotency/outbox bị chặn bởi schema và G-PRIVACY/G-PRICE/G-PROVIDER/G-MONEY/G-NOTIFY. |
| AC-16 | Đạt | Không mở các chức năng tạm hoãn ngoài ngoại lệ publication tối thiểu đã xác nhận. |
| AC-17 | Đạt một phần | Solution/frontend build và policy tests PASS; SQL integration/guard/browser chưa chạy để tránh migrate/ghi DB. |
| AC-18 | Chưa đạt | Chính sách giá/phí/làm tròn/đơn vị thuê chưa được phê duyệt. |
| AC-19 | Chưa đạt | SePay provider/webhook/đối soát và UAT live chưa xác minh. |
