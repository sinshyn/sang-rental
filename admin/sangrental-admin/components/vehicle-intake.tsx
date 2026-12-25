"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faImage, faUpload, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useRouter } from "next/navigation";
import { ModelImagePicker } from "@/components/model-image-picker";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { InsuranceDatePicker } from "@/components/ui/insurance-date-picker";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { apiRequest, ApiError } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Model = { id: string; code: string; name: string; status: string; vehicleFamilyCode?: string };
const pendingKey = "vehicle-intake-request";

function intakeErrorDetail(error: ApiError, code: string): string {
  const body = typeof error.body === "object" && error.body !== null ? error.body as Record<string, unknown> : {};
  const field = body.field === "document" ? "Ảnh giấy đăng ký" : body.field === "photo" && typeof body.index === "number" ? `Ảnh xe thứ ${body.index}` : "Ảnh tải lên";
  const mediaErrors: Record<string, string> = {
    "media.invalid_image": "không đọc được hoặc tệp không phải ảnh hợp lệ.",
    "media.unsupported_format": "không thuộc định dạng JPG, PNG hoặc WebP được hỗ trợ.",
    "media.extension_mismatch": "có đuôi tệp không khớp với định dạng ảnh thực tế.",
    "media.too_large": "vượt quá giới hạn dung lượng cho phép.",
    "media.too_many_pixels": "có kích thước hoặc độ phân giải vượt quá giới hạn hệ thống.",
    "media.animated_content_not_supported": "không hỗ trợ ảnh động.",
    "media.invalid": "không hợp lệ hoặc không được hỗ trợ.",
  };
  if (code in mediaErrors) return `${field} ${mediaErrors[code]}`;
  if (code === "vehicle.plate_in_use") return "Biển số đang được sử dụng.";
  if (code === "vehicle.duplicate_vin") return "VIN đã tồn tại.";
  if (code === "vehicle.model_unavailable") return "Mẫu xe không còn hoạt động.";
  if (code === "auth.csrf_invalid") return "Phiên bảo mật đã thay đổi. Vui lòng tải lại trang và thử lại.";
  if (error.status === 401) return "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";
  if (error.status === 403) return "Tài khoản không có quyền thêm xe.";
  if (error.status === 413) return "Tổng dung lượng tải lên vượt quá giới hạn cho phép.";
  return "Kiểm tra dữ liệu, quyền và kích thước ảnh rồi thử lại.";
}

