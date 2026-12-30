import { icon, type IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faClock, faGaugeHigh, faLocationDot, faRoute, faCircleInfo } from "@fortawesome/free-solid-svg-icons";
import type { Model, Vehicle } from "./vehicle-tracking-map";
import { ApiError, apiRequest } from "@/services/api-client";
import { findCurrentRental, type RentalPage } from "./current-rental";
import { vehicleIcon } from "./vehicle-icon";

function addIcon(parent: HTMLElement, definition: IconDefinition) {
  const wrapper = document.createElement("span");
  wrapper.className = "tracking-popup-icon";
  wrapper.setAttribute("aria-hidden", "true");
  wrapper.innerHTML = icon(definition).html.join("");
  parent.append(wrapper);
}

export function createVehiclePopup(vehicle: Vehicle, models: Model[], position: [number, number], navigate: (href: string) => void, lookupAddress?: (position: [number, number]) => Promise<string | null>): HTMLElement {
  const popup = document.createElement("div");
  popup.className = "tracking-popup";
  const photoBox = document.createElement("div");
  photoBox.className = "tracking-popup-photo";
  if (vehicle.primaryPhotoId) {
    const photo = document.createElement("img");
    photo.src = `/api/admin/fleet/intake/vehicles/${encodeURIComponent(vehicle.id)}/media/${encodeURIComponent(vehicle.primaryPhotoId)}`;
    photo.alt = "Ảnh xe";
    photo.onerror = () => { photoBox.textContent = "Không tải được ảnh xe"; };
    photoBox.append(photo);
  } else photoBox.textContent = "Chưa có ảnh xe";

  const content = document.createElement("div");
  content.className = "tracking-popup-content";
  const title = document.createElement("strong");
  title.className = "tracking-popup-title";
  title.textContent = vehicle.currentPlate || "Chưa có biển số";
  const model = document.createElement("p");
  model.className = "tracking-popup-model";
  model.textContent = models.find(item => item.id === vehicle.modelId)?.name || "Mẫu xe không khả dụng";
  const badges = document.createElement("div");
  badges.className = "tracking-popup-badges";
  for (const [label, className] of [["Đang cho thuê", "is-rented"]]) {
    const badge = document.createElement("span");
    badge.className = className;
    badge.textContent = label;
    badges.append(badge);
  }
  if (vehicle.overdue) {
    const badge = document.createElement("span");
    badge.className = "is-overdue";
    badge.textContent = "Quá hạn";
    badges.append(badge);
  }
  content.append(title, model, badges);
  for (const [symbol, text] of [
    [vehicleIcon(models.find(item => item.id === vehicle.modelId)?.vehicleFamilyCode), `Màu: ${vehicle.colorName || "Chưa cập nhật"}`],
    [faGaugeHigh, `Tốc độ: ${Math.floor(Math.random() * 61)} km/h`],
    [faClock, "Cập nhật: 5 phút trước"],
  ] as const) {
    const row = document.createElement("div");
    row.className = "tracking-popup-row";
    addIcon(row, symbol);
    const value = document.createElement("span");
    value.textContent = text;
    row.append(value);
    content.append(row);
  }
  const addressRow = document.createElement("div");
  addressRow.className = "tracking-popup-row";
  addIcon(addressRow, faLocationDot);
  const address = document.createElement("span");
  address.setAttribute("role", "status");
  const sampleLocation = "Vị trí: Đường Nguyễn Văn Linh, Đà Nẵng";
  address.textContent = lookupAddress ? "Vị trí: Đang tải..." : sampleLocation;
  addressRow.append(address);
  content.append(addressRow);
  if (lookupAddress) void lookupAddress(position).then(result => {
    address.textContent = result ? `Vị trí: ${result} (mô phỏng)` : sampleLocation;
  }).catch(() => { address.textContent = sampleLocation; });
  const actions = document.createElement("div");
  actions.className = "tracking-popup-actions";
  const history = document.createElement("button");
  history.type = "button";
  history.disabled = true;
  history.title = "Chưa có dữ liệu hành trình";
  addIcon(history, faRoute);
  history.append("Xem hành trình");
  const order = document.createElement("button");
  order.type = "button";
  addIcon(order, faCircleInfo);
  order.append("Đơn thuê");
  const message = document.createElement("p");
  message.className = "tracking-popup-message";
  message.setAttribute("role", "status");
  order.addEventListener("click", async () => {
    order.disabled = true;
    message.textContent = "Đang tìm đơn thuê...";
    try {
      const bookingId = await findCurrentRental(vehicle.id, page => apiRequest<RentalPage>(`/api/admin/rentals?page=${page}&pageSize=100`));
      if (bookingId) { navigate(`/orders/${encodeURIComponent(bookingId)}`); return; }
      message.textContent = "Không tìm thấy đơn đang thuê xe này. Vui lòng tải lại bản đồ.";
    } catch (error) {
      message.textContent = error instanceof ApiError && error.status === 403 ? "Tài khoản không có quyền xem đơn thuê." : "Không thể xác định đơn thuê. Vui lòng kiểm tra danh sách xe đang thuê.";
    } finally { order.disabled = false; }
  });
  actions.append(history, order);
  content.append(actions);
  content.append(message);
  popup.append(photoBox, content);
  return popup;
}
