"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Vehicle = { id: string; colorName: string | null; rowVersion: string; recordLifecycle: string; operationalStatus: string };
type Registration = { plate: string; validToUtc: string | null };
const items = [["raincoat", "Áo mưa"], ["phoneHolder", "Giá đỡ điện thoại"], ["brakes", "Thắng xe"], ["waterproofBag", "Túi chống nước"]] as const;

export function ReturnInspectionDialog({ id, modelName, onClose, onCompleted }: { id: string; modelName: string; onClose: () => void; onCompleted: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [plate, setPlate] = useState<string | null>(null);
  const [checks, setChecks] = useState({ raincoat: false, phoneHolder: false, brakes: false, waterproofBag: false });
  const [busy, setBusy] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const vehicleRequest = apiRequest<Vehicle>(`/api/admin/fleet/vehicles/${encodeURIComponent(id)}`, { signal: controller.signal });
      async function currentPlate() {
        for (let page = 1; page <= 100000; page++) {
          const registrations = await apiRequest<Registration[]>(`/api/admin/fleet/vehicles/${encodeURIComponent(id)}/registrations?page=${page}`, { signal: controller.signal });
          const current = registrations.find(registration => registration.validToUtc === null);
          if (current || registrations.length < 50) return current?.plate ?? null;
        }
        throw new Error("Could not determine current registration");
      }
      const [value, current] = await Promise.all([vehicleRequest, currentPlate()]);
      if (!controller.signal.aborted) { setVehicle(value); setPlate(current); setLoadFailed(false); }
    }
    void load()
      .catch(() => { if (!controller.signal.aborted) setLoadFailed(true); });
    return () => controller.abort();
  }, [id, attempt]);
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => { element?.close(); }; }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!vehicle || lock.current || !Object.values(checks).every(Boolean)) return;
    lock.current = true; setBusy(true);
    try {
      await apiRequest(`/api/admin/fleet/vehicles/${encodeURIComponent(id)}/return-inspection`, {
        method: "POST", headers: { "Content-Type": "application/json", "If-Match": `"${vehicle.rowVersion}"` }, body: JSON.stringify(checks),
      });
      window.dispatchEvent(new Event("sangrental:fleet-status-changed"));
      onCompleted();
      void NotificationService.success("Đã kiểm tra và chuyển xe sang trạng thái sẵn sàng.").catch(() => {});
    } catch (error) {
      const message = error instanceof ApiError && (error.status === 409 || error.status === 412)
        ? "Trạng thái xe đã thay đổi hoặc xe chưa đủ điều kiện. Hãy đóng và tải lại danh sách để kiểm tra."
        : "Chưa xác minh được kết quả. Hãy đóng và tải lại danh sách trước khi thử lại.";
      await NotificationService.error(message, dialog.current ?? undefined);
      setVehicle(null); setLoadFailed(true); setChecks({ raincoat: false, phoneHolder: false, brakes: false, waterproofBag: false });
    } finally { lock.current = false; setBusy(false); }
  }

  const eligible = vehicle?.recordLifecycle === "Active" && vehicle.operationalStatus === "ReturnInspection";
  return <dialog ref={dialog} aria-labelledby="return-inspection-title" onCancel={event => { event.preventDefault(); if (!busy) onClose(); }} className="m-auto w-[min(94vw,480px)] rounded-xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-black/50">
    <div className="flex items-center justify-between gap-3"><h2 id="return-inspection-title" className="text-lg font-bold">Kiểm tra xe sau thu hồi</h2><button type="button" disabled={busy} aria-label="Đóng" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full text-slate-600 hover:bg-slate-100 disabled:opacity-50"><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button></div>
    {loadFailed ? <div className="mt-4"><p role="status" className="text-sm text-slate-600">Không thể tải thông tin xe.</p><button type="button" className="mt-3 text-sm font-semibold text-primary underline" onClick={() => { setLoadFailed(false); setAttempt(value => value + 1); }}>Thử lại</button></div> : !vehicle ? <p role="status" className="mt-4 text-sm text-slate-600">Đang tải thông tin xe...</p> : !eligible ? <p role="status" className="mt-4 text-sm text-slate-600">Xe không còn ở trạng thái chờ kiểm tra. Vui lòng đóng và tải lại danh sách.</p> : <form className="mt-4 space-y-4" onSubmit={event => void submit(event)}>
      <p className="text-sm text-slate-600">{modelName} - {vehicle.colorName?.trim() || "Chưa có màu xe"} - {plate || "Chưa có biển số"}. Kiểm tra thực tế và tích chọn tất cả mục trước khi đưa xe trở lại hoạt động.</p>
      <div className="space-y-3">{items.map(([key, label]) => <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={checks[key]} disabled={busy} onChange={event => { const checked = event.currentTarget.checked; setChecks(current => ({ ...current, [key]: checked })); }} />{label}</label>)}</div>
      <div className="flex justify-end gap-2"><button type="button" disabled={busy} onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-50">Hủy</button><button type="submit" disabled={busy || !Object.values(checks).every(Boolean)} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Tiếp tục hoạt động</button></div>
    </form>}
  </dialog>;
}
