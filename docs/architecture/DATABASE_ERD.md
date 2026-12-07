# Database ERD theo EF Core

Sơ đồ rút gọn thể hiện quan hệ trong mapping/snapshot của working tree, không xác nhận đã áp dụng vào database. Chi tiết trạng thái và giới hạn tại [DATABASE_SCHEMA](DATABASE_SCHEMA.md); thiết kế cũ và module tương lai được giữ trong [ERD gốc](../archive/PHASE_3_CATALOG_FLEET_ERD.md).

```mermaid
erDiagram
    VehicleCategory ||--o{ VehicleCategoryTranslation : localizes
    VehicleCategory ||--o{ VehicleModel : categorizes
    VehicleBrand ||--o{ VehicleModel : brands
    VehicleModel ||--o{ VehicleModelTranslation : localizes
    VehicleModel ||--o| VehicleModelSpecification : specifies
    VehicleModel ||--o{ VehicleModelImage : illustrates
    VehicleModelImage ||--o{ VehicleModelImageTranslation : localizes
    VehicleModel ||--o{ PhysicalVehicle : groups
    PhysicalVehicle ||--o{ VehicleRegistration : registers
    PhysicalVehicle ||--o{ VehicleOperationalStatusHistory : records
    PhysicalVehicle ||--o{ VehicleInspection : inspects
    PhysicalVehicle ||--o{ MaintenanceEpisode : maintains
    MaintenanceEpisode ||--o{ MaintenanceChecklistItem : includes
    MaintenanceTaskTemplate o|--o{ MaintenanceChecklistItem : templates
    VehicleInspection o|--o{ MaintenanceEpisode : release_evidence
    VehicleModel o|--o{ ContentMedia : owns
    VehicleCategory o|--o{ ContentMedia : owns
```

`ContentMedia` thuộc đúng một trong hai loại chủ sở hữu, theo CHECK; hai quan hệ tùy chọn riêng trong sơ đồ phải đọc cùng ràng buộc này. Audit và Identity không vẽ ở đây; xem snapshot. Q36 và các guard về thời gian, phân quyền, publication, biển trước bàn giao không thể diễn đạt đầy đủ bằng cardinality. Năm entity giá/policy trong ERD gốc là đề xuất tương lai, không coi là đã tạo.
