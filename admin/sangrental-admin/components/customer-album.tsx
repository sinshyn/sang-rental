"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowsRotate, faCheck, faGrip, faPlus, faXmark } from "@fortawesome/free-solid-svg-icons";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError, apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";

type Photo = { id: string; caption: string; isPublished: boolean; version: string };
function CaptionEditor({ item, busy, onSave }: { item: Photo; busy: boolean; onSave: (item: Photo, caption: string) => Promise<void> }) {
  const [caption, setCaption] = useState(item.caption);
  const [invalid, setInvalid] = useState(false);
  return <form className="space-y-1.5 p-2" onDragStart={event => event.stopPropagation()} onSubmit={event => { event.preventDefault(); if (!caption.trim()) { setInvalid(true); return; } setInvalid(false); void onSave(item, caption.trim()); }}>
    <label htmlFor={`album-caption-${item.id}`} className="block text-xs font-medium text-muted-foreground">Ghi chú ảnh</label>
    <div className="flex items-center gap-1.5">
      <input id={`album-caption-${item.id}`} type="text" maxLength={200} value={caption} disabled={busy} onChange={event => { setCaption(event.target.value); setInvalid(false); }} aria-invalid={invalid} aria-describedby={invalid ? `album-caption-error-${item.id}` : undefined} className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-2 text-sm focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50" />
      <button type="submit" aria-label="Lưu ghi chú ảnh" title="Lưu ghi chú" disabled={busy || caption.trim() === item.caption} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-muted disabled:text-muted-foreground disabled:opacity-60"><FontAwesomeIcon icon={faCheck} aria-hidden="true" /></button>
    </div>
    {invalid && <p id={`album-caption-error-${item.id}`} className="text-xs text-destructive">Vui lòng nhập ghi chú.</p>}
  </form>;
}
export function CustomerAlbum() {
  const [items, setItems] = useState<Photo[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const selectedSlotRef = useRef<number | null>(null);
  const lock = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const load = useCallback(async () => { const data = await apiRequest<Photo[]>("/api/admin/customer-album"); setItems(data); setError(""); return data; }, []);
  useEffect(() => { let active = true; apiRequest<Photo[]>("/api/admin/customer-album").then(data => { if (active) setItems(data); }).catch(() => { if (active) setError("Không thể tải album khách hàng."); }); return () => { active = false; }; }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  async function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file || lock.current || selectedSlotRef.current === null) return;
    lock.current = true; setBusy(true); setError("");
    setSelectedSlot(selectedSlotRef.current); setPreview(URL.createObjectURL(file));
    let uploaded = false;
    try {
      const body = new FormData(); body.set("caption", "Ảnh khách hàng"); body.set("image", file);
      const created = await apiRequest<{ id: string }>("/api/admin/customer-album", { method: "POST", body });
      uploaded = true;
      const current = (await apiRequest<Photo[]>("/api/admin/customer-album")).find(item => item.id === created.id);
      if (!current) throw new Error("Uploaded photo not found");
      await apiRequest(`/api/admin/customer-album/${current.id}/publication`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isPublished: true, version: current.version }) });
      await load();
    } catch (error) {
      const code = error instanceof ApiError && error.body && typeof error.body === "object" && "code" in error.body ? error.body.code : null;
      const imageErrors: Record<string, string> = {
        "media.invalid_image": "Kh?ng ??c ???c t?p ?nh. H?y ch?n ?nh h?p l?.",
        "media.unsupported_format": "??nh d?ng ?nh kh?ng ???c h? tr?. H?y ch?n ?nh JPG, PNG ho?c WebP.",
        "media.extension_mismatch": "?u?i t?p kh?ng kh?p v?i ??nh d?ng ?nh. H?y ch?n l?i t?p g?c.",
        "media.too_large": "Dung l??ng ?nh v??t gi?i h?n cho ph?p.",
        "media.too_many_pixels": "K?ch th??c ho?c ?? ph?n gi?i ?nh v??t gi?i h?n cho ph?p.",
        "media.animated_content_not_supported": "Kh?ng h? tr? ?nh ??ng. H?y ch?n ?nh t?nh.",
      };
      if (!uploaded && typeof code === "string" && imageErrors[code]) { setError(imageErrors[code]); return; }
      if (!uploaded && error instanceof ApiError && error.status === 413) { setError("Dung l??ng ?nh v??t gi?i h?n cho ph?p."); return; }
      if (!uploaded && error instanceof ApiError && (error.status === 401 || error.status === 403)) { setError("Phi?n ??ng nh?p ho?c quy?n truy c?p kh?ng h?p l?. H?y ??ng nh?p l?i v? ki?m tra quy?n qu?n tr?."); return; }
      if (uploaded) { try { await load(); } catch { /* Keep the warning if the list cannot be refreshed. */ } }
      setError(uploaded ? "Ảnh đã được tải lên nhưng chưa xác minh được trạng thái công bố. Hãy kiểm tra danh sách trước khi thử lại." : "Chưa xác minh được kết quả tải ảnh. Vui lòng tải lại danh sách trước khi thử lại.");
    } finally { setPreview(null); setSelectedSlot(null); selectedSlotRef.current = null; lock.current = false; setBusy(false); }
  }
  async function reorder(sourceId: string, targetId: string) {
    if (!items || lock.current || sourceId === targetId) return;
    const source = items.findIndex(item => item.id === sourceId);
    const target = items.findIndex(item => item.id === targetId);
    if (source < 0 || target < 0) return;
    const reordered = [...items];
    const [moved] = reordered.splice(source, 1);
    reordered.splice(target, 0, moved);
    lock.current = true; setBusy(true); setError(""); setItems(reordered);
    try {
      await apiRequest("/api/admin/customer-album/order", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: reordered.map(({ id, version }) => ({ id, version })) }) });
      await load();
    } catch (error) {
      let refreshed = false;
      try { await load(); refreshed = true; } catch { setItems(null); }
      setError(error instanceof ApiError && error.status === 409 && refreshed ? "Album ?? thay ??i. Danh s?ch ?? ???c c?p nh?t; vui l?ng ki?m tra v? th? l?i." : "Ch?a x?c minh ???c th? t? ?nh. Vui l?ng t?i l?i danh s?ch tr??c khi th? l?i.");
    } finally { lock.current = false; setBusy(false); setDraggedId(null); setDropTargetId(null); }
  }
  async function remove(item: Photo) {
    if (lock.current) return; lock.current = true;
    try {
      if (!await NotificationService.confirm("Gỡ ảnh khỏi album quản trị và trang chủ?")) return;
      setBusy(true); setError("");
      await apiRequest(`/api/admin/customer-album/${item.id}/remove`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ version: item.version }) });
      await load();
    } catch { setError("Chưa xác minh được kết quả gỡ ảnh. Vui lòng tải lại danh sách để kiểm tra."); }
    finally { lock.current = false; setBusy(false); }
  }
  async function publish(item: Photo) {
    if (lock.current) return; lock.current = true;
    try {
      if (!await NotificationService.confirm(item.isPublished ? "Ẩn ảnh khỏi trang chủ?" : "Xác nhận đã có quyền sử dụng ảnh và đồng ý công bố lên trang chủ?")) return;
      setBusy(true); await apiRequest(`/api/admin/customer-album/${item.id}/publication`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isPublished: !item.isPublished, version: item.version }) }); await load();
    } catch { setError("Không thể cập nhật ảnh. Vui lòng tải lại và thử lại."); }
    finally { lock.current = false; setBusy(false); }
  }
  async function saveCaption(item: Photo, caption: string) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try {
      await apiRequest(`/api/admin/customer-album/${item.id}/caption`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caption, version: item.version }) });
      await load();
      await NotificationService.success("Đã lưu ghi chú ảnh.");
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 409) {
        try { await load(); setError("Ảnh đã thay đổi. Danh sách đã được cập nhật; vui lòng kiểm tra và nhập lại ghi chú."); }
        catch { setError("Ảnh đã thay đổi. Vui lòng tải lại danh sách trước khi thử lại."); }
      } else if (failure instanceof ApiError && (failure.status === 404 || failure.status === 405)) {
        setError("Không tìm thấy chức năng lưu ghi chú. Hãy cập nhật và khởi động lại API, sau đó thử lại.");
      } else if (failure instanceof ApiError && (failure.status === 401 || failure.status === 403)) {
        setError("Phiên đăng nhập đã hết hạn hoặc tài khoản không có quyền lưu ghi chú.");
      } else setError("Chưa xác minh được kết quả lưu ghi chú. Vui lòng tải lại danh sách để kiểm tra trước khi thử lại.");
    } finally { lock.current = false; setBusy(false); }
  }
  return <div className="space-y-5"><PageHeader title="Album khách hàng" description="Chọn ô dấu cộng để thêm ảnh được phép công bố. Trang chủ hiển thị tối đa 10 ảnh theo thứ tự album." />
    <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={event => void selectFile(event)} />
    {error && <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive"><p>{error}</p><button type="button" disabled={busy} onClick={() => void load().catch(() => setError("Không thể tải lại album khách hàng."))} aria-label="Tải lại danh sách" title="Tải lại danh sách" className="inline-flex h-9 w-9 items-center justify-center disabled:opacity-50"><FontAwesomeIcon icon={faArrowsRotate} aria-hidden="true" /></button></div>}
    {!items && !error && <p role="status">Đang tải...</p>}
    {items && <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7">{items.map((item, index) => <article key={item.id} draggable={!busy} onDragStart={event => { if (busy) { event.preventDefault(); return; } event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", item.id); setDraggedId(item.id); }} onDragOver={event => { if (draggedId && draggedId !== item.id) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; setDropTargetId(item.id); } }} onDragLeave={() => setDropTargetId(current => current === item.id ? null : current)} onDrop={event => { event.preventDefault(); const sourceId = event.dataTransfer.getData("text/plain"); setDraggedId(null); setDropTargetId(null); if (sourceId) void reorder(sourceId, item.id); }} onDragEnd={() => { setDraggedId(null); setDropTargetId(null); }} className={`group overflow-hidden rounded-xl border bg-card ${dropTargetId === item.id ? "border-primary ring-2 ring-primary" : "border-border"} ${draggedId === item.id ? "opacity-50" : ""}`}><div className="relative aspect-[3/4] cursor-grab bg-muted active:cursor-grabbing"><Image draggable={false} fill unoptimized sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 15vw" className="object-cover" src={`/api/customer-album/${item.id}/image`} alt={item.caption} /><button type="button" disabled={busy} aria-label={`S?p x?p ?nh ${index + 1}; d?ng ph?m m?i t?n tr?i ho?c ph?i`} onKeyDown={event => { if (event.key === "ArrowLeft" && index > 0) { event.preventDefault(); void reorder(item.id, items[index - 1].id); } else if (event.key === "ArrowRight" && index < items.length - 1) { event.preventDefault(); void reorder(item.id, items[index + 1].id); } }} className="absolute left-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-black/70 text-white focus-visible:outline-2 focus-visible:outline-white"><FontAwesomeIcon icon={faGrip} aria-hidden="true" /></button><span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-2 pb-2 pt-8 text-xs font-semibold text-white">{item.caption}</span><button type="button" disabled={busy} onClick={() => void remove(item)} aria-label={`Gỡ ảnh ${item.caption}`} className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full bg-black/75 text-white shadow transition hover:bg-black focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100"><FontAwesomeIcon icon={faXmark} aria-hidden="true" /></button></div><CaptionEditor key={`${item.id}:${item.version}`} item={item} busy={busy} onSave={saveCaption} />{!item.isPublished && <div className="space-y-2 p-3"><p className="text-xs text-muted-foreground">Bản nháp</p><button disabled={busy} type="button" onClick={() => void publish(item)} className="min-h-10 rounded-lg border border-border px-3 py-2 text-xs font-semibold disabled:opacity-50">Công bố</button></div>}</article>)}{Array.from({ length: Math.max(1, 10 - items.length) }, (_, index) => selectedSlot === index && preview ? <div key={`add-${index}`} className="relative aspect-[3/4] overflow-hidden rounded-xl border border-border bg-muted" aria-busy="true"><Image src={preview} fill unoptimized sizes="(max-width: 640px) 50vw, 15vw" className="object-cover" alt="Ảnh đang tải lên" /><span className="absolute inset-x-0 bottom-0 bg-black/70 p-2 text-center text-xs text-white" role="status">Đang tải ảnh...</span></div> : <button key={`add-${index}`} type="button" disabled={busy} onClick={() => { selectedSlotRef.current = index; fileInput.current?.click(); }} aria-label="Thêm ảnh khách hàng" className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-card text-slate-500 transition hover:border-primary hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"><FontAwesomeIcon icon={faPlus} aria-hidden="true" className="h-6 w-6" /><span className="text-xs font-medium">Thêm ảnh</span></button>)}</div>}
  </div>;
}
