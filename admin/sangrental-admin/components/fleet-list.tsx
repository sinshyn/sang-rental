"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Vehicle = { id: string; modelId: string; assetCode: string; recordLifecycle: string; operationalStatus: string };
type Model = { id: string; name: string; status: string };
export function FleetList() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null);
  const [models, setModels] = useState<Model[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  useEffect(() => { let active = true; Promise.all([apiRequest<Vehicle[]>(`/api/admin/fleet/vehicles?page=${page}`), apiRequest<Model[]>("/api/admin/catalog/management/models")]).then(([v, m]) => { if (active) { setVehicles(v); setModels(m); setError(""); } }).catch(() => { if (active) setError("Không thể tải đội xe."); }); return () => { active = false; }; }, [page]);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (lock.current) return; lock.current = true; setBusy(true); setError("");
    const form = new FormData(event.currentTarget); const val = (key: string) => String(form.get(key) ?? "").trim();
    try {
      const result = await apiRequest<{ id: string }>("/api/admin/fleet/vehicles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ modelId: val("model"), assetCode: val("asset"), vin: val("vin") || null, duplicateVinReason: val("vinReason") || null, confirmInitialInspection: form.has("inspection") }) });
      router.push(`/fleet/vehicles/${result.id}`);
    } catch { setError("Không thể tạo xe. Kiểm tra mã tài sản, mẫu xe và lý do VIN trùng; nếu đã gửi trước đó, hãy kiểm tra danh sách trước khi thử lại."); await NotificationService.error("Không thể xác nhận tạo xe."); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title="Kho xe" /><Card><CardContent><h2 className="mb-3 font-semibold">Thêm xe vào kho</h2>{error && <p role="alert" className="text-destructive">{error}</p>}<form onSubmit={create} className="space-y-3"><Select label="Mẫu xe" name="model" required><option value="">Chọn mẫu xe</option>{models.filter(x => x.status === "Active").map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</Select><Input label="Mã tài sản" name="asset" required maxLength={64} /><Input label="VIN / số khung (nếu có)" name="vin" maxLength={100} /><Input label="Lý do chấp nhận VIN trùng (nếu có)" name="vinReason" maxLength={1000} /><label className="flex gap-2 text-sm"><input type="checkbox" name="inspection" />Tôi đã kiểm tra và xác nhận xe đạt điều kiện Ready; bỏ chọn để tạo xe nháp.</label><Button type="submit" isLoading={busy}>Tạo xe</Button></form></CardContent></Card><Card><CardContent>{!vehicles && !error && <p>Đang tải...</p>}{vehicles && <><div className="overflow-x-auto"><table className="data-table w-full text-left text-sm"><thead><tr><th>Mã tài sản</th><th>Mẫu xe</th><th>Hồ sơ</th><th>Vận hành</th><th>Chi tiết</th></tr></thead><tbody>{vehicles.map(v => <tr key={v.id}><td>{v.assetCode}</td><td>{models.find(m => m.id === v.modelId)?.name ?? v.modelId}</td><td>{v.recordLifecycle}</td><td>{v.operationalStatus}</td><td><Link className="text-primary underline" href={`/fleet/vehicles/${v.id}`}>Xem xe</Link></td></tr>)}</tbody></table></div>{vehicles.length === 0 && <p>Chưa có xe trên trang này.</p>}<div className="mt-4 flex items-center gap-3"><Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span>Trang {page}</span><Button variant="outline" disabled={vehicles.length < 50} onClick={() => setPage(page + 1)}>Tiếp</Button></div></>}</CardContent></Card></div>;
}
