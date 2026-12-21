# Quy chuẩn phân trang Admin

- Các màn hình Admin mới và hiện có dùng `components/ui/pagination.tsx` cho bộ điều khiển phân trang.
- Mặc định 15 phần tử mỗi trang; cho phép chọn 15, 25, 50 hoặc 100. Khi đổi số lượng hoặc bộ lọc, trở về trang 1.
- Hiển thị trang hiện tại, nút trang trước và trang sau; vô hiệu hóa nút khi không có trang tương ứng. Các nút và ô chọn có nhãn truy cập và dùng được bằng bàn phím.
- Phân trang phía máy chủ phải áp dụng số lượng được chọn cho truy vấn, có thứ tự ổn định và xác định chính xác còn trang sau. Với dữ liệu đã tải toàn bộ, áp dụng số lượng khi cắt danh sách.
- Giữ trạng thái tải và lỗi rõ ràng, không báo trang cuối dựa trên dữ liệu chưa tải; đảm bảo thay đổi dữ liệu hoặc bộ lọc không khiến người dùng bị kẹt ở trang rỗng.
