# Điều chỉnh menu và chọn mẫu xe trong kho — 21/11/2026

## Mục đích

Sắp xếp menu theo khu vực điều hành/nội dung website và giúp người quản trị chọn mẫu xe theo tên khi thêm xe vào kho.

## File thay đổi

- `admin/SangRental.Admin/Components/Layout/MainLayout.razor`
- `admin/SangRental.Admin/Components/Pages/Fleet.razor`
- `admin/SangRental.Admin/Components/Pages/FleetForm.razor`
- `docs/PROGRESS_LOG.md`
- File này.

Không xóa file, không thêm package hoặc migration.

## Trước và sau

- Menu cũ nhóm chức năng theo cấu trúc kỹ thuật; menu mới phân biệt điều hành cho thuê và nội dung website.
- Form thêm xe yêu cầu nhập ID mẫu; form mới chọn tên mẫu đang hoạt động. Giá trị gửi đến backend vẫn là ID và service hiện có tiếp tục kiểm tra.
- Nhãn trang đội xe đổi thành kho xe. Trạng thái sẵn sàng không được coi là bằng chứng còn trống theo thời gian thuê.

## Luồng ảnh hưởng

Trang `/fleet` tải danh sách mẫu đang hoạt động để truyền cho form. Tạo xe, quyền, audit và kiểm tra ban đầu vẫn dùng service hiện tại. Phần công bố/ẩn và quy trình từng bước chưa hoàn thành.

## Kiểm thử

Sau khi dừng tiến trình Admin đang chạy: `dotnet build admin/SangRental.Admin --no-restore`; chạy Admin với `--test-database`, đăng nhập, vào `/fleet`, chọn một mẫu và tạo xe nháp bằng dữ liệu thử. Kiểm tra lỗi xác thực, mẫu không hoạt động, màn hình nhỏ và quyền truy cập. Chưa thực hiện các kiểm thử này trong lượt thay đổi.

## Rollback

Khôi phục riêng các phần thay đổi nêu trên trong ba file Admin, giữ các thay đổi đã tồn tại trước đó; không dùng `git checkout` toàn bộ file vì workspace có thay đổi chưa commit. Không cần rollback database.
