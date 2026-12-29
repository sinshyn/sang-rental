"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { vietnamTime } from "@/lib/vietnam-time";
import { Pagination } from "@/components/ui/pagination";
import { VehicleMedia } from "@/components/vehicle-media";
import { VehicleOverview, type HistoryFilter } from "@/components/vehicle-overview";
type Vehicle = { id: string; modelId: string; assetCode: string; vin: string | null; colorName: string | null; manufacturingYear: number | null; engineNumber: string | null; insuranceExpiresOn: string | null; inspectionExpiresOn: string | null; notes: string | null; recordLifecycle: string; operationalStatus: string; rentalInProgress?: boolean; rowVersion: string };
type Model = { id: string; code?: string; name: string; status: string; categoryName?: string | null; vehicleFamilyCode?: string | null; primaryImageId?: string | null };
type Registration = { id: string; jurisdictionCode: string; plate: string; validFromUtc: string; validToUtc: string | null; closureReason: string | null };
type Episode = { id: string; status: string; scheduledStartUtc: string; scheduledEndUtc: string | null; reason?: string | null };
async function fetchHistory<T>(path: string): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; page <= 100000; page++) {
    const items = await apiRequest<T[]>(`${path}?page=${page}`);
    all.push(...items);
    if (items.length < 50) return all;
  }
  throw new Error("History exceeds pagination limit");
}
export function VehicleDetail({ id }: { id: string }) {
  const router = useRouter();
  const base = `/api/admin/fleet/vehicles/${id}`;
  const [vehicle, setVehicle] = useState<Vehicle | null>(null); const [models, setModels] = useState<Model[]>([]); const [registrations, setRegistrations] = useState<Registration[]>([]); const [episodes, setEpisodes] = useState<Episode[]>([]); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const lock = useRef(false);
  const [registrationPage, setRegistrationPage] = useState(1); const [registrationPageSize, setRegistrationPageSize] = useState(15);
  const [returnChecks, setReturnChecks] = useState({ raincoat: false, phoneHolder: false, brakes: false, waterproofBag: false });
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>("all");
  const load = useCallback(async () => { const [v, m, r, e] = await Promise.all([apiRequest<Vehicle>(base), apiRequest<Model[]>("/api/admin/catalog/management/models"), fetchHistory<Registration>(`${base}/registrations`), fetchHistory<Episode>(`${base}/maintenance`)]); setVehicle(v); setModels(m); setRegistrations(r); setEpisodes(e); }, [base]);
  async function deleteVehicle() {
    if (!vehicle || lock.current) return;
    lock.current = true;
    try {
      if (!await NotificationService.confirm(`Xóa vĩnh viễn xe ${vehicle.assetCode}? Xe có lịch sử hoặc đơn liên quan sẽ không được xóa.`)) return;
      setBusy(true); setError("");
      await apiRequest(base, { method: "DELETE", headers: { "If-Match": `"${vehicle.rowVersion}"` } });
      await NotificationService.success("Đã xóa xe.");
      router.push("/fleet");
    } catch (error) {
      const code = error instanceof ApiError && typeof error.body === "object" && error.body !== null && "code" in error.body ? error.body.code : null;
      const message = code === "vehicle.has_history" ? "Xe đã có hồ sơ hoặc lịch sử liên quan nên không thể xóa vĩnh viễn. Hãy dùng mục Ngừng khai thác để giữ lịch sử." : "Không thể xóa xe. Vui lòng kiểm tra quyền, tải lại trang và thử lại.";
      setError(message);
      await NotificationService.error(message);
    } finally { lock.current = false; setBusy(false); }
  }
  useEffect(() => { let active = true; Promise.all([apiRequest<Vehicle>(base), apiRequest<Model[]>("/api/admin/catalog/management/models"), fetchHistory<Registration>(`${base}/registrations`), fetchHistory<Episode>(`${base}/maintenance`)]).then(([v,m,r,e]) => { if (active) { setVehicle(v); setModels(m); setRegistrations(r); setEpisodes(e); } }).catch(() => { if (active) setError("Không thể tải thông tin xe."); }); return () => { active = false; }; }, [base]);
  async function submit(event: FormEvent<HTMLFormElement>, action: string) {
    event.preventDefault(); if (!vehicle || lock.current) return false;
    const form = new FormData(event.currentTarget); const val = (key: string) => String(form.get(key) ?? "").trim();
    if (action !== "schedule" && !await NotificationService.confirm("Xác nhận cập nhật thông tin xe?")) return false;
    lock.current = true; setBusy(true); setError("");
    try {
      const plateChanged = action === "profile" && (val("plate") !== (currentPlate?.plate ?? "") || val("country") !== (currentPlate?.jurisdictionCode ?? "VN"));
      const body = action === "profile" ? { modelId: val("model"), colorName: val("color") || null, manufacturingYear: val("year") ? Number(val("year")) : null, vin: val("vin") || null, engineNumber: val("engine") || null, updateEngineNumber: true, reason: val("reason"), ...(plateChanged ? { registration: { jurisdictionCode: val("country"), plate: val("plate"), reason: val("reason") } } : {}) } : action === "maintenance" ? { scheduledStartUtc: new Date(`${val("start")}:00+07:00`).toISOString(), scheduledEndUtc: val("end") ? new Date(`${val("end")}:00+07:00`).toISOString() : null, reason: val("reason") } : { reason: val("reason"), confirmInspection: form.has("confirm") };
      const result = await apiRequest<{ id: string } | void>(`${base}/${plateChanged ? "profile-with-registration" : action}`, { method: action === "profile" ? "PUT" : "POST", headers: { "Content-Type": "application/json", "If-Match": `"${vehicle.rowVersion}"` }, body: JSON.stringify(body) });
      if (action === "maintenance" && result) {
        setHistoryFilter("maintenance");
        (document.getElementById("vehicle-maintenance") as HTMLDialogElement | null)?.close();
        try { await load(); await NotificationService.success("Đã lập lịch bảo trì."); }
        catch { await NotificationService.warning("Đã lập lịch bảo trì nhưng không tải lại được danh sách. Hãy tải lại trang để kiểm tra."); }
        return true;
      }
      await load(); await NotificationService.success("Đã lưu.");
      return true;
    } catch (error) { const code = error instanceof ApiError && typeof error.body === "object" && error.body !== null && "code" in error.body ? error.body.code : null; setError(code === "vehicle.duplicate_vin" ? "VIN đã tồn tại." : code === "vehicle.plate_in_use" ? "Biển số đang được sử dụng cho xe khác." : code === "vehicle.registration_unchanged" ? "Biển số mới trùng với biển số hiện tại." : "Không thể lưu. Kiểm tra điều kiện, dữ liệu và tải lại nếu phiên bản đã thay đổi."); return false; }
    finally { lock.current = false; setBusy(false); }
  }
  async function completeReturnInspection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!vehicle || lock.current || !Object.values(returnChecks).every(Boolean)) return;
    lock.current = true; setBusy(true); setError("");
    try {
      if (!await NotificationService.confirm("Xác nhận đã kiểm tra đầy đủ và xe đủ điều kiện tiếp tục hoạt động?")) return;
      await apiRequest(`${base}/return-inspection`, { method: "POST", headers: { "Content-Type": "application/json", "If-Match": `"${vehicle.rowVersion}"` }, body: JSON.stringify(returnChecks) });
      await load();
      await NotificationService.success("Đã kiểm tra và chuyển xe sang trạng thái sẵn sàng.");
    } catch {
      setError("Không thể chuyển xe sang sẵn sàng. Hãy kiểm tra lịch thuê, bảo trì và trạng thái xe, sau đó tải lại trang.");
    } finally { lock.current = false; setBusy(false); }
  }
  const currentPlate = registrations.find(registration => !registration.validToUtc);
  return <div className="space-y-5">
    {!vehicle && <PageHeader title="Chi tiết xe vật lý" />}
    {error && <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-5 py-4 text-sm text-destructive">{error}</div>}
    {!vehicle && !error && <Card><CardContent><p className="text-sm text-muted-foreground">Đang tải thông tin xe...</p></CardContent></Card>}
    {vehicle && <div className="space-y-5">
      <VehicleOverview vehicle={vehicle} model={models.find(model => model.id === vehicle.modelId)} models={models} plate={currentPlate} registrations={registrations} episodes={episodes} busy={busy} onDelete={() => void deleteVehicle()} onSaveProfile={event => submit(event, "profile")} historyFilter={historyFilter} onHistoryFilterChange={setHistoryFilter} />
      <dialog id="vehicle-maintenance" aria-labelledby="vehicle-maintenance-title" className="m-auto w-[min(94vw,480px)] rounded-xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-black/50">
        <div className="flex items-center justify-between gap-3"><h2 id="vehicle-maintenance-title" className="text-lg font-bold">Lý do bảo trì</h2><button type="button" aria-label="Đóng" onClick={() => (document.getElementById("vehicle-maintenance") as HTMLDialogElement | null)?.close()} className="grid h-9 w-9 place-items-center rounded-full text-xl text-slate-600 hover:bg-red-600 hover:text-white"><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button></div>
        <form className="mt-4 space-y-3" onSubmit={e => void submit(e, "maintenance")}>
          <Input label="Lý do bảo trì" name="reason" maxLength={1000} required />
          <p className="text-xs text-muted-foreground">Thời gian theo giờ Việt Nam.</p>
          <Input label="Bắt đầu" name="start" type="datetime-local" required /><Input label="Kết thúc dự kiến" name="end" type="datetime-local" />
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button disabled={busy}>Lập lịch bảo trì</Button>
        </form>
      </dialog>
      <dialog id="vehicle-media-management" aria-label="Giấy tờ và ảnh xe" className="m-auto max-h-[90vh] w-[min(94vw,700px)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-black/50"><button type="button" aria-label="Đóng" onClick={e => e.currentTarget.closest("dialog")?.close()} className="float-right grid h-9 w-9 place-items-center rounded-full text-xl text-slate-600 hover:bg-red-600 hover:text-white"><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button><VehicleMedia id={id} rowVersion={vehicle.rowVersion} onUpdated={load} /></dialog>
      <dialog id="vehicle-registration-history" aria-label="Lịch sử biển số" className="m-auto max-h-[90vh] w-[min(94vw,700px)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 shadow-xl backdrop:bg-black/50"><button type="button" aria-label="Đóng" onClick={e => e.currentTarget.closest("dialog")?.close()} className="float-right grid h-9 w-9 place-items-center rounded-full text-xl text-slate-600 hover:bg-red-600 hover:text-white"><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button>
          <Card><CardContent><section ><h2 className="text-base font-semibold">Lịch sử biển số</h2><p className="mt-1 text-sm text-muted-foreground">Các biển số đã được ghi nhận cho xe.</p>
            {registrations.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Chưa có lịch sử biển số.</p> : <div className="mt-4 divide-y divide-border rounded-lg border border-border">{registrations.slice((registrationPage - 1) * registrationPageSize, registrationPage * registrationPageSize).map(r => <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold">{r.plate} <span className="text-xs font-normal text-muted-foreground">· {r.jurisdictionCode}</span></p><p className="mt-1 text-xs text-muted-foreground">Từ {vietnamTime(r.validFromUtc)}{r.validToUtc ? ` đến ${vietnamTime(r.validToUtc)}` : ""}{r.closureReason ? ` · ${r.closureReason}` : ""}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{r.validToUtc ? "Đã kết thúc" : "Hiện hành"}</span></div>)}</div>}
            {registrations.length > 0 && <Pagination page={registrationPage} pageSize={registrationPageSize} hasNext={registrationPage * registrationPageSize < registrations.length} onPageChange={setRegistrationPage} onPageSizeChange={size => { setRegistrationPageSize(size); setRegistrationPage(1); }} />}
          </section></CardContent></Card>
      </dialog>
      <Card><CardContent><div className="space-y-3">
            {vehicle.recordLifecycle === "Active" && vehicle.operationalStatus === "ReturnInspection" && <ActionPanel title="Kiểm tra xe sau thu hồi"><form className="space-y-3" onSubmit={e => void completeReturnInspection(e)}><p className="text-sm text-muted-foreground">Kiểm tra thực tế và tích chọn tất cả mục trước khi đưa xe trở lại hoạt động.</p>{([ ["raincoat", "Áo mưa"], ["phoneHolder", "Giá đỡ điện thoại"], ["brakes", "Thắng xe"], ["waterproofBag", "Túi chống nước"] ] as const).map(([key, label]) => <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={returnChecks[key]} onChange={e => setReturnChecks(previous => ({ ...previous, [key]: e.target.checked }))} />{label}</label>)}<Button disabled={busy || !Object.values(returnChecks).every(Boolean)}>Tiếp tục hoạt động</Button></form></ActionPanel>}
            {(["Draft", "Active", "Retired"].includes(vehicle.recordLifecycle)) && <ActionPanel id="vehicle-lifecycle" title={vehicle.recordLifecycle === "Draft" ? "Kích hoạt xe" : vehicle.recordLifecycle === "Active" ? "Ngừng khai thác" : "Khôi phục khai thác"}><form className="space-y-3" onSubmit={e => void submit(e, vehicle.recordLifecycle === "Draft" ? "activate" : vehicle.recordLifecycle === "Active" ? "retire" : "restore")}><Input label="Lý do" name="reason" maxLength={1000} required />{vehicle.recordLifecycle !== "Active" && <label className="flex gap-2 text-sm"><input type="checkbox" name="confirm" required />Tôi đã kiểm tra xe đạt điều kiện sẵn sàng.</label>}<Button disabled={busy}>Xác nhận</Button></form></ActionPanel>}
      </div></CardContent></Card>
    </div>}
  </div>;
}


function ActionPanel({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return <details id={id} open={title === "Kiểm tra xe sau thu hồi" ? true : undefined} className="group rounded-lg border border-border"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary">{title}<span aria-hidden="true" className="text-lg text-muted-foreground group-open:rotate-45">+</span></summary><div className="border-t border-border p-4">{children}</div></details>;
}
