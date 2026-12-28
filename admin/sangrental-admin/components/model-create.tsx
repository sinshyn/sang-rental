"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ApiError, apiRequest } from "@/services/api-client";
import Link from "next/link";
import { NotificationService } from "@/services/notification-service";
import { MoneyInput } from "@/components/money-input";
import { ModelFormLayout } from "@/components/model-form-layout";
import { ModelImagePicker } from "@/components/model-image-picker";
import { RichTextEditor } from "@/components/rich-text-editor";

type Choice = { id: string; name: string };
type Options = { categories: Choice[]; brands: Choice[] };
type Draft = { id: string; existing: boolean };
type ImageItem = { id: string; rowVersion: string; isPrimary: boolean };
type PendingUpload = { signature: string; code: string; hashes: string[]; ids: string[] };
type Model = { id: string; rowVersion: string };

export function failureReason(error: unknown): string {
  if (!(error instanceof ApiError)) return "Không nhận được phản hồi đáng tin cậy từ máy chủ. Hãy kiểm tra kết nối và trạng thái bản nháp trước khi thử lại.";
  const body = error.body as { code?: unknown } | null;
  const code = typeof body?.code === "string" ? body.code : "";
  const messages: Record<string, string> = {
    "media.disabled": "Chức năng tải ảnh chưa được bật trên máy chủ.",
    "media.too_large": "Ảnh vượt quá dung lượng máy chủ cho phép.",
    "media.too_large_or_invalid_form": "Ảnh quá lớn hoặc dữ liệu tải lên không hợp lệ.",
    "media.invalid_image": "Tệp ảnh không hợp lệ hoặc bị hỏng.",
    "media.unsupported_format": "Định dạng ảnh không được hỗ trợ.",
    "media.extension_mismatch": "Phần mở rộng không khớp với định dạng ảnh.",
    "media.too_many_pixels": "Kích thước ảnh vượt giới hạn cho phép.",
    "media.animated_content_not_supported": "Ảnh động không được hỗ trợ.",
    "media.storage_unavailable": "Không thể truy cập kho lưu trữ ảnh.",
    "media.unavailable": "Dịch vụ ảnh hiện không khả dụng.",
    "media.request_conflict": "Ảnh đã được thay đổi hoặc mã yêu cầu không khớp. Hãy kiểm tra bản nháp trước khi tiếp tục.",
    "catalog.publication_incomplete": "Loại xe, hãng xe, nội dung tiếng Việt hoặc ảnh chưa đủ điều kiện công bố.",
    "catalog.specification_unverified": "Thông số kỹ thuật của mẫu chưa được xác minh.",
    "catalog.parent_unavailable": "Loại xe hoặc hãng xe không còn hoạt động.",
    "pricing.invalid_policy": "Ngưỡng hoặc tỷ lệ phụ thu không hợp lệ.",
    "pricing.invalid": "Giá thuê hoặc nội dung phù hợp không hợp lệ.",
    "catalog.description_too_long": "Mô tả vượt quá giới hạn cho phép.",
    "auth.csrf_invalid": "Phiên bảo mật đã thay đổi. Hãy tải lại trang và thử lại.",
    "concurrency.resource_changed": "Dữ liệu đã thay đổi; hãy tải lại trước khi công bố.",
  };
  if (messages[code]) return messages[code];
  if (error.status === 401) return "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.";
  if (error.status === 403) return "Tài khoản không có quyền thực hiện thao tác này.";
  return `Máy chủ trả về lỗi HTTP ${error.status}${code ? ` (${code})` : ""}.`;
}

