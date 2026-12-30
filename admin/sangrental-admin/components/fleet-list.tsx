"use client";
/* eslint-disable @next/next/no-img-element -- Private media requires the authenticated browser request. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { faEye } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Bike, CheckCircle2, ClipboardCheck, FileText, KeyRound, Layers, Plus, Search, Ban, Wrench } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Pagination } from "@/components/ui/pagination";
import { HeaderFilter } from "@/components/ui/header-filter";
import { apiRequest } from "@/services/api-client";
import { summarizeFleetPages } from "@/lib/fleet-count";
import { vehicleStatus } from "@/lib/vehicle-status";
import { ReturnInspectionDialog } from "@/components/return-inspection-dialog";

type Vehicle = { id: string; modelId: string; assetCode: string; recordLifecycle: string; operationalStatus: string; rentalInProgress?: boolean; returnDueSoon?: boolean; primaryPhotoId?: string | null; currentPlate?: string | null; colorName?: string | null };
type Model = { id: string; name: string };

const stats = [
  { label: "Tổng số xe", value: "", icon: Layers, color: "text-primary bg-primary/10" },
  { label: "Kiểm tra sau thu hồi", value: "ReturnInspection", icon: ClipboardCheck, color: "text-violet-700 bg-violet-500/10" },
  { label: "Sẵn sàng", value: "Ready", icon: CheckCircle2, color: "text-green-700 bg-green-500/10" },
  { label: "Đang cho thuê", value: "Rented", icon: KeyRound, color: "text-blue-700 bg-blue-500/10" },
  { label: "Sắp trả xe", value: "ReturnDueSoon", icon: KeyRound, color: "text-amber-700 bg-amber-500/10" },
  { label: "Bảo trì", value: "Maintenance", icon: Wrench, color: "text-orange-700 bg-orange-500/10" },
  { label: "Xe nháp", value: "Draft", icon: FileText, color: "text-slate-600 bg-slate-500/10" },
  { label: "Ngừng khai thác", value: "Retired", icon: Ban, color: "text-red-700 bg-red-500/10" },
];
function VehiclePhoto({ vehicle, name }: { vehicle: Vehicle; name: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [fallback, setFallback] = useState<{ vehicleId: string; photoId: string | null } | null>(null);
  const vehicleId = vehicle.id;
  const primaryPhotoId = vehicle.primaryPhotoId;
  useEffect(() => {
    if (primaryPhotoId !== undefined) return;
    let active = true;
    apiRequest<{ id: string; kind: string; isPrimary: boolean }[]>(`/api/admin/fleet/intake/vehicles/${vehicleId}/media`)
      .then(items => { if (active) setFallback({ vehicleId, photoId: items.find(item => item.kind === "VehiclePhoto" && item.isPrimary)?.id ?? null }); })
      .catch(() => { if (active) setFallback({ vehicleId, photoId: null }); });
    return () => { active = false; };
  }, [vehicleId, primaryPhotoId]);
  const photoId = primaryPhotoId === undefined ? (fallback?.vehicleId === vehicleId ? fallback.photoId : null) : primaryPhotoId;
  const url = photoId ? `/api/admin/fleet/intake/vehicles/${vehicleId}/media/${photoId}` : null;
  return <span className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary">{url && url !== failedUrl ? <img src={url} alt={`Ảnh ${name}`} className="h-full w-full object-cover" onError={() => setFailedUrl(url)} /> : <Bike size={22} aria-hidden="true" />}</span>;
}
const plateClass = "inline-block rounded-[6px] border-[1.5px] border-[#E0B000] bg-[#FFD84D] px-3 py-1 text-[15px] font-bold tracking-[1px] text-[#1a1a1a]";
function VehiclePlate({ vehicle }: { vehicle: Vehicle }) {
  const [fallback, setFallback] = useState<{ vehicleId: string; plate: string | null; failed: boolean } | null>(null);
  const { id, currentPlate } = vehicle;
  useEffect(() => {
    if (currentPlate !== undefined) return;
    let active = true;
    async function load() {
      for (let page = 1; page <= 100000; page++) {
        const items = await apiRequest<{ plate: string; validToUtc: string | null }[]>(`/api/admin/fleet/vehicles/${id}/registrations?page=${page}`);
        const current = items.find(item => item.validToUtc === null);
        if (current || items.length < 50) return current?.plate ?? null;
      }
      throw new Error("Registration history exceeds pagination limit");
    }
    load().then(plate => { if (active) setFallback({ vehicleId: id, plate, failed: false }); })
      .catch(() => { if (active) setFallback({ vehicleId: id, plate: null, failed: true }); });
    return () => { active = false; };
  }, [id, currentPlate]);
  if (currentPlate !== undefined) return <span className={currentPlate ? plateClass : "text-muted-foreground"}>{currentPlate || "Chưa có biển số"}</span>;
  if (fallback?.vehicleId !== id) return <span className="text-muted-foreground">Đang tải...</span>;
  return <span className={fallback.plate ? plateClass : "text-muted-foreground"}>{fallback.failed ? "Không tải được biển số" : fallback.plate || "Chưa có biển số"}</span>;
}
function VehicleColor({ vehicle }: { vehicle: Vehicle }) {
  const [fallback, setFallback] = useState<{ vehicleId: string; color: string | null; failed: boolean } | null>(null);
  const { id, colorName } = vehicle;
  useEffect(() => {
    if (colorName !== undefined) return;
    let active = true;
    apiRequest<{ colorName: string | null }>(`/api/admin/fleet/vehicles/${id}`)
      .then(result => { if (active) setFallback({ vehicleId: id, color: result.colorName, failed: false }); })
      .catch(() => { if (active) setFallback({ vehicleId: id, color: null, failed: true }); });
    return () => { active = false; };
  }, [id, colorName]);
  if (colorName !== undefined) return <span>{colorName || "Chưa cập nhật"}</span>;
  if (fallback?.vehicleId !== id) return <span className="text-muted-foreground">Đang tải...</span>;
  return <span>{fallback.failed ? "Không tải được màu sắc" : fallback.color || "Chưa cập nhật"}</span>;
}
export function FleetList() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null);
  const [fleetStats, setFleetStats] = useState<{ total: number; byStatus: Record<string, number> } | null>(null);
  const [countError, setCountError] = useState(false);
  const [models, setModels] = useState<Model[]>([]);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [modelIds, setModelIds] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [inspectionId, setInspectionId] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  useEffect(() => { const timer = window.setTimeout(() => setQuery(search.trim()), 300); return () => window.clearTimeout(timer); }, [search]);
  useEffect(() => {
    let active = true;
    let request = 0;
    const loadCount = () => { const currentRequest = ++request; void summarizeFleetPages(page => apiRequest<Vehicle[]>(`/api/admin/fleet/vehicles?page=${page}`), vehicleStatus)
      .then(result => { if (active && currentRequest === request) { setFleetStats(result); setCountError(false); } })
      .catch(() => { if (active && currentRequest === request) { setFleetStats(null); setCountError(true); } }); };
    loadCount();
    const timer = window.setInterval(loadCount, 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, [refreshVersion]);
  useEffect(() => {
    let active = true;
    const parameters = new URLSearchParams({ page: String(page), pageSize: String(pageSize), includeNext: "true" });
    if (modelIds.length) parameters.set("modelIds", modelIds.join(","));
    if (statuses.length) parameters.set("statuses", statuses.join(","));
    if (query) parameters.set("search", query);
    const url = `/api/admin/fleet/vehicles?${parameters}`;
    Promise.all([apiRequest<Vehicle[]>(url), apiRequest<Model[]>("/api/admin/catalog/management/models")])
      .then(([v, m]) => { if (active) { setVehicles(v); setModels(m); setError(""); } })
      .catch(() => { if (active) { setVehicles(null); setError("Không thể tải kho xe. Vui lòng thử lại sau."); } });
    const timer = window.setInterval(() => {
      void apiRequest<Vehicle[]>(url)
        .then(value => { if (active) { setVehicles(value); setError(""); } })
        .catch(() => { if (active) { setVehicles(null); setError("Không thể cập nhật kho xe. Vui lòng tải lại trang."); } });
    }, 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, [page, pageSize, modelIds, statuses, query, refreshVersion]);
  const current = vehicles?.slice(0, pageSize) ?? [];
  return <div className="space-y-5">
    {inspectionId && <ReturnInspectionDialog id={inspectionId} modelName={models.find(model => model.id === current.find(vehicle => vehicle.id === inspectionId)?.modelId)?.name ?? "Mẫu xe không khả dụng"} onClose={() => { setInspectionId(null); setRefreshVersion(value => value + 1); }} onCompleted={() => { setInspectionId(null); setRefreshVersion(value => value + 1); }} />}
    <PageHeader title="Quản lý kho xe" description="Quản lý danh sách xe vật lý trong kho, theo dõi tình trạng và lịch sử khai thác." actions={<Link href="/fleet/new" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground"><Plus size={16} aria-hidden="true" />Thêm xe vào kho</Link>} />
    <div><p className="mb-3 text-sm font-semibold text-foreground">Thống kê xe toàn kho</p>{countError && <p role="alert" className="mb-3 text-sm text-destructive">Không thể tải thống kê xe trong kho. Vui lòng kiểm tra kết nối hoặc tải lại trang.</p>}<div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">{stats.map(({ label, value, icon: Icon, color }) => {
      const selected = value ? statuses.length === 1 && statuses[0] === value : statuses.length === 0;
      return <button type="button" key={label} aria-pressed={selected} onClick={() => { setPage(1); setStatuses(value ? [value] : []); }} className={`group flex min-h-28 items-center gap-4 rounded-xl border bg-card p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected ? "border-primary ring-2 ring-primary/20" : "border-border"}`}><span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${color}`}><Icon size={24} aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-foreground">{label}</span><span className="mt-1 block text-3xl font-bold leading-none tracking-tight text-foreground">{fleetStats ? value === "" ? fleetStats.total : fleetStats.byStatus[label] ?? 0 : "—"}</span></span>{selected && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />}</button>;
    })}</div></div>
    <div className="flex flex-wrap gap-2"><label className="relative min-w-56 flex-1"><span className="sr-only">Tìm biển số, mã tài sản hoặc mẫu xe</span><Search size={18} aria-hidden="true" className="absolute left-3 top-3 text-muted-foreground" /><input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} maxLength={150} placeholder="Tìm biển số, mã tài sản, mẫu xe..." className="h-11 w-full rounded-lg border border-border bg-card pl-10 pr-3 text-sm" /></label></div>
    <p className="text-xs text-muted-foreground">Tìm kiếm và bộ lọc áp dụng cho toàn bộ kho.</p>
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {error && <p role="alert" className="p-4 text-destructive">{error}</p>}
      {!vehicles && !error && <p className="p-4">Đang tải...</p>}
      {vehicles && <>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="admin-data-table data-table w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-border"><tr>
              <th className="px-4 py-3">Ảnh xe</th><th className="px-4 py-3"><div className="flex items-center gap-2">Mẫu xe <HeaderFilter label="mẫu xe" options={models.map(m => ({ value: m.id, label: m.name }))} value={modelIds} onApply={value => { setPage(1); setModelIds(value); }} /></div></th><th className="px-4 py-3 text-center">Biển số</th><th className="px-4 py-3">Màu sắc</th><th className="px-4 py-3 text-center"><div className="flex items-center justify-center gap-2">Trạng thái <HeaderFilter label="trạng thái xe" options={[
                { value: "ReturnInspection", label: "Kiểm tra sau thu hồi" }, { value: "Ready", label: "Sẵn sàng" }, { value: "Rented", label: "Đang cho thuê" }, { value: "ReturnDueSoon", label: "Sắp trả xe" }, { value: "Maintenance", label: "Bảo trì" }, { value: "Draft", label: "Xe nháp" }, { value: "Retired", label: "Ngừng khai thác" }, { value: "PendingInspection", label: "Chờ kiểm tra" }, { value: "Suspended", label: "Tạm ngừng" }, { value: "LostLocked", label: "Khóa do mất xe" }, { value: "AccidentLocked", label: "Khóa do tai nạn" },
              ]} value={statuses} onApply={value => { setPage(1); setStatuses(value); }} /></div></th><th className="px-4 py-3 text-center">Thao tác</th>
            </tr></thead>
            <tbody>
              {current.map(v => <tr key={v.id} className="border-b border-border"><td className="px-4 py-3"><VehiclePhoto vehicle={v} name={models.find(m => m.id === v.modelId)?.name ?? "xe"} /></td><td className="px-4 py-3 font-semibold">{models.find(m => m.id === v.modelId)?.name ?? "Mẫu xe không khả dụng"}</td><td className="px-4 py-3 text-center font-semibold"><VehiclePlate vehicle={v} /></td><td className="px-4 py-3"><VehicleColor vehicle={v} /></td><td className="px-4 py-3 text-center"><span className={`inline-flex rounded-full px-4 py-1.5 text-sm font-semibold ${stats.find(s => s.label === vehicleStatus(v))?.color ?? "bg-muted text-muted-foreground"}`}>{vehicleStatus(v)}</span></td><td className="px-4 py-3 text-center">{v.recordLifecycle === "Active" && v.operationalStatus === "ReturnInspection" ? <button type="button" onClick={() => setInspectionId(v.id)} className="font-medium text-primary hover:underline" aria-label={`Kiểm tra xe ${v.currentPlate || v.assetCode}`}>Kiểm tra xe</button> : <Link className="font-medium text-primary hover:underline" href={`/fleet/vehicles/${v.id}`} aria-label="Xem chi tiết" title="Xem chi tiết"><FontAwesomeIcon icon={faEye} aria-hidden="true" /></Link>}</td></tr>)}
              {current.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">Không có xe phù hợp.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border p-4"><Pagination page={page} pageSize={pageSize} hasNext={vehicles.length > pageSize} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} /></div>
      </>}
    </div>
  </div>;
}