export function VehicleIntake() {
  const router = useRouter();
  const [models, setModels] = useState<Model[]>([]);
  const [modelId, setModelId] = useState("");
  const [mode, setMode] = useState("draft");
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [documentPreview, setDocumentPreview] = useState<string | null>(null);
  const [documentName, setDocumentName] = useState("");
  const documentInput = useRef<HTMLInputElement>(null);
  const [identifierErrors, setIdentifierErrors] = useState<{ plate: string; vin: string }>({ plate: "", vin: "" });
  const checkSequence = useRef({ plate: 0, vin: 0 });
  const lock = useRef(false);
  useEffect(() => { let active = true; void Promise.resolve().then(() => { if (active) setPending(sessionStorage.getItem(pendingKey)); }); apiRequest<Model[]>("/api/admin/catalog/management/models").then(data => { if (active) setModels(data); }).catch(() => { if (active) setLoadError(true); }); return () => { active = false; }; }, []);
  useEffect(() => () => { if (documentPreview) URL.revokeObjectURL(documentPreview); }, [documentPreview]);
  const model = models.find(item => item.id === modelId);
  function clearIdentifierError(kind: "plate" | "vin") {
    checkSequence.current[kind]++;
    setIdentifierErrors(current => ({ ...current, [kind]: "" }));
  }
  async function checkIdentifier(kind: "plate" | "vin", value: string) {
    const sequence = ++checkSequence.current[kind];
    const trimmed = value.trim();
    if (!trimmed) { setIdentifierErrors(current => ({ ...current, [kind]: "" })); return; }
    try {
      const result = await apiRequest<{ duplicate: boolean }>("/api/admin/fleet/intake/vehicles/check-duplicate", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, value: trimmed }),
      });
      if (checkSequence.current[kind] === sequence) setIdentifierErrors(current => ({ ...current, [kind]: result.duplicate ? (kind === "plate" ? "Biển số này đang được sử dụng." : "Số khung (VIN) này đã tồn tại.") : "" }));
    } catch {
      if (checkSequence.current[kind] === sequence) setIdentifierErrors(current => ({ ...current, [kind]: "Không kiểm tra được. Hệ thống sẽ kiểm tra lại khi lưu." }));
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !model || !model.vehicleFamilyCode || pending || sessionStorage.getItem(pendingKey)) return;
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    const thumbnail = form.get("thumbnail");
    const gallery = form.getAll("gallery").filter((file): file is File => file instanceof File && file.size > 0);
    const photos = [...(thumbnail instanceof File && thumbnail.size > 0 ? [thumbnail] : []), ...gallery];
    if (gallery.length && !(thumbnail instanceof File && thumbnail.size > 0)) { await NotificationService.error("Vui lòng chọn ảnh đại diện trước khi thêm ảnh bổ sung."); return; }
    if (photos.length > 10 || photos.some(file => file.size > 10 * 1024 * 1024)) { await NotificationService.error("Tối đa 10 ảnh xe, mỗi ảnh không quá 10 MB."); return; }
    const document = form.get("document");
    if (document instanceof File && document.size > 10 * 1024 * 1024) { await NotificationService.error("Ảnh cà vẹt không được quá 10 MB."); return; }
    const ready = value("mode") === "ready";
    if (ready && !form.has("inspectionConfirmed")) { await NotificationService.warning("Vui lòng xác nhận đã kiểm tra xe trước khi cho thuê."); return; }
    const requestId = crypto.randomUUID();
    const payload = { requestId, modelId, plate: value("plate"), color: value("color"), manufacturingYear: value("year") ? Number(value("year")) : null,
      vin: value("vin") || null, engineNumber: value("engine") || null,
      insuranceExpiresOn: value("insurance") || null, inspectionExpiresOn: model.vehicleFamilyCode === "Car" ? value("inspection") || null : null,
      notes: value("notes") || null, ready };
    const data = new FormData(); data.set("data", JSON.stringify(payload)); photos.forEach(file => data.append("photo", file));
    if (document instanceof File && document.size) data.append("document", document);
    lock.current = true; setBusy(true); sessionStorage.setItem(pendingKey, requestId); setPending(requestId);
    try {
      const result = await apiRequest<{ id: string }>("/api/admin/fleet/intake/vehicles", { method: "POST", body: data });
      sessionStorage.removeItem(pendingKey); setPending(null);
      await NotificationService.success("Đã thêm xe vào kho."); router.push(`/fleet/vehicles/${result.id}`);
    } catch (error) {
      const code = error instanceof ApiError && typeof error.body === "object" && error.body !== null && "code" in error.body ? String(error.body.code) : "";
      const rejected = error instanceof ApiError && ([400, 401, 403, 413].includes(error.status) || ["vehicle.plate_in_use", "vehicle.model_unavailable", "vehicle.duplicate_vin"].includes(code));
      if (rejected) {
        sessionStorage.removeItem(pendingKey); setPending(null);
        if (code === "vehicle.plate_in_use") setIdentifierErrors(current => ({ ...current, plate: "Biển số này đang được sử dụng." }));
        if (code === "vehicle.duplicate_vin") setIdentifierErrors(current => ({ ...current, vin: "Số khung (VIN) này đã tồn tại." }));
        const detail = intakeErrorDetail(error as ApiError, code);
        await NotificationService.error(`Không thể tạo xe. ${detail}`);
      } else await NotificationService.error("Chưa xác nhận được kết quả. Vui lòng kiểm tra hồ sơ đã gửi trước khi tạo lại để tránh trùng xe.");
    } finally { lock.current = false; setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title="Thêm xe vào kho" />
    {loadError && <p role="alert" className="text-destructive">Không tải được danh sách mẫu xe.</p>}
    {pending && <div role="alert" className="rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-900">Yêu cầu trước chưa được xác nhận. <Link className="underline" href={`/fleet/vehicles/${pending}`}>Kiểm tra hồ sơ xe</Link>. Nếu đã xác định xe chưa được tạo, <button type="button" className="underline" onClick={() => { sessionStorage.removeItem(pendingKey); setPending(null); }}>cho phép nhập lại</button>.</div>}
    <form onSubmit={submit} className="space-y-5"><div className="grid gap-5 xl:grid-cols-2"><div className="space-y-5">
      <Card><CardHeader><CardTitle>Thông tin cơ bản</CardTitle></CardHeader><CardContent><div className="grid gap-4 sm:grid-cols-2">
        <Select label="Mẫu xe" name="model" required value={modelId} onChange={event => setModelId(event.target.value)} containerClassName="sm:col-span-2"><option value="">Chọn mẫu xe</option>{models.filter(item => item.status === "Active").map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</Select>
        {model && !model.vehicleFamilyCode && <p className="text-destructive sm:col-span-2">API chưa trả phân loại xe. Cần cập nhật backend trước khi tiếp tục.</p>}
        <Input label="Biển số xe" name="plate" required maxLength={32} error={identifierErrors.plate} onChange={() => clearIdentifierError("plate")} onBlur={event => void checkIdentifier("plate", event.currentTarget.value)} /><Input label="Màu sắc" name="color" required maxLength={80} />
        <Input label="Năm sản xuất" name="year" type="number" min={1} max={32767} /><Input label="Số khung (VIN)" name="vin" maxLength={100} error={identifierErrors.vin} onChange={() => clearIdentifierError("vin")} onBlur={event => void checkIdentifier("vin", event.currentTarget.value)} />
        <Input label="Số máy" name="engine" maxLength={100} />
      </div></CardContent></Card>
      <Card><CardHeader><CardTitle>Tình trạng và vận hành</CardTitle></CardHeader><CardContent><div className="space-y-4"><Select label="Tình trạng xe" name="mode" value={mode} onChange={event => setMode(event.target.value)}><option value="draft">Chờ kiểm tra (nháp)</option><option value="ready">Sẵn sàng cho thuê</option></Select><Input label="Trạng thái khai thác" value={mode === "ready" ? "Đang khai thác" : "Nháp"} readOnly /><label className="flex gap-2 text-sm"><input type="checkbox" name="inspectionConfirmed" />Tôi đã kiểm tra và xác nhận xe đủ điều kiện sẵn sàng cho thuê.</label><p className="text-sm text-muted-foreground">Chọn sẵn sàng chỉ sau khi kiểm tra xe; hệ thống sẽ ghi nhận kết quả kiểm tra.</p></div></CardContent></Card>
      <Card><CardHeader><CardTitle>Hồ sơ pháp lý</CardTitle></CardHeader><CardContent><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2 sm:col-span-2">
        <p className="text-sm font-medium">Ảnh giấy đăng ký xe (cà vẹt)</p>
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-input bg-muted/30 p-4">
          {documentPreview ? (
            // Ảnh xem trước dùng URL tạm của tệp được chọn trên máy.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={documentPreview} alt="Xem trước ảnh giấy đăng ký xe đã chọn" className="h-24 w-36 rounded-lg border border-border bg-background object-contain" />
          ) : <div aria-hidden="true" className="flex h-24 w-36 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground"><FontAwesomeIcon icon={faImage} className="h-7 w-7" /></div>}
          <div className="min-w-0 flex-1 space-y-2">
            <p className="break-all text-sm font-medium">{documentName || "Chưa chọn ảnh"}</p>
            <p id="vehicle-document-hint" className="text-xs text-muted-foreground">Chọn ảnh giấy đăng ký xe, tối đa 10 MB.</p>
            <div className="flex flex-wrap gap-2">
              <input ref={documentInput} id="vehicle-document" className="peer sr-only" type="file" name="document" accept="image/*" disabled={busy} aria-label="Ảnh giấy đăng ký xe (cà vẹt)" aria-describedby="vehicle-document-hint" onChange={event => { const file = event.currentTarget.files?.[0]; setDocumentName(file?.name || ""); setDocumentPreview(file ? URL.createObjectURL(file) : null); }} />
              <label htmlFor="vehicle-document" className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary peer-disabled:cursor-not-allowed peer-disabled:opacity-50"><FontAwesomeIcon icon={faUpload} aria-hidden="true" />{documentPreview ? "Thay ảnh" : "Chọn ảnh"}</label>
              {documentPreview && <button type="button" disabled={busy} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-accent disabled:opacity-50" onClick={() => { if (documentInput.current) documentInput.current.value = ""; setDocumentName(""); setDocumentPreview(null); }}><FontAwesomeIcon icon={faXmark} aria-hidden="true" />Bỏ ảnh</button>}
            </div>
          </div>
        </div>
      </div><InsuranceDatePicker />{model?.vehicleFamilyCode === "Car" && <Input label="Hạn đăng kiểm" type="date" name="inspection" className="h-11 min-w-0 cursor-pointer bg-background px-4 text-foreground [color-scheme:light] dark:[color-scheme:dark] [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60 [&::-webkit-calendar-picker-indicator]:hover:opacity-100" />}</div></CardContent></Card>
    </div><div className="space-y-5"><Card><CardHeader><CardTitle>Hình ảnh xe thực tế</CardTitle></CardHeader><CardContent><div className="space-y-4"><p className="text-sm text-muted-foreground">Tối đa 10 ảnh, mỗi ảnh không quá 10 MB (JPG, PNG, WebP, GIF, BMP)</p><ModelImagePicker disabled={busy} accept="image/*" /></div>
    </CardContent></Card><Card><CardHeader><CardTitle>Thông tin bổ sung</CardTitle></CardHeader><CardContent><label className="block text-sm" htmlFor="vehicle-notes">Ghi chú</label><textarea id="vehicle-notes" name="notes" maxLength={5000} rows={5} className="mt-2 w-full rounded-lg border border-input bg-transparent p-3 text-sm" /></CardContent></Card></div></div>
      <div className="flex justify-end gap-3"><Link href="/fleet" className="rounded-lg border border-border px-4 py-2 text-sm">Hủy</Link><Button type="submit" isLoading={busy} disabled={busy || !!pending || !model?.vehicleFamilyCode}>Lưu xe</Button></div>
    </form></div>;
}