export function ModelCreate() {
  const router = useRouter();
  const code = useRef("");
  const submitting = useRef(false);
  const pendingRef = useRef<PendingUpload | null>(null);
  const [options, setOptions] = useState<Options | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState(false);
  const [recoveryId, setRecoveryId] = useState<string | null>(null);
  const [hasPending, setHasPending] = useState(false);
  async function startAnotherDraft() {
    if (!await NotificationService.confirm("Bản nháp và ảnh đã lưu vẫn được giữ trong danh sách mẫu xe. Bắt đầu mẫu khác?")) return;
    pendingRef.current = null;
    try { localStorage.removeItem("sangrental.pending-model-v2"); sessionStorage.removeItem("sangrental.pending-model"); } catch { /* Storage may be unavailable. */ }
    setHasPending(false); setRecoveryId(null); setError("");
  }
  useEffect(() => { let active = true; apiRequest<Options>("/api/admin/catalog/management/model-options").then(x => { if (active) { setOptions(x); try { setHasPending(!!localStorage.getItem("sangrental.pending-model-v2") || !!sessionStorage.getItem("sangrental.pending-model")); } catch { /* Storage is optional. */ } } }).catch(() => { if (active) setError("Không thể tải loại xe và hãng xe."); }); return () => { active = false; }; }, []);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = new FormData(event.currentTarget);
    const thumbnail = form.get("thumbnail");
    const gallery = form.getAll("gallery").filter((x): x is File => x instanceof File && x.size > 0);
    if (!(thumbnail instanceof File) || thumbnail.size === 0 || gallery.length + 1 > 10 || [thumbnail, ...gallery].some(x => x.size > 10 * 1024 * 1024)) { setError("Chọn ảnh đại diện và tối đa 10 ảnh, mỗi ảnh không quá 10 MiB."); return; }
    const val = (key: string) => String(form.get(key) ?? "").trim();
    if (val("description").length > 9992) { setError("Mô tả không được vượt quá 9.992 ký tự."); return; }
    const storageKey = "sangrental.pending-model-v2";
    const files = [thumbnail, ...gallery];
    submitting.current = true; setBusy(true); setError("");
    let modelId: string | undefined;
    let stage = "Kiểm tra ảnh";
    try {
      const hashes = await Promise.all(files.map(async file => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer())), byte => byte.toString(16).padStart(2, "0")).join("")));
      const signatureData = JSON.stringify([val("name"), val("category"), val("brand"), val("rate"), val("summary"), val("description"), form.has("featured"), custom, val("firstMinutes"), val("firstPercent"), val("secondMinutes"), val("secondPercent"), val("reason"), form.has("approved")]);
      const signature = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(signatureData))), byte => byte.toString(16).padStart(2, "0")).join("");
      let pending = pendingRef.current;
      try { pending ??= JSON.parse(localStorage.getItem(storageKey) ?? "null") as PendingUpload | null; } catch { /* Keep the in-memory copy when storage is unavailable. */ }
      let oldPending = false;
      try { oldPending = !!sessionStorage.getItem("sangrental.pending-model"); } catch { /* Storage is optional. */ }
      if (!pending && oldPending)
        throw new Error("Có bản nháp từ phiên bản cũ. Hãy kiểm tra danh sách mẫu trước khi bắt đầu mẫu mới.");
      if (pending && (!Array.isArray(pending.hashes) || !Array.isArray(pending.ids)))
        throw new Error("Bản nháp cũ chưa có thông tin phục hồi ảnh; hãy mở phần quản lý mẫu để tiếp tục.");
      if (pending && (pending.signature !== signature || JSON.stringify(pending.hashes) !== JSON.stringify(hashes) || pending.ids.length !== files.length))
        throw new Error("Thông tin hoặc ảnh đã khác lần gửi trước. Nếu bản nháp được tạo trước khi bỏ lý do kiểm duyệt, hãy kiểm tra mẫu đã lưu trong danh sách và tiếp tục công bố từ đó.");
      pending ??= { signature, code: `model-${crypto.randomUUID().replaceAll("-", "")}`, hashes, ids: files.map(() => crypto.randomUUID()) };
      pendingRef.current = pending;
      setHasPending(true);
      code.current = pending.code;
      try { localStorage.setItem(storageKey, JSON.stringify(pending)); } catch { /* The in-memory copy still supports retries without reloading. */ }
      const details = { categoryId: val("category"), brandId: val("brand"), code: code.current, name: val("name"), dailyRate: val("rate"), summary: val("summary"), description: val("description"), showOnHome: form.has("featured"), firstMinutes: custom ? Number(val("firstMinutes")) : null, firstPercent: custom ? val("firstPercent") : null, secondMinutes: custom ? Number(val("secondMinutes")) : null, secondPercent: custom ? val("secondPercent") : null };
      stage = "Tạo bản nháp";
      const draft = await apiRequest<Draft>("/api/admin/catalog/management/models/draft-with-price", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(details) });
      modelId = draft.id;
      const imagesPath = `/api/admin/catalog/models/${modelId}/images`;
      for (const [index, file] of files.entries()) {
        stage = index === 0 ? "Tải ảnh đại diện" : `Tải ảnh bổ sung ${index}`;
        let image: { id: string };
        try { image = await apiRequest<{ id: string }>(`${imagesPath}/requests/${pending.ids[index]}`); }
        catch (cause) {
          if (!(cause instanceof ApiError) || cause.status !== 404) throw cause;
          const body = new FormData(); body.set("file", file);
          image = await apiRequest<{ id: string }>(imagesPath, { method: "POST", headers: { "Idempotency-Key": pending.ids[index] }, body });
        }
        if (index === 0) {
          stage = "Chọn ảnh đại diện";
          let saved: ImageItem | undefined;
          for (let page = 1; !saved; page++) {
            const images = await apiRequest<ImageItem[]>(`${imagesPath}?page=${page}`);
            saved = images.find(x => x.id === image.id);
            if (images.length < 50) break;
          }
          if (!saved) throw new Error("Image not found after upload");
          if (!saved.isPrimary) await apiRequest(`${imagesPath}/${image.id}/primary`, { method: "POST", headers: { "If-Match": `"${saved.rowVersion}"` } });
        }
      }
      stage = "Đọc trạng thái mẫu";
      const model = await apiRequest<Model>(`/api/admin/catalog/management/models/${modelId}/publication`);
      stage = "Công bố mẫu";
      await apiRequest(`/api/admin/catalog/models/${modelId}/publication`, { method: "POST", headers: { "Content-Type": "application/json", "If-Match": `"${model.rowVersion}"` }, body: JSON.stringify({ displayNameVi: details.name, summaryVi: details.summary, descriptionVi: details.description, confirmApproval: form.has("approved"), showOnHome: details.showOnHome }) });
      pendingRef.current = null;
      setHasPending(false);
      try { localStorage.removeItem(storageKey); } catch { /* Storage may be unavailable. */ }
      await NotificationService.success("Đã công bố mẫu xe."); router.push("/catalog/models");
    } catch (cause) {
      if (modelId) setRecoveryId(modelId);
      const reason = cause instanceof Error && !(cause instanceof ApiError) && stage === "Kiểm tra ảnh" ? cause.message : failureReason(cause);
      setError(`${stage} thất bại. ${reason}${modelId ? " Mẫu đã được lưu nháp; nhấn thử lại để tiếp tục." : ""}`);
    } finally { submitting.current = false; setBusy(false); }
  }
  return <ModelFormLayout title="Thêm mẫu xe">{error && <p role="alert" className="text-destructive">{error}</p>}{hasPending && <div className="py-3"><p className="text-sm">Có yêu cầu chưa hoàn tất. Sau khi tải lại trang, nhập lại thông tin và chọn đúng các ảnh theo thứ tự ban đầu để tiếp tục.</p><Button type="button" variant="outline" disabled={busy} onClick={() => void startAnotherDraft()}>Bắt đầu mẫu khác</Button></div>}{recoveryId && <div className="flex flex-wrap gap-4 py-3"><Link className="text-primary underline" href={`/catalog/models/${recoveryId}/images`}>Kiểm tra ảnh đã tải</Link><Link className="text-primary underline" href={`/catalog/models/${recoveryId}/publication`}>Tiếp tục công bố mẫu</Link></div>}{!options && !error && <p>Đang tải...</p>}{options && <form className="space-y-4" onSubmit={submit}>
    <Input label="Tên mẫu xe" name="name" required maxLength={160} />
    <Select label="Loại xe" name="category" required><option value="">Chọn loại xe</option>{options.categories.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
    <Select label="Hãng xe" name="brand" required><option value="">Chọn hãng xe</option>{options.brands.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
    <MoneyInput label="Giá thuê mỗi ngày (VND)" name="rate" />
    <label className="flex gap-2 text-sm"><input type="checkbox" checked={custom} onChange={e => setCustom(e.target.checked)} />Cấu hình ngưỡng phụ thu giờ lẻ (không bắt buộc)</label>
    {custom ? <div className="grid gap-3 sm:grid-cols-2"><Input label="Ngưỡng đầu (phút)" name="firstMinutes" type="number" min="1" max="1438" required /><Input label="Phụ thu ngưỡng đầu (%)" name="firstPercent" type="number" min="0" max="100" step="0.01" required /><Input label="Ngưỡng tiếp theo (phút)" name="secondMinutes" type="number" min="1" max="1439" required /><Input label="Phụ thu ngưỡng tiếp theo (%)" name="secondPercent" type="number" min="0" max="100" step="0.01" required /></div> : <p className="text-sm text-muted-foreground">Nếu không cấu hình, mỗi khoảng thời gian lẻ dương tính một ngày.</p>}
    <Input label="Phù hợp" name="summary" maxLength={1000} /><RichTextEditor name="description" />
    <ModelImagePicker required disabled={busy} />
    <label className="flex gap-2 text-sm"><input name="featured" type="checkbox" />Hiển thị trên trang chủ</label><label className="flex gap-2 text-sm"><input name="approved" type="checkbox" required />Tôi xác nhận đã kiểm duyệt toàn bộ mẫu xe và ảnh.</label><Button type="submit" isLoading={busy}>{recoveryId ? "Thử lại và công bố mẫu xe" : "Duyệt và công bố mẫu xe"}</Button>
  </form>}</ModelFormLayout>;
}
