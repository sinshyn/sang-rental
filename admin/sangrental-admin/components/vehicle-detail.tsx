"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { vietnamTime } from "@/lib/vietnam-time";
import { Pagination } from "@/components/ui/pagination";
import { VehicleMedia } from "@/components/vehicle-media";
type Vehicle = { id: string; modelId: string; assetCode: string; vin: string | null; colorName: string | null; manufacturingYear: number | null; engineNumber: string | null; insuranceExpiresOn: string | null; inspectionExpiresOn: string | null; notes: string | null; recordLifecycle: string; operationalStatus: string; rowVersion: string };
type Model = { id: string; name: string; status: string };
type Registration = { id: string; jurisdictionCode: string; plate: string; validFromUtc: string; validToUtc: string | null; closureReason: string | null };
type Episode = { id: string; status: string; scheduledStartUtc: string; scheduledEndUtc: string | null };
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
  const [registrationPage, setRegistrationPage] = useState(1); const [registrationPageSize, setRegistrationPageSize] = useState(15); const [episodePage, setEpisodePage] = useState(1); const [episodePageSize, setEpisodePageSize] = useState(15);
  const [returnChecks, setReturnChecks] = useState({ raincoat: false, phoneHolder: false, brakes: false, waterproofBag: false });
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
      setError(code === "vehicle.has_history" ? "Xe đã có lịch sử hoặc dữ liệu liên quan nên không thể xóa. Vui lòng sử dụng thao tác ngừng khai thác." : "Không thể xóa xe. Vui lòng kiểm tra quyền, tải lại trang và thử lại.");
    } finally { lock.current = false; setBusy(false); }
  }
  useEffect(() => { let active = true; Promise.all([apiRequest<Vehicle>(base), apiRequest<Model[]>("/api/admin/catalog/management/models"), fetchHistory<Registration>(`${base}/registrations`), fetchHistory<Episode>(`${base}/maintenance`)]).then(([v,m,r,e]) => { if (active) { setVehicle(v); setModels(m); setRegistrations(r); setEpisodes(e); } }).catch(() => { if (active) setError("Không thể tải thông tin xe."); }); return () => { active = false; }; }, [base]);
  async function submit(event: FormEvent<HTMLFormElement>, action: string) {
    event.preventDefault(); if (!vehicle || lock.current) return;
    const form = new FormData(event.currentTarget); const val = (key: string) => String(form.get(key) ?? "").trim();
    if (action !== "schedule" && !await NotificationService.confirm("Xác nhận cập nhật thông tin xe?")) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const plateChanged = action === "profile" && (val("plate") !== (currentPlate?.plate ?? "") || val("country") !== (currentPlate?.jurisdictionCode ?? "VN"));
      const body = action === "profile" ? { modelId: val("model"), colorName: val("color") || null, manufacturingYear: val("year") ? Number(val("year")) : null, vin: val("vin") || null, reason: val("reason"), ...(plateChanged ? { registration: { jurisdictionCode: val("country"), plate: val("plate"), reason: val("reason") } } : {}) } : action === "maintenance" ? { scheduledStartUtc: new Date(`${val("start")}:00+07:00`).toISOString(), scheduledEndUtc: val("end") ? new Date(`${val("end")}:00+07:00`).toISOString() : null, reason: val("reason") } : { reason: val("reason"), confirmInspection: form.has("confirm") };
      const result = await apiRequest<{ id: string } | void>(`${base}/${plateChanged ? "profile-with-registration" : action}`, { method: action === "profile" ? "PUT" : "POST", headers: { "Content-Type": "application/json", "If-Match": `"${vehicle.rowVersion}"` }, body: JSON.stringify(body) });
      if (action === "maintenance" && result) { router.push(`/fleet/maintenance/${result.id}`); return; }
      await load(); await NotificationService.success("Đã lưu.");
    } catch (error) { const code = error instanceof ApiError && typeof error.body === "object" && error.body !== null && "code" in error.body ? error.body.code : null; setError(code === "vehicle.duplicate_vin" ? "VIN đã tồn tại." : code === "vehicle.plate_in_use" ? "Biển số đang được sử dụng cho xe khác." : code === "vehicle.registration_unchanged" ? "Biển số mới trùng với biển số hiện tại." : "Không thể lưu. Kiểm tra điều kiện, dữ liệu và tải lại nếu phiên bản đã thay đổi."); }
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
  const modelName = models.find(model => model.id === vehicle?.modelId)?.name ?? "Chưa xác định";
  return <div className="space-y-5">
    <PageHeader title="Chi tiết xe" />
    {error && <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-5 py-4 text-sm text-destructive">{error}</div>}
    {!vehicle && !error && <Card><CardContent><p className="text-sm text-muted-foreground">Đang tải thông tin xe...</p></CardContent></Card>}
    {vehicle && <div key={vehicle.rowVersion} className="space-y-5">
      <Card><CardContent><div className="flex flex-wrap items-start justify-between gap-5">
        <div><p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Biển số hiện hành</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{currentPlate?.plate || "Chưa có biển số"}</h2><p className="mt-2 text-sm text-muted-foreground">{modelName} <span aria-hidden="true">·</span> Mã xe: {vehicle.assetCode}</p></div>
        <div className="flex flex-wrap gap-2"><StatusBadge label={statusLabel(vehicle.recordLifecycle)} /><StatusBadge label={statusLabel(vehicle.operationalStatus)} /></div>
      </div></CardContent></Card>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card><CardContent><h2 className="text-base font-semibold">Thông tin xe</h2><p className="mt-1 text-sm text-muted-foreground">Thông tin nhận diện và hồ sơ pháp lý của xe.</p>
            <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              <DetailField label="Mẫu xe" value={modelName} /><DetailField label="Màu xe" value={vehicle.colorName} /><DetailField label="Năm sản xuất" value={vehicle.manufacturingYear?.toString()} />
              <DetailField label="VIN / số khung" value={vehicle.vin} /><DetailField label="Số máy" value={vehicle.engineNumber} /><DetailField label="Hạn bảo hiểm" value={formatDate(vehicle.insuranceExpiresOn)} />
              {vehicle.inspectionExpiresOn && <DetailField label="Hạn đăng kiểm" value={formatDate(vehicle.inspectionExpiresOn)} />}
            </dl>
            {vehicle.notes && <div className="mt-5 rounded-lg bg-muted/50 p-4"><p className="text-xs font-medium text-muted-foreground">Ghi chú</p><p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{vehicle.notes}</p></div>}
          </CardContent></Card>
          <VehicleMedia id={id} rowVersion={vehicle.rowVersion} onUpdated={load} />
          <Card><CardContent><section><h2 className="text-base font-semibold">Lịch sử biển số</h2><p className="mt-1 text-sm text-muted-foreground">Các biển số đã được ghi nhận cho xe.</p>
            {registrations.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Chưa có lịch sử biển số.</p> : <div className="mt-4 divide-y divide-border rounded-lg border border-border">{registrations.slice((registrationPage - 1) * registrationPageSize, registrationPage * registrationPageSize).map(r => <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold">{r.plate} <span className="text-xs font-normal text-muted-foreground">· {r.jurisdictionCode}</span></p><p className="mt-1 text-xs text-muted-foreground">Từ {vietnamTime(r.validFromUtc)}{r.validToUtc ? ` đến ${vietnamTime(r.validToUtc)}` : ""}{r.closureReason ? ` · ${r.closureReason}` : ""}</p></div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{r.validToUtc ? "Đã kết thúc" : "Hiện hành"}</span></div>)}</div>}
            {registrations.length > 0 && <Pagination page={registrationPage} pageSize={registrationPageSize} hasNext={registrationPage * registrationPageSize < registrations.length} onPageChange={setRegistrationPage} onPageSizeChange={size => { setRegistrationPageSize(size); setRegistrationPage(1); }} />}
          </section></CardContent></Card>
        </div>
        <div className="space-y-5">
          <Card><CardContent><h2 className="text-base font-semibold">Thao tác quản lý</h2><p className="mt-1 text-sm text-muted-foreground">Chọn thao tác để cập nhật thông tin hoặc tình trạng xe.</p><div className="mt-4 space-y-3">
            {vehicle.recordLifecycle === "Active" && vehicle.operationalStatus === "ReturnInspection" && <ActionPanel title="Kiểm tra xe sau thu hồi"><form className="space-y-3" onSubmit={e => void completeReturnInspection(e)}><p className="text-sm text-muted-foreground">Kiểm tra thực tế và tích chọn tất cả mục trước khi đưa xe trở lại hoạt động.</p>{([ ["raincoat", "Áo mưa"], ["phoneHolder", "Giá đỡ điện thoại"], ["brakes", "Thắng xe"], ["waterproofBag", "Túi chống nước"] ] as const).map(([key, label]) => <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={returnChecks[key]} onChange={e => setReturnChecks(previous => ({ ...previous, [key]: e.target.checked }))} />{label}</label>)}<Button disabled={busy || !Object.values(returnChecks).every(Boolean)}>Tiếp tục hoạt động</Button></form></ActionPanel>}
            <ActionPanel title="Sửa hồ sơ xe"><form className="space-y-3" onSubmit={e => void submit(e, "profile")}><Select label="Mẫu xe" name="model" required defaultValue={vehicle.modelId}>{models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</Select><Input label="Màu xe" name="color" maxLength={80} defaultValue={vehicle.colorName ?? ""} /><Input label="Năm sản xuất" name="year" type="number" min="1" max="32767" defaultValue={vehicle.manufacturingYear ?? ""} /><Input label="VIN / số khung" name="vin" maxLength={100} defaultValue={vehicle.vin ?? ""} /><Input label="Mã quốc gia" name="country" pattern="[A-Z]{2}" defaultValue={currentPlate?.jurisdictionCode ?? "VN"} required /><Input label="Biển số" name="plate" maxLength={32} defaultValue={currentPlate?.plate ?? ""} required={!!currentPlate} /><Input label="Lý do" name="reason" maxLength={1000} required /><Button disabled={busy}>Lưu hồ sơ</Button></form></ActionPanel>
            {vehicle.recordLifecycle === "Active" && <ActionPanel title="Lập lịch bảo trì"><form className="space-y-3" onSubmit={e => void submit(e, "maintenance")}><p className="text-xs text-muted-foreground">Thời gian theo giờ Việt Nam.</p><Input label="Bắt đầu" name="start" type="datetime-local" required /><Input label="Kết thúc dự kiến" name="end" type="datetime-local" /><Input label="Lý do" name="reason" maxLength={1000} required /><Button disabled={busy}>Lập lịch bảo trì</Button></form></ActionPanel>}
            {(["Draft", "Active", "Retired"].includes(vehicle.recordLifecycle)) && <ActionPanel title={vehicle.recordLifecycle === "Draft" ? "Kích hoạt xe" : vehicle.recordLifecycle === "Active" ? "Ngừng khai thác" : "Khôi phục khai thác"}><form className="space-y-3" onSubmit={e => void submit(e, vehicle.recordLifecycle === "Draft" ? "activate" : vehicle.recordLifecycle === "Active" ? "retire" : "restore")}><Input label="Lý do" name="reason" maxLength={1000} required />{vehicle.recordLifecycle !== "Active" && <label className="flex gap-2 text-sm"><input type="checkbox" name="confirm" required />Tôi đã kiểm tra xe đạt điều kiện sẵn sàng.</label>}<Button disabled={busy}>Xác nhận</Button></form></ActionPanel>}
            <ActionPanel title="Xóa xe"><p className="mb-3 text-sm text-muted-foreground">Chỉ xóa được xe chưa có đơn và chưa có lịch sử hoặc dữ liệu liên quan. Thao tác này không thể hoàn tác.</p><Button type="button" disabled={busy} onClick={() => void deleteVehicle()}>Xóa xe</Button></ActionPanel>
          </div></CardContent></Card>
          <Card><CardContent><section><h2 className="text-base font-semibold">Lịch bảo trì</h2><p className="mt-1 text-sm text-muted-foreground">Các đợt bảo trì của xe.</p>
            {episodes.length === 0 ? <p className="mt-4 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">Chưa có lịch bảo trì.</p> : <div className="mt-4 divide-y divide-border rounded-lg border border-border">{episodes.slice((episodePage - 1) * episodePageSize, episodePage * episodePageSize).map(e => <div key={e.id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><Link className="font-medium text-primary hover:underline" href={`/fleet/maintenance/${e.id}`}>{vietnamTime(e.scheduledStartUtc)}</Link>{e.scheduledEndUtc && <p className="mt-1 text-xs text-muted-foreground">Dự kiến kết thúc: {vietnamTime(e.scheduledEndUtc)}</p>}</div><span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">{statusLabel(e.status)}</span></div>)}</div>}
            {episodes.length > 0 && <Pagination page={episodePage} pageSize={episodePageSize} hasNext={episodePage * episodePageSize < episodes.length} onPageChange={setEpisodePage} onPageSizeChange={size => { setEpisodePageSize(size); setEpisodePage(1); }} />}
          </section></CardContent></Card>
        </div>
      </div>
    </div>}
  </div>;
}

function formatDate(value: string | null) {
  if (!value) return null;
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return parts ? `${parts[3]}/${parts[2]}/${parts[1]}` : value;
}

function statusLabel(value: string) {
  const labels: Record<string, string> = { Draft: "Hồ sơ nháp", Active: "Đang khai thác", Retired: "Ngừng khai thác", Ready: "Sẵn sàng cho thuê", PendingInspection: "Chờ kiểm tra", ReturnInspection: "Kiểm tra sau thu hồi", Maintenance: "Đang bảo trì", LostLocked: "Khóa do mất xe", AccidentLocked: "Khóa do tai nạn", Planned: "Đã lên lịch", InProgress: "Đang thực hiện", Completed: "Đã hoàn thành", Cancelled: "Đã hủy" };
  return labels[value] ?? value;
}

function StatusBadge({ label }: { label: string }) {
  return <span className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">{label}</span>;
}

function DetailField({ label, value }: { label: string; value?: string | null }) {
  return <div className="min-w-0"><dt className="text-xs font-medium text-muted-foreground">{label}</dt><dd className="mt-1 break-words text-sm font-medium text-foreground">{value || "Chưa cập nhật"}</dd></div>;
}

function ActionPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return <details open={title === "Kiểm tra xe sau thu hồi" ? true : undefined} className="group rounded-lg border border-border"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary">{title}<span aria-hidden="true" className="text-lg text-muted-foreground group-open:rotate-45">+</span></summary><div className="border-t border-border p-4">{children}</div></details>;
}
