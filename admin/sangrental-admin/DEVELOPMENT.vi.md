# SangRental

SangRental là hệ thống cho thuê xe máy và ô tô tại Đà Nẵng, gồm website khách hàng, API và giao diện quản trị. Dự án đang phát triển, chưa sẵn sàng vận hành production.

## Trạng thái

Website có trang chủ, danh sách và chi tiết mẫu xe, cùng giao diện báo giá. Backend và Admin đã triển khai một phần quản lý danh mục, hình ảnh, giá, voucher, đội xe và bảo trì. Admin Next.js đang được chuyển đổi từ Blazor và chưa nghiệm thu đầy đủ. Booking, thanh toán, phân bổ và nhận/trả xe chưa hoàn thiện; một số màn quản trị còn chờ tích hợp.

Xem [tiến độ](docs/PROJECT_STATUS.md) và [checkpoint](docs/CURRENT_TASK.md) để biết chi tiết và giới hạn kiểm thử.

## Cấu trúc

- `frontend/`: website khách hàng bằng Next.js, React, TypeScript và Tailwind CSS.
- `admin/sangrental-admin/`: Admin Next.js đang phát triển, sử dụng DropX.
- `admin/SangRental.Admin/`: Admin Blazor hiện có.
- `backend/`: ASP.NET Core API và các lớp Domain, Application, Infrastructure.
- `tests/`: kiểm thử tích hợp và nghiệp vụ; `scripts/`: công cụ phát triển.
- `docs/`: đặc tả, kiến trúc, quyết định và tiến độ.

Backend sử dụng .NET 10, EF Core và SQL Server. SweetAlert2 là thư viện thông báo; Font Awesome là thư viện icon chính.

## Chuẩn bị

Cần .NET SDK theo `global.json`, Node.js 24.x, npm, SQL Server và Caddy. Cấu hình database bằng .NET user-secrets hoặc biến môi trường; tham khảo `backend/.env.example` và tài liệu triển khai. Không đưa thông tin xác thực thật vào repository.

```powershell
dotnet restore SangRental.slnx
dotnet tool restore
npm --prefix frontend ci
npm --prefix admin/sangrental-admin ci
```

Database cần schema tương thích với các migration hiện tại. Xác minh database đích và review migration trước khi áp dụng. Tùy chọn `--test-database` hiện cố định `SangRentalAdminNextTest_20261206` trên SQL local cổng 1436 và không tự tạo schema.

## Chạy phát triển

Chạy mỗi dịch vụ trong một terminal tại gốc repository. Cần thiết lập kết nối database và tin cậy chứng chỉ HTTPS của API, Caddy trước khi chạy.

**API:**

```powershell
dotnet run --project backend/SangRental.Api --no-launch-profile -- --urls https://localhost:7261 --environment Development
```

API dùng chuỗi kết nối đã cấu hình; thêm `--test-database` nếu dùng database test cố định ở trên. Với cấu hình local `sangtest` đã chuẩn bị user-secrets, có thể chạy `powershell -ExecutionPolicy Bypass -File .\scripts\run-api-sangtest.ps1`.

Swagger: https://localhost:7261/swagger/index.html; OpenAPI: https://localhost:7261/openapi/v1.json. Kiểm tra API tại `/health/live` và `/health/ready`; readiness không xác nhận migration đã đầy đủ.

**Admin Next.js:**

```powershell
$env:SANGRENTAL_API_ORIGIN = 'https://localhost:7261'
$env:NODE_USE_SYSTEM_CA = '1'
npm --prefix admin/sangrental-admin run dev -- --port 3001
```

**Caddy:**

```powershell
$env:SANGRENTAL_ADMIN_HOST = 'localhost:7443'
$env:SANGRENTAL_API_UPSTREAM = 'https://localhost:7261'
$env:SANGRENTAL_NEXT_UPSTREAM = 'localhost:3001'
caddy run --config admin/sangrental-admin/Caddyfile
```

Đăng nhập tại https://localhost:7443/account/login; không dùng cổng 3001 để đăng nhập. Chi tiết chứng chỉ và tài khoản phát triển nằm trong `admin/sangrental-admin/DEVELOPMENT.vi.md`.

**Website khách:**

```powershell
$env:API_BASE_URL = 'https://localhost:7261'
$env:CATALOG_MEDIA_BASE_URL = 'https://localhost:7261'
$env:NODE_USE_SYSTEM_CA = '1'
npm --prefix frontend run dev -- --port 3000
```

Mở http://localhost:3000 hoặc http://localhost:3000/xe. Website cần API và dữ liệu catalog phù hợp.

## Kiểm tra

```powershell
dotnet build SangRental.slnx --no-restore
npm --prefix frontend run lint
npm --prefix frontend run typecheck
npm --prefix frontend run build
npm --prefix admin/sangrental-admin run lint
npm --prefix admin/sangrental-admin run build
npm --prefix admin/sangrental-admin run typecheck
```

Kiểm thử tích hợp có thể ghi fixture hoặc audit vào database test; xác minh database đích trước khi chạy. Kết quả kiểm thử lịch sử không đảm bảo trạng thái môi trường hiện tại.

## Tài liệu và ghi công

Xem mục lục tại `docs/README.md`, kiến trúc và schema tại `docs/architecture/`, đặc tả tại `docs/specifications/`, và ma trận kiểm thử tại `docs/testing/`.

Admin Next.js sử dụng DropX Admin của [DataDropX](https://datadropx.net). Giữ ghi công và tuân theo giấy phép tại `admin/sangrental-admin/LICENSE`.

