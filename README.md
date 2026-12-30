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
| `database/` | Vị trí đặt bản sao lưu SQL Server `sangtest.bak` để khôi phục database local. |
| `tests/`, `scripts/` | Kiểm thử và công cụ phát triển. |
| `docs/` | Đặc tả, kiến trúc, quyết định và tiến độ. |

## Chuẩn bị môi trường

Hướng dẫn dưới đây dành cho **Windows và PowerShell**, chạy lệnh từ thư mục gốc sau khi clone repository. Cần .NET SDK 10.0.400 hoặc phiên bản tương thích theo [global.json](global.json), Node.js 24.x kèm npm, Docker Desktop với Docker Compose, và Caddy có trong `PATH`. Mở Docker Desktop trước khi chạy database. Kiểm tra công cụ bằng `dotnet --version`, `node --version`, `npm --version`, `docker compose version` và `caddy version`.

[compose.yaml](compose.yaml) chạy SQL Server 2022 Developer, chỉ mở `127.0.0.1:1436` và lưu dữ liệu trong volume `sangrental_sql_data`. Không xóa volume nếu cần giữ dữ liệu.

Chạy tại thư mục gốc trong PowerShell:

```powershell
dotnet restore SangRental.slnx
dotnet tool restore
npm --prefix frontend ci
npm --prefix admin/sangrental-admin ci
```

Cấu hình kết nối API bằng .NET User Secrets; các bước bên dưới sử dụng database **`sangtest`** trên SQL local cổng 1436. Tham khảo [backend/.env.example](backend/.env.example) và [frontend/.env.example](frontend/.env.example); file ví dụ backend không được .NET tự nạp. Không đưa mật khẩu vào lệnh hoặc file được Git theo dõi.

Database cần schema phù hợp với code. Kiểm tra database và migration trước khi vận hành; không tự áp migration vào database chưa được phép.

## Khôi phục database local từ bản sao lưu

Repository theo dõi bản sao lưu SQL Server `database/sangtest.bak`. Sau khi clone, kiểm tra file tồn tại; nếu thiếu, lấy bản được phép chia sẻ từ người quản lý dự án. Chỉ chia sẻ backup đã kiểm tra dữ liệu cá nhân, tài khoản và thông tin nhạy cảm; tài khoản trải nghiệm trực tuyến không mặc nhiên dùng được cho database local.

Tạo file `.env` tại gốc repository, điền mật khẩu mạnh do bạn tự chọn vào dòng dưới đây (không giữ nguyên phần trong dấu `< >`):

```dotenv
MSSQL_SA_PASSWORD=<mat-khau-SQL-cua-ban>
```

Mật khẩu phải đáp ứng chính sách độ phức tạp của SQL Server. Không gửi file `.env` hay mật khẩu lên Git. Nếu volume SQL đã tồn tại, mật khẩu đăng nhập là mật khẩu đã thiết lập khi khởi tạo volume; đổi `.env` sau đó không tự đổi mật khẩu SQL. Cần đủ dung lượng để khôi phục backup.

1. Tại gốc repository, khởi động SQL Server và đợi container sẵn sàng (trạng thái `Up` chưa đảm bảo SQL đã nhận kết nối):

   ```powershell
   docker compose up -d sqlserver
   docker compose ps
   ```

2. Sao chép backup vào container; đây là bản sao, không thay đổi file gốc:

   ```powershell
   docker cp .\database\sangtest.bak sangrental-sqlserver:/var/opt/mssql/backup-sangtest.bak
   ```

3. Mở SQL client trong container và nhập mật khẩu `sa` khi được hỏi:

   ```powershell
   docker exec -it sangrental-sqlserver /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -C
   ```

   Trong dấu nhắc `sqlcmd`, kiểm tra database đích chưa tồn tại và đọc tên logic của các file trong backup:

   ```sql
   SELECT name FROM sys.databases WHERE name = N'sangtest';
   GO
   RESTORE FILELISTONLY FROM DISK = N'/var/opt/mssql/backup-sangtest.bak';
   GO
   ```

