# Chạy Admin Next.js trong môi trường phát triển

Admin và API cần được truy cập cùng origin HTTPS. Không đăng nhập trực tiếp qua HTTP cổng 3001: route `/auth` tại Next.js bị chặn, cookie xác thực yêu cầu HTTPS. Website khách có thể tiếp tục chạy ở cổng 3000.

Ví dụ dưới đây dùng API HTTPS cổng 7261, Next.js nội bộ cổng 3001 và Caddy HTTPS cổng 7443. Caddy phải được cài riêng và có trong PATH; chỉ sử dụng trên máy phát triển tin cậy. Chứng chỉ HTTPS của ASP.NET Core và Caddy phải được hệ điều hành/Node tin cậy. Không tắt kiểm tra chứng chỉ.

1. Trong terminal 1 tại gốc repository, khởi chạy API với cấu hình Development và database đã được xác nhận phù hợp với schema hiện tại:

```powershell
dotnet run --project backend/SangRental.Api --no-launch-profile -- --test-database --urls https://localhost:7261 --environment Development
```

2. Trong terminal 2, khởi chạy Next.js; biến này là địa chỉ HTTPS của API mà process Next.js sử dụng để kiểm tra session:

```powershell
$env:SANGRENTAL_API_ORIGIN = 'https://localhost:7261'
$env:NODE_USE_SYSTEM_CA = '1'
npm --prefix admin/sangrental-admin run dev -- --port 3001
```

3. Trong terminal 3, chạy Caddy từ gốc repository:

```powershell
$env:SANGRENTAL_ADMIN_HOST = 'localhost:7443'
$env:SANGRENTAL_API_UPSTREAM = 'https://localhost:7261'
$env:SANGRENTAL_NEXT_UPSTREAM = 'localhost:3001'
caddy run --config admin/sangrental-admin/Caddyfile
```

Mở `https://localhost:7443/account/login`, không mở cổng 3001 để đăng nhập. Caddy có thể yêu cầu cài và tin cậy chứng chỉ CA local; thực hiện theo hướng dẫn chính thức của Caddy và chính sách máy. Nếu API dùng chứng chỉ phát triển ASP.NET chưa được tin cậy, thiết lập chứng chỉ bằng công cụ .NET phù hợp với môi trường trước khi chạy proxy. Phiên kiểm thử trước đã xác minh HTTPS, đăng nhập và đăng xuất bằng tài khoản test tạm, cùng cookie Secure, HttpOnly và SameSite Strict. Các kiểm thử này không xác nhận hệ thống đã sẵn sàng vận hành; cần kiểm tra lại sau khi khởi động.

Trên máy này Caddy 2.11.9 được cài qua WinGet; nếu terminal chưa nhận PATH mới, dùng đường dẫn `C:\Users\shin\AppData\Local\Microsoft\WinGet\Packages\CaddyServer.Caddy_Microsoft.Winget.Source_8wekyb3d8bbwe\caddy.exe`. CA local của Caddy đã được tin cậy trong kho chứng chỉ người dùng Windows. `--test-database` chỉ cho phép SQL local cổng 1436 và cố định `SangRentalAdminNextTest_20261206`; credential SQL lấy từ user-secrets hiện có. `NODE_USE_SYSTEM_CA` cho Node sử dụng chứng chỉ tin cậy của hệ điều hành, không tắt xác minh TLS.

Database test riêng `SangRentalAdminNextTest_20261206` đã được phê duyệt và khởi tạo trên `127.0.0.1,1436`. Sau khi build bản mới, lệnh trên sẽ dùng đúng database này mà không thay đổi cấu hình database cũ. Tạo tài khoản development trong terminal tương tác tại gốc repository bằng:

```powershell
dotnet run --project backend/SangRental.Api --no-build --no-launch-profile -- --test-database --provision-admin --environment Development
```

Nhập tên tài khoản (ví dụ `admin-dev`), sau đó nhập mật khẩu hai lần khi được hỏi; mật khẩu không hiện trên màn hình. Chọn mật khẩu có ít nhất 6 ký tự, gồm chữ hoa, chữ thường và chữ số. Không đưa mật khẩu vào dòng lệnh hoặc repository.

Chỉ chạy provisioning nếu tài khoản chưa tồn tại; lệnh này tạo tài khoản mới, không đặt lại mật khẩu tài khoản cũ. Để dừng môi trường, nhấn Ctrl+C trong từng terminal đang chạy Caddy, Next.js và API.

Đăng nhập/đăng xuất có ghi audit. Chỉ kiểm thử trên database test và trong phạm vi được người dùng cho phép; không tự chạy migration hoặc seed.
