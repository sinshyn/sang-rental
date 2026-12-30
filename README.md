# SangRental



## Trải nghiệm trực tuyến

| Ứng dụng | Địa chỉ | Tài khoản | Mật khẩu |
| --- | --- | --- | --- |
| Website khách hàng | [sangrental.vercel.app](https://sangrental.vercel.app/) | `user1` | `sAng@123456789` |
| Trang quản trị | [sangrental-admin.vercel.app](https://sangrental-admin.vercel.app/) | `admin` | `sAng11` |
| Trang quản trị | [sangrental-admin.vercel.app](https://sangrental-admin.vercel.app/) | `nvgiaoxe` | `sAng@123456789` |

Backend: [sangrental-web-gsate0eefga9abcj.eastasia-01.azurewebsites.net](https://sangrental-web-gsate0eefga9abcj.eastasia-01.azurewebsites.net/).

Các tài khoản trên được cung cấp để trải nghiệm và sẽ công khai nếu README được chia sẻ. Trạng thái hoạt động của các dịch vụ phụ thuộc vào môi trường triển khai.

SangRental là website cho thuê xe máy và ô tô tại Đà Nẵng, gồm website khách hàng, trang quản trị và API dùng chung. Dự án đang phát triển; mức độ hoàn thiện và kiểm thử khác nhau theo từng chức năng, chưa coi toàn hệ thống là sẵn sàng production.

## Website hoạt động như thế nào?

- **Khách hàng:** xem trang chủ, danh sách và chi tiết mẫu xe, bài viết, ưu đãi, album và đánh giá; xem báo giá, gửi yêu cầu liên hệ và thực hiện các bước đặt xe trên giao diện. Khách chọn **mẫu xe**, không chọn biển số hoặc xe vật lý. Yêu cầu liên hệ chỉ tạo inquiry, không giữ xe hay thu tiền.
- **Đặt xe:** hệ thống có các thành phần cho booking, thanh toán và giao nhận đang được phát triển. Booking giữ chỗ 15 phút; chỉ xác nhận khi backend đã xác minh khoản thanh toán cần thiết và phân bổ xe thành công. Không xem báo giá, yêu cầu liên hệ hay thao tác trên giao diện là xác nhận thanh toán hoặc đặt xe thành công.
- **Quản trị:** đăng nhập qua HTTPS; quản lý danh mục, mẫu xe và ảnh, giá, voucher, kho xe và bảo trì. Menu còn có đơn đặt xe, đối soát, xe đang thuê, khách hàng, nhân viên, liên hệ, nội dung website và cài đặt. Việc xuất hiện trong menu không đồng nghĩa chức năng đã hoàn thiện hoặc được nghiệm thu đầy đủ.
- **Dữ liệu:** API xử lý nghiệp vụ và quyền truy cập, lưu dữ liệu vào SQL Server; website và Admin gọi API. Một số chức năng cần cấu hình dịch vụ bên ngoài, dữ liệu phù hợp và các cờ tính năng. Xem [tiến độ](docs/PROJECT_STATUS.md) và [checkpoint](docs/CURRENT_TASK.md) để biết giới hạn đã ghi nhận; không xem kết quả kiểm thử cũ là kết quả hiện tại.

## Cấu trúc

| Đường dẫn | Vai trò |
| --- | --- |
| `frontend/` | Website khách hàng: Next.js, React, TypeScript, Tailwind CSS. |
| `admin/sangrental-admin/` | Giao diện quản trị Next.js hiện sử dụng. |
| `admin/SangRental.Admin/` | Admin Blazor cũ, giữ lại để tham khảo. |
| `backend/` | ASP.NET Core API .NET 10 cùng Domain, Application và Infrastructure; EF Core và SQL Server. |
| `tests/`, `scripts/` | Kiểm thử và công cụ phát triển. |
| `docs/` | Đặc tả, kiến trúc, quyết định và tiến độ. |

## Chuẩn bị môi trường

Cần .NET SDK theo [global.json](global.json), Node.js 24.x, npm, SQL Server và Caddy cho HTTPS proxy. Có thể dùng Docker Desktop với [compose.yaml](compose.yaml): container SQL Server Developer chỉ mở `127.0.0.1:1436` và dùng volume `sangrental_sql_data`. Compose yêu cầu `MSSQL_SA_PASSWORD` trong môi trường hoặc file `.env` cục bộ. Bảo vệ mật khẩu và volume; không xóa volume nếu cần giữ dữ liệu.

Chạy tại thư mục gốc trong PowerShell:

```powershell
dotnet restore SangRental.slnx
dotnet tool restore
npm --prefix frontend ci
npm --prefix admin/sangrental-admin ci
```

Cấu hình chuỗi kết nối API bằng .NET User Secrets hoặc biến môi trường. Tham khảo [backend/.env.example](backend/.env.example) và [frontend/.env.example](frontend/.env.example); file ví dụ backend không được .NET tự nạp. Script `scripts/set-database-secret.ps1` nhập mật khẩu ẩn và thiết lập kết nối `SangRentalDb` trên SQL local cổng 1436; kiểm tra database đích trước khi dùng. Không đưa mật khẩu vào lệnh hoặc file được Git theo dõi.

Database cần schema phù hợp với code. Kiểm tra database và migration trước khi vận hành; không tự áp migration vào database chưa được phép. Cờ `--test-database` trỏ tới `SangRentalAdminNextTest_20261206` trên SQL local, không phải `sangtest`; không tự giả định database đó đã được tạo hoặc có schema phù hợp.

Để dùng HTTPS local, thiết lập và tin cậy chứng chỉ development của API (`dotnet dev-certs https --trust`) và CA của Caddy theo môi trường của bạn. Không tắt kiểm tra chứng chỉ. Chi tiết tại [hướng dẫn Admin](admin/sangrental-admin/DEVELOPMENT.vi.md).

## Chạy local

Chạy mỗi khối dưới đây trong một terminal riêng tại thư mục gốc. API phải kết nối được database đã chuẩn bị. Script API dưới đây dùng User Secrets, yêu cầu SQL local cổng 1436 và chuyển database sang **`sangtest`**; đồng thời bật nhiều cờ tính năng. Chỉ chạy khi đã xác nhận đúng database và cấu hình dịch vụ liên quan.

**API:**

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\run-api-sangtest.ps1
```

Hoặc dùng cấu hình kết nối API hiện có, không tự chuyển sang `sangtest`:

```powershell
dotnet run --project backend/SangRental.Api --no-launch-profile -- --urls https://localhost:7261 --environment Development
```

API: https://localhost:7261; kiểm tra `/health/live`, `/health/ready` và `/openapi/v1.json`. Readiness không xác nhận toàn bộ migration hoặc chức năng nghiệp vụ.

**Website khách:**

```powershell
$env:API_BASE_URL = 'https://localhost:7261'
$env:CATALOG_MEDIA_BASE_URL = 'https://localhost:7261'
$env:NODE_USE_SYSTEM_CA = '1'
npm --prefix frontend run dev -- --port 3000
```

Website chạy tại http://localhost:3000. Các tính năng xác thực khách và liên kết trả về cần cấu hình bổ sung và HTTPS; proxy khách được cấu hình tại https://localhost:7448:

```powershell
caddy run --config scripts/Caddyfile.customer-local
```

**Admin Next.js:**

```powershell
$env:SANGRENTAL_API_ORIGIN = 'https://localhost:7261'
$env:NODE_USE_SYSTEM_CA = '1'
npm --prefix admin/sangrental-admin run dev -- --port 3001
```

**Proxy Admin:**

```powershell
$env:SANGRENTAL_ADMIN_HOST = 'localhost:7443'
$env:SANGRENTAL_API_UPSTREAM = 'https://localhost:7261'
$env:SANGRENTAL_NEXT_UPSTREAM = 'localhost:3001'
caddy run --config admin/sangrental-admin/Caddyfile
```

Đăng nhập tại https://localhost:7443/account/login bằng tài khoản được cấp cho đúng database. Proxy định tuyến `/auth/*`, `/api/*`, `/media/*` đến API và các đường dẫn còn lại đến Admin. Cấu hình Caddy mẫu mặc định có admin API; khi chạy đồng thời hai tiến trình Caddy, kiểm tra cấu hình và cổng quản trị để tránh xung đột. Dừng từng tiến trình bằng `Ctrl+C` trong terminal tương ứng.

## Kiểm tra

Sau khi cài dependency, có thể kiểm tra phần mã đã thay đổi bằng các lệnh phù hợp:

```powershell
dotnet build SangRental.slnx --no-restore
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run build
npm --prefix admin/sangrental-admin run lint
npm --prefix admin/sangrental-admin run build
npm --prefix admin/sangrental-admin run typecheck
```

Các runner tích hợp trong `tests/` có thể ghi fixture hoặc audit vào database test. Đọc hướng dẫn và xác minh database đích trước khi chạy; xem [ma trận kiểm thử](docs/testing/TEST_MATRIX.md). Không dùng dữ liệu khách hàng thật cho kiểm thử.

## Git và dữ liệu local

[.gitignore](.gitignore) loại các thư mục build .NET/Next.js, `node_modules`, log, kết quả kiểm thử, `artifacts/`, cấu hình `.env` local, file database/backup, khóa riêng, `secrets.json` và thư mục `/private-media/`, `/private-documents/` ở gốc. Các file `.env.example` và `.env.*.example` được phép theo dõi, chỉ chứa giá trị mẫu không nhạy cảm.

Quy tắc ignore không loại file đã được Git theo dõi trước đó; dùng `git status` và `git check-ignore -v <đường-dẫn>` để kiểm tra. Không coi `.gitignore` là cơ chế bảo vệ secrets hoặc sao lưu: cấu hình, media và dữ liệu bị ignore không tự có trên máy khác sau khi clone. Một số thư mục tạm khác cũng không mặc nhiên bị ignore; kiểm tra trước khi thêm file vào Git.

## Tài liệu và ghi công

Xem [mục lục tài liệu](docs/README.md), [kiến trúc](docs/architecture/ARCHITECTURE.md), [schema](docs/architecture/DATABASE_SCHEMA.md), [đặc tả](docs/specifications/SangRental_DacTa_ChiTiet_v2_7.md) và [quy chuẩn UI/UX](docs/specifications/SangRental_UIUX_SweetAlert2_FontAwesome_Standard.md).

Admin Next.js sử dụng DropX Admin của [DataDropX](https://datadropx.net); xem [LICENSE](admin/sangrental-admin/LICENSE).
