"use client";
/* eslint-disable @next/next/no-img-element -- Private media requires the authenticated browser request. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bike, CheckCircle2, FileText, KeyRound, Layers, Plus, Search, Ban, Wrench } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Pagination } from "@/components/ui/pagination";
import { HeaderFilter } from "@/components/ui/header-filter";
import { apiRequest } from "@/services/api-client";

type Vehicle = { id: string; modelId: string; assetCode: string; recordLifecycle: string; operationalStatus: string; rentalInProgress?: boolean; primaryPhotoId?: string | null; currentPlate?: string | null; colorName?: string | null };
type Model = { id: string; name: string };
function vehicleStatus(v: Vehicle) {
  if (v.recordLifecycle === "Draft") return "Xe nháp";
  if (v.recordLifecycle === "Retired") return "Ngừng khai thác";
  if (v.operationalStatus === "Ready" && v.rentalInProgress === undefined) return "Chưa tải lịch thuê";
  if (v.operationalStatus === "Ready" && v.rentalInProgress) return "Đang cho thuê";
  return ({ Ready: "Sẵn sàng", Maintenance: "Bảo trì", Rented: "Đang cho thuê", PendingInspection: "Chờ kiểm tra", ReturnInspection: "Kiểm tra sau thu hồi", Suspended: "Tạm ngừng", LostLocked: "Khóa do mất xe", AccidentLocked: "Khóa do tai nạn" } as Record<string, string>)[v.operationalStatus] ?? v.operationalStatus;
}
const stats = [
  { label: "Tổng số xe", icon: Layers, color: "text-primary bg-primary/10" },
  { label: "Sẵn sàng", icon: CheckCircle2, color: "text-green-700 bg-green-500/10" },
  { label: "Đang cho thuê", icon: KeyRound, color: "text-blue-700 bg-blue-500/10" },
  { label: "Bảo trì", icon: Wrench, color: "text-orange-700 bg-orange-500/10" },
  { label: "Xe nháp", icon: FileText, color: "text-slate-600 bg-slate-500/10" },
  { label: "Ngừng khai thác", icon: Ban, color: "text-red-700 bg-red-500/10" },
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
  const [models, setModels] = useState<Model[]>([]);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [modelIds, setModelIds] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    Promise.all([apiRequest<Vehicle[]>(`/api/admin/fleet/vehicles?page=${page}&pageSize=${pageSize}&includeNext=true${modelIds.length ? `&modelIds=${modelIds.join(",")}` : ""}${statuses.length ? `&statuses=${statuses.join(",")}` : ""}`), apiRequest<Model[]>("/api/admin/catalog/management/models")])
      .then(([v, m]) => { if (active) { setVehicles(v); setModels(m); setError(""); } })
      .catch(() => { if (active) { setVehicles(null); setError("Không thể tải kho xe. Vui lòng thử lại sau."); } });
    const timer = window.setInterval(() => {
      void apiRequest<Vehicle[]>(`/api/admin/fleet/vehicles?page=${page}&pageSize=${pageSize}&includeNext=true${modelIds.length ? `&modelIds=${modelIds.join(",")}` : ""}${statuses.length ? `&statuses=${statuses.join(",")}` : ""}`)
        .then(value => { if (active) { setVehicles(value); setError(""); } })
        .catch(() => { if (active) { setVehicles(null); setError("Không thể cập nhật kho xe. Vui lòng tải lại trang."); } });
    }, 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, [page, pageSize, modelIds, statuses]);
  const current = vehicles?.slice(0, pageSize) ?? [];
  const filtered = current.filter(v => {
    const name = models.find(m => m.id === v.modelId)?.name ?? "";
    return `${v.assetCode} ${name}`.toLocaleLowerCase("vi").includes(search.trim().toLocaleLowerCase("vi"));
  });
  return <div className="space-y-5">
    <PageHeader title="Quản lý kho xe" description="Quản lý danh sách xe vật lý trong kho, theo dõi tình trạng và lịch sử khai thác." actions={<Link href="/fleet/new" className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground"><Plus size={16} aria-hidden="true" />Thêm xe vào kho</Link>} />
    <div><p className="mb-2 text-xs text-muted-foreground">Thống kê xe trên trang hiện tại</p><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{stats.map(({ label, icon: Icon, color }) => <div key={label} className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 shadow-card"><span className={`flex h-11 w-11 items-center justify-center rounded-xl ${color}`}><Icon size={22} aria-hidden="true" /></span><div><p className="text-sm text-muted-foreground">{label}</p><p className="text-2xl font-semibold">{vehicles ? (label === "Tổng số xe" ? current.length : current.filter(v => vehicleStatus(v) === label).length) : "—"}</p></div></div>)}</div></div>
    <div className="flex flex-wrap gap-2"><label className="relative min-w-56 flex-1"><span className="sr-only">Tìm mã tài sản hoặc mẫu xe trên trang này</span><Search size={18} aria-hidden="true" className="absolute left-3 top-3 text-muted-foreground" /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm mã tài sản, mẫu xe..." className="h-11 w-full rounded-lg border border-border bg-card pl-10 pr-3 text-sm" /></label></div>
    <p className="text-xs text-muted-foreground">Tìm kiếm áp dụng cho trang hiện tại; lọc mẫu xe và trạng thái áp dụng cho toàn bộ kho.</p>
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {error && <p role="alert" className="p-4 text-destructive">{error}</p>}
      {!vehicles && !error && <p className="p-4">Đang tải...</p>}
      {vehicles && <>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="admin-data-table data-table w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-border"><tr>
              <th className="px-4 py-3">Ảnh xe</th><th className="px-4 py-3"><div className="flex items-center gap-2">Mẫu xe <HeaderFilter label="mẫu xe" options={models.map(m => ({ value: m.id, label: m.name }))} value={modelIds} onApply={value => { setPage(1); setModelIds(value); }} /></div></th><th className="px-4 py-3 text-center">Biển số</th><th className="px-4 py-3">Màu sắc</th><th className="px-4 py-3"><div className="flex items-center gap-2">Trạng thái <HeaderFilter label="trạng thái xe" options={[
                { value: "Ready", label: "Sẵn sàng" }, { value: "Rented", label: "Đang cho thuê" }, { value: "Maintenance", label: "Bảo trì" }, { value: "Draft", label: "Xe nháp" }, { value: "Retired", label: "Ngừng khai thác" }, { value: "PendingInspection", label: "Chờ kiểm tra" }, { value: "ReturnInspection", label: "Kiểm tra sau thu hồi" }, { value: "Suspended", label: "Tạm ngừng" }, { value: "LostLocked", label: "Khóa do mất xe" }, { value: "AccidentLocked", label: "Khóa do tai nạn" },
              ]} value={statuses} onApply={value => { setPage(1); setStatuses(value); }} /></div></th><th className="px-4 py-3">Thao tác</th>
            </tr></thead>
            <tbody>
              {filtered.map(v => <tr key={v.id} className="border-b border-border"><td className="px-4 py-3"><VehiclePhoto vehicle={v} name={models.find(m => m.id === v.modelId)?.name ?? "xe"} /></td><td className="px-4 py-3 font-semibold">{models.find(m => m.id === v.modelId)?.name ?? "Mẫu xe không khả dụng"}</td><td className="px-4 py-3 text-center font-semibold"><VehiclePlate vehicle={v} /></td><td className="px-4 py-3"><VehicleColor vehicle={v} /></td><td className="px-4 py-3"><span className={`inline-flex rounded-full px-4 py-1.5 text-sm font-semibold ${stats.find(s => s.label === vehicleStatus(v))?.color ?? "bg-muted text-muted-foreground"}`}>{vehicleStatus(v)}</span></td><td className="px-4 py-3"><Link className="font-medium text-primary hover:underline" href={`/fleet/vehicles/${v.id}`}>{v.recordLifecycle === "Active" && v.operationalStatus === "ReturnInspection" ? "Kiểm tra xe" : "Xem chi tiết"}</Link></td></tr>)}
              {filtered.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">Không có xe phù hợp trên trang này.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t border-border p-4"><Pagination page={page} pageSize={pageSize} hasNext={vehicles.length > pageSize} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} /></div>
      </>}
    </div>
  </div>;
}
