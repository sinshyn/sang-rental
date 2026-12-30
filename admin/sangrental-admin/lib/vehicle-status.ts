type VehicleStatusInput = { recordLifecycle: string; operationalStatus: string; rentalInProgress?: boolean; returnDueSoon?: boolean };

export function vehicleStatus(v: VehicleStatusInput) {
  if (v.recordLifecycle === "Draft") return "Xe nháp";
  if (v.recordLifecycle === "Retired") return "Ngừng khai thác";
  if ((v.operationalStatus === "Ready" || v.operationalStatus === "Rented") && v.returnDueSoon) return "Sắp trả xe";
  if (v.operationalStatus === "Ready" && v.rentalInProgress === undefined) return "Chưa tải lịch thuê";
  if (v.operationalStatus === "Ready" && v.rentalInProgress) return "Đang cho thuê";
  return ({ Ready: "Sẵn sàng", Maintenance: "Bảo trì", Rented: "Đang cho thuê", PendingInspection: "Chờ kiểm tra", ReturnInspection: "Kiểm tra sau thu hồi", Suspended: "Tạm ngừng", LostLocked: "Khóa do mất xe", AccidentLocked: "Khóa do tai nạn" } as Record<string, string>)[v.operationalStatus] ?? v.operationalStatus;
}
