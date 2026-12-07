"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Model = { id: string; name: string; status: string; rowVersion: string };

export function ModelList() {
  const [models, setModels] = useState<Model[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const result = await apiRequest<Model[]>("/api/admin/catalog/management/models");
    setModels(result); setError(false);
  }, []);
  useEffect(() => {
    let active = true;
    apiRequest<Model[]>("/api/admin/catalog/management/models").then(data => { if (active) setModels(data); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  async function changeStatus(model: Model, status: string) {
    setBusy(true);
    try {
      await apiRequest(`/api/admin/catalog/models/${model.id}/status`, { method: "PUT", headers: { "Content-Type": "application/json", "If-Match": `"${model.rowVersion}"` }, body: JSON.stringify({ status }) });
      await load();
    } catch { await NotificationService.error("Không thể cập nhật. Hãy tải lại và kiểm tra điều kiện công bố."); }
    finally { setBusy(false); }
  }
  async function move(model: Model, position: number) {
    if (!models || position < 1 || position > models.length) return;
    setBusy(true);
    try {
      await apiRequest("/api/admin/catalog/model-order", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: model.id, position, items: models.map(x => ({ id: x.id, version: x.rowVersion })) }) });
      await load();
    } catch { await NotificationService.error("Không thể thay đổi thứ tự. Hãy tải lại danh sách."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title="Mẫu xe" actions={<Link href="/catalog/models/new" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Thêm mẫu xe</Link>} /><Card><CardContent>
    {error && <p role="alert">Không thể tải danh sách mẫu xe.</p>}
    {!models && !error && <p>Đang tải...</p>}
    {models && <div className="overflow-x-auto"><table className="data-table w-full text-left text-sm"><thead><tr><th>Thứ tự</th><th>Mẫu xe</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
      {models.map((model, index) => <tr key={model.id}><td><div className="flex gap-1"><Button type="button" variant="outline" disabled={busy || index === 0} onClick={() => void move(model, index)}>Lên</Button><Button type="button" variant="outline" disabled={busy || index === models.length - 1} onClick={() => void move(model, index + 2)}>Xuống</Button></div></td><td>{model.name}</td><td><Select aria-label={`Trạng thái ${model.name}`} value={model.status} disabled={busy} onChange={e => void changeStatus(model, e.target.value)}><option value="Active">Đang hoạt động</option><option value="Paused">Tạm dừng</option><option value="Discontinued">Ngưng hoạt động</option></Select></td><td><div className="flex flex-wrap gap-3"><Link href={`/catalog/models/${model.id}/images`} className="text-primary underline">Quản lý ảnh</Link><Link href={`/catalog/models/${model.id}/publication`} className="text-primary underline">Kiểm duyệt</Link><Link href={`/catalog/models/${model.id}/pricing`} className="text-primary underline">Giá và phụ thu</Link></div></td></tr>)}
    </tbody></table>{models.length === 0 && <p>Chưa có mẫu xe.</p>}</div>}
  </CardContent></Card></div>;
}
