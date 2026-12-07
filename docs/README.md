# Mục lục tài liệu SangRental

Các file ngữ cảnh, tiến độ và checkpoint ở gốc `docs/` hiện đang để trống. Lịch sử tiến độ nằm trong [PROGRESS_LOG.md](planning/PROGRESS_LOG.md).

## Đặc tả và quy chuẩn

- [REQUIREMENTS.md](specifications/REQUIREMENTS.md)
- [SangRental_Codex_Master_Prompt_v2_7.md](specifications/SangRental_Codex_Master_Prompt_v2_7.md)
- [SangRental_DacTa_ChiTiet_v2_7.md](specifications/SangRental_DacTa_ChiTiet_v2_7.md)
- [SangRental_UIUX_SweetAlert2_FontAwesome_Standard.md](specifications/SangRental_UIUX_SweetAlert2_FontAwesome_Standard.md)
- [UIUX_V27_ADDENDUM.md](specifications/UIUX_V27_ADDENDUM.md)

## Kiến trúc, cơ sở dữ liệu và API — tài liệu hiện hành

- [ARCHITECTURE.md](architecture/ARCHITECTURE.md)
- [DATABASE_SCHEMA.md](architecture/DATABASE_SCHEMA.md) · [DATABASE_ERD.md](architecture/DATABASE_ERD.md)
- [API_CONTRACTS.md](architecture/API_CONTRACTS.md)
- [DEPLOYMENT.md](architecture/DEPLOYMENT.md) · [SECURITY_PRIVACY.md](architecture/SECURITY_PRIVACY.md)
- [FLEET_LIFECYCLE_CONTRACT.md](architecture/FLEET_LIFECYCLE_CONTRACT.md) · [MEDIA_STORAGE_R2.md](architecture/MEDIA_STORAGE_R2.md)

## Quyết định và câu hỏi OPEN

- [DECISIONS.md](decisions/DECISIONS.md)
- [OPEN_QUESTIONS.md](decisions/OPEN_QUESTIONS.md)
- [PHASE_3_SCHEMA_DECISION_LOG.md](decisions/PHASE_3_SCHEMA_DECISION_LOG.md)

## Thiết kế và Stitch

- [DESIGN_SYSTEM.md](design/DESIGN_SYSTEM.md)
- [desktop.html](design/desktop.html)
- [mobile.html](design/mobile.html)
- [Bộ giao diện admin](design/admin-UI/tailwindadmin-react-v1.0.0/README.md)

## Kế hoạch và tiến độ

- [list-todo.md](planning/AI-Plan/list-todo.md)
- [PLAN_landing_catalog_inquiry_booking.md](planning/AI-Plan/PLAN_landing_catalog_inquiry_booking.md)
- [PROGRESS_LOG.md](planning/PROGRESS_LOG.md)
- [PROJECT_RULES.md](planning/PROJECT_RULES.md)
- [STATUS_UNIFICATION_REQUIREMENTS.md](planning/STATUS_UNIFICATION_REQUIREMENTS.md)
- [TASK_BOARD.md](planning/TASK_BOARD.md)

## Kiểm thử

- [TEST_MATRIX.md](testing/TEST_MATRIX.md)
- [TESTING_IDENTITY_CATALOG.md](testing/TESTING_IDENTITY_CATALOG.md)

## Cần xem xét phân loại

- [BASELINE_REVIEW_2026_11_11.md](review/BASELINE_REVIEW_2026_11_11.md)
- [PHASE_1_READINESS_REPORT.md](review/PHASE_1_READINESS_REPORT.md)
- [PHASE_2_DATABASE_CONNECTION_REPORT.md](review/PHASE_2_DATABASE_CONNECTION_REPORT.md)

## Lưu trữ — tài liệu lịch sử, không dùng làm mặc định

- Bản gốc trước tinh giản: [API](archive/API_CONTRACTS.md), [kiến trúc](archive/ARCHITECTURE.md), [triển khai](archive/DEPLOYMENT.md), [bảo mật](archive/SECURITY_PRIVACY.md).
- Đề xuất và ERD cũ: [schema](archive/PHASE_3_CATALOG_FLEET_SCHEMA_PROPOSAL.md), [ERD](archive/PHASE_3_CATALOG_FLEET_ERD.md); bảo toàn Q1–Q39 và thiết kế tương lai.
- Lịch sử: [Identity/Catalog](archive/IDENTITY_CATALOG_IMPLEMENTATION.md), [migration đầu](archive/PHASE_3_FIRST_MIGRATION_REVIEW.md), [báo cáo EF](archive/PHASE_3_EF_MIGRATION_REVIEW_REPORT.md).
- SQL review: [Identity](archive/migrations/ADMIN_IDENTITY_MIGRATION_REVIEW.sql), [Catalog/Fleet](archive/migrations/PHASE_3_CATALOG_FLEET_MIGRATION_REVIEW.sql), [thống nhất trạng thái — DESTRUCTIVE — REVIEW ONLY](archive/migrations/STATUS_UNIFICATION_MIGRATION_REVIEW.sql). Không thực thi SQL từ mục lục.


## Mapping và khôi phục

Mapping, inventory SHA-256 và checkpoint được lưu trong thư mục bản sao khôi phục ghi ở checkpoint tổ chức tài liệu.

- [Checkpoint t? ch?c t?i li?u](planning/DOCUMENT_ORGANIZATION_CHECKPOINT.md)
- [Mapping ???ng d?n c? ? m?i](planning/DOCUMENT_ORGANIZATION_MAPPING.json)