4. Nếu `sangtest` đã tồn tại, **dừng lại** và chọn database đích khác sau khi kiểm tra; không dùng `WITH REPLACE`. Nếu chưa có, thay `<ten-logic-data>` và `<ten-logic-log>` bằng các giá trị `LogicalName` thực tế trong kết quả bước 3 (tương ứng file dữ liệu `D` và log `L`), rồi chạy:

   ```sql
   RESTORE DATABASE [sangtest]
   FROM DISK = N'/var/opt/mssql/backup-sangtest.bak'
   WITH MOVE N'<ten-logic-data>' TO N'/var/opt/mssql/data/sangtest.mdf',
        MOVE N'<ten-logic-log>' TO N'/var/opt/mssql/data/sangtest_log.ldf',
        RECOVERY;
   GO
   SELECT name, state_desc FROM sys.databases WHERE name = N'sangtest';
   GO
   EXIT
   ```

   Nếu backup có nhiều file dữ liệu hoặc log, cần thêm một `MOVE` cho từng `LogicalName` và đường dẫn đích riêng. Không ghi đè các file database hiện có. SQL Server đích phải hỗ trợ phiên bản tạo backup; bước `RESTORE FILELISTONLY` sẽ báo lỗi nếu backup không đọc được.

5. Cấu hình thông tin kết nối local cho API. Script đầu yêu cầu tên SQL user (nhấn Enter để dùng `sa`) và mật khẩu đã đặt ở trên; mật khẩu được nhập ẩn. Sau đó chạy tiếp khối chuẩn hóa: script khởi động hiện yêu cầu khóa `Data Source` và `Initial Catalog` trong User Secrets, trong khi script tạo secret lưu bằng tên khác.

   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\set-database-secret.ps1
   ```

   ```powershell
   $secretFile = Join-Path $env:APPDATA 'Microsoft/UserSecrets/SangRental-Api-development/secrets.json'
   $secretData = Get-Content -Raw -LiteralPath $secretFile | ConvertFrom-Json
   $oldConnection = New-Object System.Data.Common.DbConnectionStringBuilder
   $oldConnection.set_ConnectionString($secretData.'ConnectionStrings:SangRental')
   $newConnection = New-Object System.Data.Common.DbConnectionStringBuilder
   $newConnection['Data Source'] = $oldConnection['Server']
   $newConnection['Initial Catalog'] = 'sangtest'
   $newConnection['Encrypt'] = $oldConnection['Encrypt']
   $newConnection['TrustServerCertificate'] = $oldConnection['TrustServerCertificate']
   $newConnection['User ID'] = $oldConnection['User ID']
   $newConnection['Password'] = $oldConnection['Password']
   @{ 'ConnectionStrings:SangRental' = $newConnection.get_ConnectionString() } | ConvertTo-Json -Compress | dotnet user-secrets set --project backend/SangRental.Api
   $oldConnection.Clear(); $newConnection.Clear()
   Remove-Variable secretData, oldConnection, newConnection
   ```

Sau đó chạy API bằng `scripts/run-api-sangtest.ps1` theo phần **Chạy local**. Kiểm tra `/health/ready`, schema và migration trước khi sử dụng; bản backup, tài khoản local, media và các dịch vụ bên ngoài chưa được xác minh tương thích chỉ từ việc có file `.bak`. Bản backup trong container là bản sao riêng, hãy quản lý theo chính sách dữ liệu của môi trường.

Để dùng HTTPS local, chạy `dotnet dev-certs https --trust` và chấp thuận chứng chỉ development khi được hỏi. Caddy cũng cần CA local được tin cậy: sau khi khởi động proxy Admin ở bước dưới, chạy `caddy trust` trong terminal khác và chấp thuận yêu cầu của Windows nếu có. Không tắt kiểm tra chứng chỉ.

## Chạy local

Chạy mỗi khối dưới đây trong một terminal riêng tại thư mục gốc. API phải kết nối được database đã chuẩn bị. Script API dưới đây dùng User Secrets, yêu cầu SQL local cổng 1436 và chuyển database sang **`sangtest`**; đồng thời bật nhiều cờ tính năng. Chỉ chạy khi đã xác nhận đúng database và cấu hình dịch vụ liên quan.

**API:**

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\run-api-sangtest.ps1
```

