"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { vietnamTime } from "@/lib/vietnam-time";
import { HistoryPagination } from "@/components/history-pagination";
type Vehicle = { id: string; modelId: string; assetCode: string; vin: string | null; colorName: string | null; manufacturingYear: number | null; recordLifecycle: string; operationalStatus: string; rowVersion: string };
type Model = { id: string; name: string; status: string };
type Registration = { id: string; jurisdictionCode: string; plate: string; validFromUtc: string; validToUtc: string | null; closureReason: string | null };
type Episode = { id: string; status: string; scheduledStartUtc: string; scheduledEndUtc: string | null };
export function VehicleDetail({ id }: { id: string }) {
  const router = useRouter();
  const base = `/api/admin/fleet/vehicles/${id}`;
  const [vehicle, setVehicle] = useState<Vehicle | null>(null); const [models, setModels] = useState<Model[]>([]); const [registrations, setRegistrations] = useState<Registration[]>([]); const [episodes, setEpisodes] = useState<Episode[]>([]); const [error, setError] = useState(""); const [busy, setBusy] = useState(false); const lock = useRef(false);
  const [registrationPage, setRegistrationPage] = useState(1); const [episodePage, setEpisodePage] = useState(1);
  const load = useCallback(async () => { const [v, m, r, e] = await Promise.all([apiRequest<Vehicle>(base), apiRequest<Model[]>("/api/admin/catalog/management/models"), apiRequest<Registration[]>(`${base}/registrations`), apiRequest<Episode[]>(`${base}/maintenance`)]); setVehicle(v); setModels(m); setRegistrations(r); setEpisodes(e); }, [base]);
  useEffect(() => { let active = true; Promise.all([apiRequest<Vehicle>(base), apiRequest<Model[]>("/api/admin/catalog/management/models"), apiRequest<Registration[]>(`${base}/registrations`), apiRequest<Episode[]>(`${base}/maintenance`)]).then(([v,m,r,e]) => { if (active) { setVehicle(v); setModels(m); setRegistrations(r); setEpisodes(e); } }).catch(() => { if (active) setError("Không thể tải thông tin xe."); }); return () => { active = false; }; }, [base]);
  async function submit(event: FormEvent<HTMLFormElement>, action: string) {
    event.preventDefault(); if (!vehicle || lock.current) return;
    const form = new FormData(event.currentTarget); const val = (key: string) => String(form.get(key) ?? "").trim();
    if (action !== "schedule" && !await NotificationService.confirm("Xác nhận cập nhật thông tin xe?")) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const body = action === "profile" ? { modelId: val("model"), colorName: val("color") || null, manufacturingYear: val("year") ? Number(val("year")) : null, vin: val("vin") || null, duplicateVinReason: val("vinReason") || null, reason: val("reason") } : action === "registrations" ? { jurisdictionCode: val("country"), plate: val("plate"), reason: val("reason") } : action === "maintenance" ? { scheduledStartUtc: new Date(`${val("start")}:00+07:00`).toISOString(), scheduledEndUtc: val("end") ? new Date(`${val("end")}:00+07:00`).toISOString() : null, reason: val("reason") } : { reason: val("reason"), confirmInspection: form.has("confirm") };
      const result = await apiRequest<{ id: string } | void>(`${base}/${action}`, { method: action === "profile" ? "PUT" : "POST", headers: { "Content-Type": "application/json", "If-Match": `"${vehicle.rowVersion}"` }, body: JSON.stringify(body) });
      if (action === "maintenance" && result) { router.push(`/fleet/maintenance/${result.id}`); return; }
      await load(); await NotificationService.success("Đã lưu.");
    } catch { setError("Không thể lưu. Kiểm tra điều kiện, dữ liệu và tải lại nếu phiên bản đã thay đổi."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title="Chi tiết xe" /><Card><CardContent>{error && <p role="alert" className="text-destructive">{error}</p>}{!vehicle && !error && <p>Đang tải...</p>}{vehicle && <div key={vehicle.rowVersion} className="space-y-5"><h2 className="font-semibold">{vehicle.assetCode}</h2><p>{models.find(x => x.id === vehicle.modelId)?.name} · {vehicle.recordLifecycle} / {vehicle.operationalStatus}</p>
    <details><summary>Sửa hồ sơ xe</summary><form className="space-y-3" onSubmit={e => void submit(e, "profile")}><Select label="Mẫu xe" name="model" required defaultValue={vehicle.modelId}>{models.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</Select><Input label="Màu xe" name="color" maxLength={80} defaultValue={vehicle.colorName ?? ""} /><Input label="Năm sản xuất" name="year" type="number" min="1" max="32767" defaultValue={vehicle.manufacturingYear ?? ""} /><Input label="VIN / số khung" name="vin" maxLength={100} defaultValue={vehicle.vin ?? ""} /><Input label="Lý do chấp nhận VIN trùng" name="vinReason" maxLength={1000} /><Input label="Lý do" name="reason" maxLength={1000} required /><Button disabled={busy}>Lưu hồ sơ</Button></form></details>
    <details><summary>Thêm hoặc đổi biển số</summary><form className="space-y-3" onSubmit={e => void submit(e, "registrations")}><Input label="Mã quốc gia" name="country" pattern="[A-Z]{2}" defaultValue="VN" required /><Input label="Biển số" name="plate" maxLength={32} required /><Input label="Lý do" name="reason" maxLength={1000} required /><Button disabled={busy}>Lưu biển số</Button></form></details><section><h2 className="font-semibold">Lịch sử biển số</h2>{registrations.slice((registrationPage - 1) * 10, registrationPage * 10).map(r => <p key={r.id}>{r.jurisdictionCode} · {r.plate} · {vietnamTime(r.validFromUtc)} — {r.validToUtc ? vietnamTime(r.validToUtc) : "Hiện hành"} {r.closureReason}</p>)}{registrations.length === 0 && <p>Chưa có lịch sử biển số.</p>}<HistoryPagination page={registrationPage} total={registrations.length} onChange={setRegistrationPage} /></section>
    {vehicle.recordLifecycle === "Active" && <details><summary>Lập lịch bảo trì (giờ Việt Nam)</summary><form className="space-y-3" onSubmit={e => void submit(e, "maintenance")}><Input label="Bắt đầu" name="start" type="datetime-local" required /><Input label="Kết thúc dự kiến" name="end" type="datetime-local" /><Input label="Lý do" name="reason" maxLength={1000} required /><Button disabled={busy}>Lập lịch bảo trì</Button></form></details>}
    {(["Draft", "Active", "Retired"].includes(vehicle.recordLifecycle)) && <details><summary>{vehicle.recordLifecycle === "Draft" ? "Kích hoạt xe" : vehicle.recordLifecycle === "Active" ? "Ngừng khai thác" : "Khôi phục khai thác"}</summary><form className="space-y-3" onSubmit={e => void submit(e, vehicle.recordLifecycle === "Draft" ? "activate" : vehicle.recordLifecycle === "Active" ? "retire" : "restore")}><Input label="Lý do" name="reason" maxLength={1000} required />{vehicle.recordLifecycle !== "Active" && <label className="flex gap-2 text-sm"><input type="checkbox" name="confirm" required />Tôi đã kiểm tra xe đạt điều kiện sẵn sàng.</label>}<Button disabled={busy}>Xác nhận</Button></form></details>}
    <section><h2 className="font-semibold">Lịch bảo trì</h2>{episodes.slice((episodePage - 1) * 10, episodePage * 10).map(e => <p key={e.id}><Link className="text-primary underline" href={`/fleet/maintenance/${e.id}`}>{vietnamTime(e.scheduledStartUtc)} · {e.status}</Link></p>)}{episodes.length === 0 && <p>Chưa có lịch bảo trì.</p>}<HistoryPagination page={episodePage} total={episodes.length} onChange={setEpisodePage} /></section>
  </div>}</CardContent></Card></div>;
}
