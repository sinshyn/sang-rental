"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { apiRequest, ApiError } from "@/services/api-client";
import { Card, CardContent } from "@/components/ui/card";
import { NotificationService } from "@/services/notification-service";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTrashCan } from "@fortawesome/free-solid-svg-icons";

type Media = { id: string; kind: string; isPrimary: boolean };
export function VehicleMedia({ id, rowVersion, onUpdated }: { id: string; rowVersion: string; onUpdated: () => Promise<void> }) {
  const [items, setItems] = useState<Media[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const [preview, setPreview] = useState<{ id: string; title: string } | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const previewDialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const target = () => document.getElementById("vehicle-media-management") ?? undefined;
  const notification = {
    confirm: (text: string) => NotificationService.confirm(text, target()),
    success: (text: string) => NotificationService.success(text, target()),
    error: (text: string) => NotificationService.error(text, target()),
    warning: (text: string) => NotificationService.warning(text, target()),
    info: (text: string) => NotificationService.info(text, target()),
  };
  const pendingKey = `vehicle-media-pending-${id}`;
  const endpoint = `/api/admin/fleet/intake/vehicles/${id}/media`;
  useEffect(() => { const dialog = previewDialog.current; if (!dialog) return; if (preview && !dialog.open) dialog.showModal(); else if (!preview && dialog.open) dialog.close(); }, [preview]);
  function openPreview(id: string, title: string) { setPreviewError(false); setPreview({ id, title }); }
  useEffect(() => { let active = true; void Promise.resolve().then(() => { if (active) setPending(sessionStorage.getItem(pendingKey)); }); apiRequest<Media[]>(endpoint).then(data => { if (active) setItems(data); }).catch(() => { if (active) setError(true); }); return () => { active = false; }; }, [endpoint, pendingKey]);
  async function reload() { const data = await apiRequest<Media[]>(endpoint); setItems(data); await onUpdated(); return data; }
  async function upload(event: FormEvent<HTMLFormElement>, action: "primary" | "photo" | "document") {
    event.preventDefault();
    if (lock.current || pending || sessionStorage.getItem(pendingKey)) return;
    const form = event.currentTarget;
    const file = new FormData(form).get("file");
    if (!(file instanceof File) || !file.size) return;
    if (file.size > 10 * 1024 * 1024) { form.reset(); await notification.error("Mỗi ảnh không được quá 10 MB."); return; }
    const replacing = action === "document" || action === "primary" && items?.some(item => item.kind === "VehiclePhoto" && item.isPrimary);
    if (replacing && !await notification.confirm(action === "primary" ? "Thay ảnh đại diện? Ảnh cũ sẽ được lưu trong lịch sử." : "Thay giấy đăng ký xe? Bản cũ sẽ được lưu trong lịch sử.")) { form.reset(); return; }
    if (lock.current || sessionStorage.getItem(pendingKey)) return;
    const requestId = crypto.randomUUID();
    const body = new FormData(); body.set("file", file); body.set("requestId", requestId);
    lock.current = true; setBusy(true); sessionStorage.setItem(pendingKey, requestId); setPending(requestId);
    try {
      await apiRequest(`${endpoint}/${action}`, { method: "POST", headers: { "If-Match": `"${rowVersion}"` }, body });
      sessionStorage.removeItem(pendingKey); setPending(null); form.reset();
      try { await reload(); await notification.success("Đã cập nhật tệp."); }
      catch { setError(true); await notification.warning("Tệp đã được lưu nhưng không tải lại được trang. Vui lòng tải lại trước khi tiếp tục."); }
    } catch (error) {
      if (error instanceof ApiError && [400, 401, 403, 409, 412, 413, 428].includes(error.status)) { sessionStorage.removeItem(pendingKey); setPending(null); form.reset(); await notification.error("Không thể cập nhật. Kiểm tra ảnh, quyền hoặc tải lại trang nếu dữ liệu đã thay đổi."); }
      else await notification.error("Chưa xác nhận được kết quả. Hãy kiểm tra lại trước khi gửi yêu cầu khác.");
    } finally { lock.current = false; setBusy(false); }
  }
  async function retire(media: Media) {
    if (lock.current || pending || sessionStorage.getItem(pendingKey) || !await notification.confirm(`${media.isPrimary ? "Xóa ảnh đại diện" : "Xóa ảnh bổ sung"} khỏi danh sách? Ảnh cũ sẽ được lưu trong lịch sử.`)) return;
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try { await apiRequest(`${endpoint}/${media.id}`, { method: "DELETE", headers: { "If-Match": `"${rowVersion}"` } }); await reload(); await notification.success("Đã xóa ảnh khỏi danh sách."); }
    catch { await notification.error("Chưa thể xác nhận kết quả. Hãy tải lại trang và kiểm tra trước khi thử lại."); }
    finally { lock.current = false; setBusy(false); }
  }
  const primary = items?.find(item => item.kind === "VehiclePhoto" && item.isPrimary);
  const photos = items?.filter(item => item.kind === "VehiclePhoto" && !item.isPrimary) ?? [];
  const documents = items?.filter(item => item.kind === "RegistrationDocument") ?? [];
  if (error) return <Card><CardContent><p role="alert" className="text-sm text-destructive">Không tải được ảnh và giấy đăng ký xe.</p></CardContent></Card>;
  if (!items) return <Card><CardContent><p className="text-sm text-muted-foreground">Đang tải ảnh và giấy đăng ký xe...</p></CardContent></Card>;
  return <div className="space-y-5">
    {pending && <div role="alert" className="rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-900">Yêu cầu tải tệp trước chưa được xác nhận. Hãy kiểm tra ảnh hoặc giấy đăng ký đã lưu trước khi tiếp tục. <button type="button" className="underline" onClick={() => { void (async () => { try { const current = await reload(); if (current.some(item => item.id === pending)) { sessionStorage.removeItem(pendingKey); setPending(null); await notification.success("Tệp đã được lưu."); } else await notification.info("Chưa tìm thấy tệp trong danh sách hiện tại. Hãy xác minh kết quả trước khi cho phép gửi yêu cầu mới."); } catch { await notification.error("Không kiểm tra được. Vui lòng thử lại sau."); } })(); }}>Kiểm tra kết quả</button>. <button type="button" className="underline" onClick={() => { void (async () => { if (await notification.confirm("Chỉ tiếp tục khi bạn đã xác minh yêu cầu trước không còn xử lý. Cho phép gửi yêu cầu mới?")) { sessionStorage.removeItem(pendingKey); setPending(null); } })(); }}>Cho phép gửi yêu cầu mới</button>.</div>}
    <Card><CardContent><section aria-labelledby="vehicle-primary-photo"><h2 id="vehicle-primary-photo" className="text-base font-semibold">Ảnh đại diện</h2><p className="mt-1 text-sm text-muted-foreground">Ảnh chính của xe vật lý.</p>
      {primary ? <div className="group relative mt-4 aspect-[4/3] w-full max-w-sm overflow-hidden rounded-lg border border-border bg-muted"><button type="button" aria-label="Xem ảnh đại diện xe" onClick={() => openPreview(primary.id, "Ảnh đại diện xe")} className="block h-full w-full focus-visible:outline-2 focus-visible:outline-primary"><img src={`${endpoint}/${primary.id}`} alt="Ảnh đại diện xe" className="h-full w-full object-cover" /></button><button type="button" disabled={busy || !!pending} onClick={() => void retire(primary)} className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-destructive shadow-sm transition-opacity hover:bg-destructive hover:text-white focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100" aria-label="Xóa ảnh đại diện xe" title="Xóa ảnh đại diện"><FontAwesomeIcon icon={faTrashCan} aria-hidden="true" /></button></div> : <div className="mt-4 w-full max-w-sm"><AddMediaTile label="Thêm ảnh đại diện" disabled={busy || !!pending} onSubmit={event => void upload(event, "primary")} /><p className="mt-3 text-xs text-muted-foreground">JPG, PNG hoặc WebP; tối đa 10 MB.</p></div>}
    </section></CardContent></Card>
    <Card><CardContent><section aria-labelledby="vehicle-additional-photos"><h2 id="vehicle-additional-photos" className="text-base font-semibold">Ảnh bổ sung</h2><p className="mt-1 text-sm text-muted-foreground">Các hình ảnh khác của xe.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{photos.map((item, index) => <div key={item.id} className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-muted"><button type="button" aria-label={`Xem ảnh bổ sung xe ${index + 1}`} onClick={() => openPreview(item.id, `Ảnh bổ sung xe ${index + 1}`)} className="block h-full w-full focus-visible:outline-2 focus-visible:outline-primary"><img src={`${endpoint}/${item.id}`} alt={`Ảnh bổ sung xe ${index + 1}`} className="h-full w-full object-cover" /></button><button type="button" disabled={busy || !!pending} onClick={() => void retire(item)} className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-destructive shadow-sm transition-opacity hover:bg-destructive hover:text-white focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100" aria-label={`Xóa ảnh bổ sung xe ${index + 1}`} title="Xóa ảnh"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg></button></div>)}
        <AddMediaTile label="Thêm ảnh bổ sung" disabled={busy || !!pending || !primary} onSubmit={event => void upload(event, "photo")} />
      </div>{!primary && <p className="mt-3 text-xs text-muted-foreground">Thêm ảnh đại diện trước khi thêm ảnh bổ sung.</p>}<p className="mt-3 text-xs text-muted-foreground">JPG, PNG hoặc WebP; tối đa 10 MB mỗi ảnh.</p>
    </section></CardContent></Card>
    <Card><CardContent><section aria-labelledby="vehicle-registration-document"><h2 id="vehicle-registration-document" className="text-base font-semibold">Giấy đăng ký xe</h2><p className="mt-1 text-sm text-muted-foreground">Giấy đăng ký đã lưu cho xe.</p>
      {documents.length ? <div className="mt-4 flex flex-wrap gap-2">{documents.map(item => <button key={item.id} type="button" onClick={() => openPreview(item.id, "Giấy đăng ký xe")} className="inline-flex rounded-lg border border-border px-3 py-2 text-sm font-medium text-primary hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary">Xem giấy đăng ký xe</button>)}</div> : <p className="mt-4 rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">Chưa có giấy đăng ký xe.</p>}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"><AddMediaTile label="Thay giấy đăng ký xe" disabled={busy || !!pending} onSubmit={event => void upload(event, "document")} /></div><p className="mt-3 text-xs text-muted-foreground">JPG, PNG hoặc WebP; tối đa 10 MB.</p>
    </section></CardContent></Card>
    <dialog ref={previewDialog} onClose={() => setPreview(null)} onClick={event => { const bounds = event.currentTarget.getBoundingClientRect(); if (event.target === event.currentTarget && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) setPreview(null); }} aria-labelledby="vehicle-media-preview-title" className="m-auto max-h-[90vh] w-[min(90vw,800px)] rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xl backdrop:bg-black/70 sm:p-5">
      <div className="flex items-center justify-between gap-4"><h2 id="vehicle-media-preview-title" className="text-base font-semibold">{preview?.title}</h2><button type="button" aria-label="Đóng ảnh" onClick={() => setPreview(null)} className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-muted-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-primary">×</button></div>
      <div className="mt-4 flex max-h-[75vh] items-center justify-center overflow-auto rounded-lg bg-muted/30">{preview && !previewError && <img src={`${endpoint}/${preview.id}`} alt={preview.title} onError={() => setPreviewError(true)} className="max-h-[75vh] max-w-full object-contain" />}{previewError && <p role="alert" className="p-6 text-sm text-destructive">Không tải được ảnh. Vui lòng thử lại.</p>}</div>
    </dialog>
  </div>;
}

function AddMediaTile({ label, disabled, onSubmit }: { label: string; disabled: boolean; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) {
  return <form onSubmit={onSubmit}><label className="flex aspect-[4/3] cursor-pointer items-center justify-center rounded-lg border border-dashed border-border bg-muted/50 text-3xl text-muted-foreground transition-colors hover:border-primary hover:text-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"><span aria-hidden="true">+</span><input type="file" name="file" accept="image/*" aria-label={label} required disabled={disabled} onChange={event => event.currentTarget.form?.requestSubmit()} className="sr-only" /></label></form>;
}