API: https://localhost:7261; kiểm tra `/health/live`, `/health/ready` và `/openapi/v1.json`. Readiness không xác nhận toàn bộ migration hoặc chức năng nghiệp vụ.

**Website khách:**

```powershell
$env:API_BASE_URL = 'https://localhost:7261'
$env:CATALOG_MEDIA_BASE_URL = 'https://localhost:7261'
$env:NODE_USE_SYSTEM_CA = '1'
$env:CUSTOMER_IDENTITY_UI_ENABLED = 'true'
npm --prefix frontend run dev -- --port 3000
```

Website chạy tại http://localhost:3000. Xác thực khách và liên kết trả về cần HTTPS; sau khi proxy Admin đã khởi tạo và CA Caddy đã được tin cậy, chạy thêm proxy khách trong terminal riêng:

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

**Google Maps cho trang Định vị xe:** tạo Google Cloud project, bật billing và Maps JavaScript API, tạo browser API key và giới hạn key cho API này cùng các website referrer của Admin. Trong `admin/sangrental-admin/.env.local`, thêm `GOOGLE_MAPS_BROWSER_KEY=<key-cua-ban>`; có thể thêm `GOOGLE_MAPS_MAP_ID=<map-id>` cho bản đồ của project. Nếu không đặt map ID, ứng dụng dùng `DEMO_MAP_ID` để phát triển. Khởi động lại Admin sau khi cấu hình. Key này được trình duyệt sử dụng nên phải hạn chế referrer, không dùng key server hoặc key không giới hạn. Khi chưa cấu hình key, trang dùng OpenStreetMap. Xem [hướng dẫn key của Google](https://developers.google.com/maps/documentation/javascript/get-api-key). Marker xe vẫn hiển thị vị trí mô phỏng.

Thứ tự gợi ý: chạy SQL và khôi phục database, khởi động API, hai frontend, proxy Admin, tin cậy CA Caddy, rồi proxy khách. Nếu chưa có tài khoản Admin local hợp lệ, liên hệ người cung cấp backup; tài khoản trực tuyến ở đầu README không bảo đảm có trong backup. Giao diện đặt xe cần `BOOKING_UI_ENABLED=true`; Google đăng nhập, email, bản đồ, thanh toán và các tích hợp khác cần cấu hình riêng. Không bật hoặc xem các tích hợp là đã hoạt động khi chưa kiểm thử.

Database backup không chứa file ảnh đã tải lên. Môi trường Development lưu media mặc định trong `artifacts/media`, thư mục này bị Git bỏ qua; cần nguồn media được phép chia sẻ nếu muốn hiển thị các ảnh có sẵn. Dữ liệu và dịch vụ ngoài trên máy mới có thể khác trang trực tuyến.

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

[.gitignore](.gitignore) loại các thư mục build .NET/Next.js, `node_modules`, log, kết quả kiểm thử, `artifacts/`, cấu hình `.env` local, file database/backup, khóa riêng, `secrets.json` và thư mục `/private-media/`, `/private-documents/` ở gốc. Ngoại lệ `database/sangtest.bak` được Git theo dõi. Các file `.env.example` và `.env.*.example` được phép theo dõi, chỉ chứa giá trị mẫu không nhạy cảm.

Quy tắc ignore không loại file đã được Git theo dõi trước đó; dùng `git status` và `git check-ignore -v <đường-dẫn>` để kiểm tra. Không coi `.gitignore` là cơ chế bảo vệ secrets hoặc sao lưu: cấu hình, media và dữ liệu bị ignore không tự có trên máy khác sau khi clone. Một số thư mục tạm khác cũng không mặc nhiên bị ignore; kiểm tra trước khi thêm file vào Git.

## Tài liệu và ghi công

Xem [mục lục tài liệu](docs/README.md), [kiến trúc](docs/architecture/ARCHITECTURE.md), [schema](docs/architecture/DATABASE_SCHEMA.md), [đặc tả](docs/specifications/SangRental_DacTa_ChiTiet_v2_7.md) và [quy chuẩn UI/UX](docs/specifications/SangRental_UIUX_SweetAlert2_FontAwesome_Standard.md).

Admin Next.js sử dụng DropX Admin của [DataDropX](https://datadropx.net); xem [LICENSE](admin/sangrental-admin/LICENSE).
