"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { EditIcon } from "@/components/ui/edit-icon";
import { HeaderFilter } from "@/components/ui/header-filter";
import { Card, CardContent } from "@/components/ui/card";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Model = { id: string; name: string; status: string; rowVersion: string; categoryName?: string | null; dailyRate?: string | null; primaryImageId?: string | null; categoryUnavailable?: boolean; priceUnavailable?: boolean };
type ImageSummary = { id: string; isPrimary: boolean; isRetired: boolean };
type Pricing = { prices: { dailyRate: string; effectiveFromUtc: string; effectiveToUtc: string | null }[] };


async function fetchModels() {
  const models = await apiRequest<Model[]>("/api/admin/catalog/management/models");
  return Promise.all(models.map(async model => {
    const [category, pricing] = await Promise.all([
      model.categoryName === undefined ? apiRequest<{ categoryName?: string | null }>(`/api/admin/catalog/management/models/${model.id}/publication`).then(x => x.categoryName).catch(() => undefined) : Promise.resolve(model.categoryName),
      model.dailyRate === undefined ? apiRequest<Pricing>(`/api/admin/catalog/management/models/${model.id}/pricing`).then(x => {
        const now = Date.now();
        const utc = (value: string) => Date.parse(/(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`);
        return x.prices.find(price => utc(price.effectiveFromUtc) <= now && (!price.effectiveToUtc || utc(price.effectiveToUtc) > now))?.dailyRate ?? null;
      }).catch(() => undefined) : Promise.resolve(model.dailyRate),
    ]);
    return { ...model, categoryName: category, dailyRate: pricing, categoryUnavailable: category === undefined, priceUnavailable: pricing === undefined };
  }));
}

function ModelThumbnail({ model }: { model: Model }) {
  const [failed, setFailed] = useState(false);
  const [fallback, setFallback] = useState<{ imageId: string | null; failed: boolean } | null>(null);
  useEffect(() => {
    if (model.primaryImageId !== undefined) return;
    let active = true;
    async function findPrimary() {
      try {
        for (let page = 1; page <= 100000; page++) {
          const images = await apiRequest<ImageSummary[]>(`/api/admin/catalog/models/${model.id}/images?page=${page}`);
          const primary = images.find(image => image.isPrimary && !image.isRetired);
          if (primary || images.length < 50) {
            if (active) setFallback({ imageId: primary?.id ?? null, failed: false });
            return;
          }
        }
        if (active) setFallback({ imageId: null, failed: true });
      } catch { if (active) setFallback({ imageId: null, failed: true }); }
    }
    void findPrimary();
    return () => { active = false; };
  }, [model.id, model.primaryImageId]);
  const imageId = model.primaryImageId === undefined ? fallback?.imageId : model.primaryImageId;
  const loading = model.primaryImageId === undefined && fallback === null;
  if (!imageId || failed) return <span className="flex h-16 w-20 items-center justify-center rounded bg-muted text-center text-xs text-muted-foreground">{loading ? "Đang tải ảnh" : failed || fallback?.failed ? "Không tải được ảnh" : "Chưa có ảnh"}</span>;
  return <>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/api/admin/catalog/models/${model.id}/images/${imageId}/content`} alt={`Ảnh đại diện ${model.name}`} width={80} height={64} loading="lazy" onError={() => setFailed(true)} className="h-16 w-20 rounded object-cover" />
  </>;
}

export function ModelList() {
  const [models, setModels] = useState<Model[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<string[]>([]);
  const [orderDirection, setOrderDirection] = useState<"asc" | "desc">("asc");
  const moving = useRef(false);
  const drag = useRef<{ id: string; x: number; y: number } | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  const load = useCallback(async () => {
    const result = await fetchModels();
    setModels(result); setError(false);
  }, []);
  useEffect(() => {
    let active = true;
    fetchModels().then(data => { if (active) setModels(data); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, []);
  async function changeStatus(model: Model, status: string) {
    if (status === model.status) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/catalog/models/${model.id}/status`, { method: "PUT", headers: { "Content-Type": "application/json", "If-Match": `"${model.rowVersion}"` }, body: JSON.stringify({ status }) });
      try { await load(); }
      catch {
        setModels(null); setError(true);
        await NotificationService.warning("Đã cập nhật trạng thái nhưng không tải lại được danh sách. Vui lòng tải lại trang.");
        return;
      }
      await NotificationService.success("Đã cập nhật trạng thái mẫu xe.");
    } catch { await NotificationService.error("Không thể cập nhật. Hãy tải lại và kiểm tra điều kiện công bố."); }
    finally { setBusy(false); }
  }
  async function discontinue(model: Model) {
    if (!await NotificationService.confirm(`Ngừng hoạt động mẫu xe ${model.name}? Toàn bộ lịch sử sẽ được giữ lại.`)) return;
    setBusy(true);
    try {
      await apiRequest(`/api/admin/catalog/models/${model.id}/status`, { method: "PUT", headers: { "Content-Type": "application/json", "If-Match": `"${model.rowVersion}"` }, body: JSON.stringify({ status: "Discontinued" }) });
      await load();
      await NotificationService.success("Đã ngừng hoạt động mẫu xe.");
    } catch { await NotificationService.error("Không thể ngừng hoạt động mẫu xe. Hãy tải lại và kiểm tra trạng thái loại xe."); }
    finally { setBusy(false); }
  }
  async function move(model: Model, position: number) {
    if (!models || moving.current || position < 1 || position > models.length || models[position - 1].id === model.id) return;
    moving.current = true; setBusy(true);
    try {
      await apiRequest("/api/admin/catalog/model-order", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: model.id, position, items: models.map(x => ({ id: x.id, version: x.rowVersion })) }) });
      await load();
    } catch { await NotificationService.error("Không thể thay đổi thứ tự. Hãy tải lại danh sách."); }
    finally { moving.current = false; setBusy(false); }
  }
  function rowAt(x: number, y: number) {
    return document.elementFromPoint(x, y)?.closest<HTMLTableRowElement>("tr[data-model-id]")?.dataset.modelId ?? null;
  }
  function formatRate(rate?: string | null) {
    if (rate == null) return "Chưa có giá";
    const [integer, fraction] = rate.split(".");
    return `${integer.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}${fraction && /[1-9]/.test(fraction) ? `,${fraction.replace(/0+$/, "")}` : ""} đ`;
  }
  const categoryLabel = (model: Model) => model.categoryUnavailable ? "Không tải được loại xe" : model.categoryName ?? "Chưa có tên loại xe";
  const categoryOptions = [...new Set((models ?? []).map(categoryLabel))].sort((a, b) => a.localeCompare(b, "vi")).map(value => ({ value, label: value }));
  const statusLabels: Record<string, string> = { Active: "Đang hoạt động", Paused: "Tạm dừng", Discontinued: "Ngưng hoạt động" };
  const statusOptions = [...new Set((models ?? []).map(model => model.status))].map(value => ({ value, label: statusLabels[value] ?? value }));
  const filtering = categories.length > 0 || statuses.length > 0;
  const visibleModels = (models ?? []).map((model, index) => ({ model, index })).filter(({ model }) => (!categories.length || categories.includes(categoryLabel(model))) && (!statuses.length || statuses.includes(model.status)));
  if (orderDirection === "desc") visibleModels.reverse();
  const reorderDisabled = filtering || orderDirection === "desc";
  return <div className="space-y-5"><PageHeader title="Mẫu xe" actions={<Link href="/catalog/models/new" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Thêm mẫu xe</Link>} /><Card><CardContent>
    {error && <p role="alert">Không thể tải danh sách mẫu xe.</p>}{!models && !error && <p>Đang tải...</p>}
    {models && <><div className="overflow-x-auto rounded-xl border border-border"><table className="admin-data-table data-table w-full min-w-[900px] text-left text-sm"><thead><tr className="border-b border-border"><th className="p-3">Ảnh</th><th className="p-3">Tên xe</th><th className="p-3"><div className="flex items-center gap-2">Loại xe <HeaderFilter label="loại xe" options={categoryOptions} value={categories} onApply={setCategories} /></div></th><th className="p-3">Giá thuê</th><th className="p-3"><div className="flex items-center gap-2">Thứ tự / Kéo thả <button type="button" onClick={() => setOrderDirection(direction => direction === "asc" ? "desc" : "asc")} aria-label={orderDirection === "asc" ? "Sắp xếp thứ tự từ cao đến thấp" : "Sắp xếp thứ tự từ thấp đến cao"} title={orderDirection === "asc" ? "Sắp xếp từ cao đến thấp" : "Sắp xếp từ thấp đến cao"} className="inline-flex h-7 w-5 items-center justify-center rounded focus-visible:outline-2 focus-visible:outline-primary"><svg aria-hidden="true" viewBox="0 0 12 16" className="h-4 w-3" fill="currentColor"><path className={orderDirection === "asc" ? "text-primary" : "text-muted-foreground/50"} d="M6 2 2 6h8L6 2z" /><path className={orderDirection === "desc" ? "text-primary" : "text-muted-foreground/50"} d="m6 14 4-4H2l4 4z" /></svg></button></div></th><th className="p-3 text-center"><div className="flex items-center justify-center gap-2">Trạng thái <HeaderFilter label="trạng thái" options={statusOptions} value={statuses} onApply={setStatuses} /></div></th><th className="p-3 text-center">Thao tác</th></tr></thead><tbody>
      {visibleModels.map(({ model, index }) => <tr key={model.id} data-model-id={model.id} className={`border-b border-border ${draggedId === model.id ? "opacity-50" : ""} ${dropId === model.id && draggedId !== model.id ? "bg-primary/10" : ""}`}>
        <td className="p-3"><ModelThumbnail key={model.primaryImageId ?? "none"} model={model} /></td>
        <td className="p-3 font-medium">{model.name}</td><td className="p-3">{model.categoryUnavailable ? "Không tải được loại xe" : model.categoryName ?? "Chưa có tên loại xe"}</td><td className="whitespace-nowrap p-3 font-bold text-emerald-700 dark:text-emerald-400">{model.priceUnavailable ? "Không tải được giá" : formatRate(model.dailyRate)}</td>
        <td className="p-3"><div className="flex items-center gap-2"><button type="button" disabled={busy || reorderDisabled || models.length < 2} aria-label={`Di chuyển ${model.name}, vị trí ${index + 1}. Dùng phím mũi tên lên hoặc xuống`} title={reorderDisabled ? "Bỏ lọc và chọn thứ tự thấp đến cao để thay đổi thứ tự" : "Kéo để đổi thứ tự; dùng mũi tên lên hoặc xuống khi dùng bàn phím"} className="touch-none cursor-grab rounded p-2 text-muted-foreground hover:bg-muted active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
          onPointerDown={event => { if (event.button !== 0) return; drag.current = { id: model.id, x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
          onPointerMove={event => { const current = drag.current; if (!current || current.id !== model.id) return; if (Math.hypot(event.clientX - current.x, event.clientY - current.y) >= 5) { setDraggedId(current.id); setDropId(rowAt(event.clientX, event.clientY)); } }}
          onPointerUp={event => { const current = drag.current; const targetId = rowAt(event.clientX, event.clientY); drag.current = null; setDraggedId(null); setDropId(null); if (!current || Math.hypot(event.clientX - current.x, event.clientY - current.y) < 5 || !targetId || targetId === current.id) return; const position = models.findIndex(item => item.id === targetId) + 1; if (position) void move(model, position); }}
          onPointerCancel={() => { drag.current = null; setDraggedId(null); setDropId(null); }}
          onKeyDown={event => { if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); void move(model, index + (event.key === "ArrowUp" ? 0 : 2)); } }}><svg aria-hidden="true" width="14" height="16" viewBox="0 0 320 512" fill="currentColor"><path d="M96 64a32 32 0 1 0-64 0 32 32 0 1 0 64 0zm0 128a32 32 0 1 0-64 0 32 32 0 1 0 64 0zm-32 96a32 32 0 1 0 0 64 32 32 0 1 0 0-64zm0 128a32 32 0 1 0 0 64 32 32 0 1 0 0-64zM288 64a32 32 0 1 0-64 0 32 32 0 1 0 64 0zm-32 96a32 32 0 1 0 0 64 32 32 0 1 0 0-64zm32 160a32 32 0 1 0-64 0 32 32 0 1 0 64 0zm-32 96a32 32 0 1 0 0 64 32 32 0 1 0 0-64z" /></svg></button><span aria-label={`Thứ tự ${index + 1}`}>{index + 1}</span></div></td>
        <td className="p-3 text-center"><div className={`relative inline-flex h-9 items-center gap-2 rounded-full px-3 text-sm font-medium focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary ${model.status === "Active" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200" : model.status === "Paused" ? "bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200" : "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200"} ${busy ? "opacity-50" : ""}`}><span aria-hidden="true" className="whitespace-nowrap">{model.status === "Active" ? "Đang hoạt động" : model.status === "Paused" ? "Tạm dừng" : "Ngưng hoạt động"}</span><svg aria-hidden="true" viewBox="0 0 448 512" className="h-3 w-3 shrink-0" fill="currentColor"><path d="M201.4 374.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L224 306.7 54.6 137.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z" /></svg><select aria-label={`Trạng thái ${model.name}`} value={model.status} disabled={busy} onChange={e => void changeStatus(model, e.target.value)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"><option className="bg-white text-emerald-800" value="Active">Đang hoạt động</option><option className="bg-white text-amber-700" value="Paused">Tạm dừng</option><option className="bg-white text-gray-600" value="Discontinued">Ngưng hoạt động</option></select></div></td>
        <td className="p-3"><div className="flex items-center justify-center gap-2"><Link href={`/catalog/models/${model.id}/edit`} aria-label={`Sửa ${model.name}`} title="Sửa" className="inline-flex h-9 w-9 items-center justify-center rounded hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary"><EditIcon /></Link><button type="button" aria-label={`Ngừng hoạt động ${model.name}`} title="Ngừng hoạt động" className="inline-flex h-9 w-9 items-center justify-center rounded text-red-500 hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50" disabled={busy || model.status === "Discontinued"} onClick={() => void discontinue(model)}><svg aria-hidden="true" viewBox="0 0 448 512" width="14" height="14" fill="currentColor"><path d="M135.2 17.7 128 32H32C14.3 32 0 46.3 0 64s14.3 32 32 32h384c17.7 0 32-14.3 32-32s-14.3-32-32-32h-96l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM32 128l21.2 339c1.6 25.3 22.6 45 47.9 45h245.8c25.3 0 46.3-19.7 47.9-45L416 128H32z" /></svg></button></div></td>
      </tr>)}
    </tbody></table>{visibleModels.length === 0 && <p className="py-4">{models.length === 0 ? "Chưa có mẫu xe." : "Không có mẫu xe phù hợp với bộ lọc."}</p>}</div>{reorderDisabled && <p className="pt-3 text-sm text-muted-foreground">Bỏ lọc và chọn thứ tự thấp đến cao để thay đổi thứ tự mẫu xe.</p>}</>}
  </CardContent></Card></div>;
}
