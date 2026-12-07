# Tinh giản tài liệu kiến trúc

Trạng thái: IN_PROGRESS

- Đã sao lưu, đối chiếu SHA-256 12 bản gốc; tinh giản 4 tài liệu active, thay 2 proposal bằng schema/ERD theo code.
- Dung lượng 6 tài liệu active trước: 112014 byte; sau: 35129 byte.
- Mapping và trạng thái tra cứu ở [mục lục](../README.md); hash gốc: [ARCHITECTURE_REDUCTION_SHA256.json](ARCHITECTURE_REDUCTION_SHA256.json).
- NEED_REVIEW: schema ContentMedia trên database, hợp đồng API baseline, triển khai production và cache thực tế chưa xác minh.
- Các bản archive được giữ nguyên byte, các liên kết tương đối lịch sử bên trong có thể cần tra theo mục lục.
- Không chạy SQL, migration, build, test, restore hoặc install.
- Đang kiểm tra tham chiếu trực tiếp và tính toàn vẹn cuối.
