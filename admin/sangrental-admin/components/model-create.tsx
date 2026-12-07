"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import { MoneyInput } from "@/components/money-input";
import { RichTextEditor } from "@/components/rich-text-editor";

type Choice = { id: string; name: string };
type Options = { categories: Choice[]; brands: Choice[] };
type Draft = { id: string; existing: boolean };
type ImageItem = { id: string; rowVersion: string };
type Model = { id: string; rowVersion: string };

export function ModelCreate() {
  const router = useRouter();
  const code = useRef("");
  const submitting = useRef(false);
  const [options, setOptions] = useState<Options | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState(false);
  useEffect(() => { let active = true; apiRequest<Options>("/api/admin/catalog/management/model-options").then(x => { if (active) setOptions(x); }).catch(() => { if (active) setError("Không thể tải loại xe và hãng xe."); }); return () => { active = false; }; }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = new FormData(event.currentTarget);
    const thumbnail = form.get("thumbnail");
    const gallery = form.getAll("gallery").filter((x): x is File => x instanceof File && x.size > 0);
    if (!(thumbnail instanceof File) || thumbnail.size === 0 || gallery.length + 1 > 10 || [thumbnail, ...gallery].some(x => x.size > 10 * 1024 * 1024)) { setError("Chọn ảnh đại diện và tối đa 10 ảnh, mỗi ảnh không quá 10 MiB."); return; }
    const val = (key: string) => String(form.get(key) ?? "").trim();
    if (val("description").length > 9992) { setError("Mô tả không được vượt quá 9.992 ký tự."); return; }
    const signature = JSON.stringify([val("name"), val("category"), val("brand")]);
    const storageKey = "sangrental.pending-model";
    try {
      const pending = JSON.parse(sessionStorage.getItem(storageKey) ?? "null") as { signature?: string; code?: string } | null;
      code.current = pending?.signature === signature && pending.code ? pending.code : `model-${crypto.randomUUID().replaceAll("-", "")}`;
      sessionStorage.setItem(storageKey, JSON.stringify({ signature, code: code.current }));
    } catch { if (!code.current) code.current = `model-${crypto.randomUUID().replaceAll("-", "")}`; }
    const details = { categoryId: val("category"), brandId: val("brand"), code: code.current, name: val("name"), dailyRate: val("rate"), summary: val("summary"), description: val("description"), showOnHome: form.has("featured"), firstMinutes: custom ? Number(val("firstMinutes")) : null, firstPercent: custom ? val("firstPercent") : null, secondMinutes: custom ? Number(val("secondMinutes")) : null, secondPercent: custom ? val("secondPercent") : null };
    submitting.current = true; setBusy(true); setError("");
    let modelId: string | undefined;
    try {
      const draft = await apiRequest<Draft>("/api/admin/catalog/management/models/draft-with-price", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(details) });
      modelId = draft.id;
      try { sessionStorage.removeItem(storageKey); } catch { /* Storage may be unavailable. */ }
      if (draft.existing) { router.push(`/catalog/models/${modelId}/images`); return; }
      const imagesPath = `/api/admin/catalog/models/${modelId}/images`;
      for (const file of [thumbnail, ...gallery]) {
        const body = new FormData(); body.set("file", file);
        const image = await apiRequest<{ id: string }>(imagesPath, { method: "POST", body });
        if (file === thumbnail) {
          const images = await apiRequest<ImageItem[]>(imagesPath);
          const saved = images.find(x => x.id === image.id);
          if (!saved) throw new Error("Image not found after upload");
          await apiRequest(`${imagesPath}/${image.id}/primary`, { method: "POST", headers: { "If-Match": `"${saved.rowVersion}"` } });
        }
      }
      const models = await apiRequest<Model[]>("/api/admin/catalog/management/models");
      const model = models.find(x => x.id === modelId);
      if (!model) throw new Error("Model not found after upload");
      await apiRequest(`/api/admin/catalog/models/${modelId}/publication`, { method: "POST", headers: { "Content-Type": "application/json", "If-Match": `"${model.rowVersion}"` }, body: JSON.stringify({ reason: val("reason"), displayNameVi: details.name, summaryVi: details.summary, descriptionVi: details.description, confirmApproval: form.has("approved"), showOnHome: details.showOnHome }) });
      await NotificationService.success("Đã công bố mẫu xe."); router.push("/catalog/models");
    } catch {
      if (modelId) { await NotificationService.warning("Mẫu đã được lưu nháp nhưng chưa hoàn tất ảnh hoặc công bố. Hãy kiểm tra ảnh và duyệt lại trước khi thử tiếp."); router.push(`/catalog/models/${modelId}/images`); }
      else setError("Không thể tạo mẫu. Kiểm tra dữ liệu, giá và ngưỡng phụ thu trước khi thử lại.");
    } finally { submitting.current = false; setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title="Thêm mẫu xe" /><Card><CardContent>{error && <p role="alert" className="text-destructive">{error}</p>}{!options && !error && <p>Đang tải...</p>}{options && <form className="space-y-4" onSubmit={submit}>
    <Input label="Tên mẫu xe" name="name" required maxLength={160} />
    <Select label="Loại xe" name="category" required><option value="">Chọn loại xe</option>{options.categories.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
    <Select label="Hãng xe" name="brand" required><option value="">Chọn hãng xe</option>{options.brands.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
    <MoneyInput label="Giá thuê mỗi ngày (VND)" name="rate" />
    <label className="flex gap-2 text-sm"><input type="checkbox" checked={custom} onChange={e => setCustom(e.target.checked)} />Cấu hình ngưỡng phụ thu giờ lẻ</label>
    {custom ? <div className="grid gap-3 sm:grid-cols-2"><Input label="Ngưỡng đầu (phút)" name="firstMinutes" type="number" min="1" max="1438" required /><Input label="Phụ thu ngưỡng đầu (%)" name="firstPercent" type="number" min="0" max="100" step="0.01" required /><Input label="Ngưỡng tiếp theo (phút)" name="secondMinutes" type="number" min="1" max="1439" required /><Input label="Phụ thu ngưỡng tiếp theo (%)" name="secondPercent" type="number" min="0" max="100" step="0.01" required /></div> : <p className="text-sm text-muted-foreground">Nếu không cấu hình, mỗi khoảng thời gian lẻ dương tính một ngày.</p>}
    <Input label="Tóm tắt" name="summary" maxLength={1000} /><RichTextEditor name="description" />
    <label className="block text-sm">Ảnh đại diện<input name="thumbnail" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp" required className="block" /></label><label className="block text-sm">Ảnh bổ sung<input name="gallery" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp" multiple className="block" /></label>
    <Input label="Lý do kiểm duyệt" name="reason" required maxLength={1000} /><label className="flex gap-2 text-sm"><input name="featured" type="checkbox" />Hiển thị trên trang chủ</label><label className="flex gap-2 text-sm"><input name="approved" type="checkbox" required />Tôi xác nhận đã kiểm duyệt toàn bộ mẫu xe và ảnh.</label><Button type="submit" isLoading={busy}>Duyệt và công bố mẫu xe</Button>
  </form>}</CardContent></Card></div>;
}
