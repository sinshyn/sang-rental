# Tên hãng không phân biệt hoa thường

- Khi tạo hãng, bỏ khoảng trắng đầu/cuối, viết hoa chữ cái đầu và giữ nguyên phần còn lại. Kiểm tra tên đã tồn tại không phân biệt hoa thường, phân biệt dấu; khóa giao dịch ngăn hai yêu cầu tạo đồng thời qua ứng dụng.
- Hiển thị chữ cái đầu viết hoa cho tên hãng cũ trong danh mục, lựa chọn admin và catalog công khai. Không sửa hoặc gộp các bản ghi trùng đang tồn tại; cần rà soát liên kết mẫu xe trước khi xử lý dữ liệu cũ.
- Không thêm package hoặc migration. Không có ràng buộc duy nhất ở SQL cho các ghi trực tiếp ngoài ứng dụng; cần xử lý dữ liệu trùng và review schema trước khi tăng cường ở database.
- Build solution `dotnet build SangRental.slnx --no-restore -p:OutputPath=../../artifacts/brand-check/ -p:UseAppHost=false` đạt 0 lỗi/cảnh báo. Bổ sung kiểm tra integration nhưng chưa chạy SQL/browser; không ghi database trong phiên này.
