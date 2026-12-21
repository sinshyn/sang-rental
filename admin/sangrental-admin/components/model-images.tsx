"use client";
/* Images use authenticated same-origin endpoints, not the Next image optimizer. */
/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { apiRequest } from "@/services/api-client";
import { NotificationService } from "@/services/notification-service";
import Link from "next/link";
import { ModelImagePicker } from "@/components/model-image-picker";

type ImageItem = { id: string; mediaType: string; width: number; height: number; isVisible: boolean; isPrimary: boolean; isRetired: boolean; rowVersion: string };
export function ModelImages({ modelId, embedded = false }: { modelId: string; embedded?: boolean }) {
  const endpoint = `/api/admin/catalog/models/${modelId}/images`;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [images, setImages] = useState<ImageItem[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const deleting = useRef(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const inputId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (selectedImage && dialog.current && !dialog.current.open) dialog.current.showModal(); else if (!selectedImage && dialog.current?.open) dialog.current.close(); }, [selectedImage]);
  const fetchImages = useCallback(async () => {
    if (!embedded) return apiRequest<ImageItem[]>(`${endpoint}?page=${page}&pageSize=${pageSize}&includeNext=true`);
    const all: ImageItem[] = [];
    for (let currentPage = 1; ; currentPage++) {
      const items = await apiRequest<ImageItem[]>(`${endpoint}?page=${currentPage}`);
      all.push(...items);
      if (items.length < 50) return all;
    }
  }, [embedded, endpoint, page, pageSize]);
  const load = useCallback(async () => { setImages(await fetchImages()); setError(false); }, [fetchImages]);
  useEffect(() => {
    let active = true;
    fetchImages().then(data => { if (active) setImages(data); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [fetchImages]);
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const file = new FormData(form).get("file");
    if (!(file instanceof File) || !file.size) return;
    const body = new FormData(); body.set("file", file); setBusy(true);
    try { await apiRequest(endpoint, { method: "POST", body }); form.reset(); await load(); await NotificationService.success("Đã tải ảnh."); }
    catch { await NotificationService.error("Không thể tải ảnh. Hãy kiểm tra định dạng, kích thước và kết nối."); }
    finally { setBusy(false); }
  }
  async function change(image: ImageItem, action: string) {
    if (!await NotificationService.confirm(action === "retire" ? (image.isPrimary ? "Ngừng sử dụng ảnh đại diện này? Hãy tải ảnh đại diện khác để thay thế." : "Ngừng sử dụng ảnh này?") : "Xác nhận thay đổi ảnh này?")) return;
    setBusy(true);
    try { await apiRequest(`${endpoint}/${image.id}/${action}`, { method: "POST", headers: { "If-Match": `"${image.rowVersion}"` } }); await load(); }
    catch { await NotificationService.error("Không thể cập nhật ảnh. Hãy tải lại và thử lại."); }
    finally { setBusy(false); }
  }
  async function retireSelected() {
    if (deleting.current || busy || !images) return;
    const selected = images.filter(image => selectedIds.includes(image.id) && image.isVisible && !image.isRetired);
    if (!selected.length) return;
    deleting.current = true;
    try {
      const primaryWarning = selected.some(image => image.isPrimary) ? " Có ảnh đại diện; hãy tải ảnh đại diện khác để thay thế." : "";
      if (!await NotificationService.confirm(`Ngừng sử dụng ${selected.length} ảnh đã chọn?${primaryWarning}`)) return;
      setBusy(true);
      let completed = 0;
      let failed = false;
      for (const image of selected) {
        try {
          await apiRequest(`${endpoint}/${image.id}/retire`, { method: "POST", headers: { "If-Match": `"${image.rowVersion}"` } });
          completed++;
        } catch {
          failed = true;
          break;
        }
      }
      setSelectedIds([]);
      try { await load(); }
      catch { setImages(null); setError(true); failed = true; }
      if (failed) await NotificationService.error(`Đã xác nhận ngừng sử dụng ${completed}/${selected.length} ảnh. Kết quả ảnh gặp lỗi có thể chưa rõ; hãy tải lại danh sách và kiểm tra trước khi thử lại.`);
      else await NotificationService.success(`Đã ngừng sử dụng ${completed} ảnh.`);
    } finally { deleting.current = false; setBusy(false); }
  }
  async function uploadSelected(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const thumbnail = data.get("thumbnail");
    const gallery = data.getAll("gallery").filter((file): file is File => file instanceof File && file.size > 0);
    const files = [...(thumbnail instanceof File && thumbnail.size ? [thumbnail] : []), ...gallery];
    if (!files.length) return;
    setBusy(true);
    let completed = 0;
    try {
      for (const file of files) {
        const body = new FormData(); body.set("file", file);
        const uploaded = await apiRequest<{ id: string }>(endpoint, { method: "POST", body });
        completed++;
        if (file === thumbnail) {
          let saved: ImageItem | undefined;
          for (let currentPage = 1; !saved; currentPage++) {
            const items = await apiRequest<ImageItem[]>(`${endpoint}?page=${currentPage}`);
            saved = items.find(item => item.id === uploaded.id);
            if (items.length < 50) break;
          }
          if (!saved) throw new Error("Uploaded image not found");
          if (!saved.isPrimary) await apiRequest(`${endpoint}/${saved.id}/primary`, { method: "POST", headers: { "If-Match": `"${saved.rowVersion}"` } });
        }
      }
      form.reset();
      setPickerKey(key => key + 1);
      await load();
      await NotificationService.success("Đã tải ảnh.");
    } catch {
      await load().catch(() => setError(true));
      form.reset();
      setPickerKey(key => key + 1);
      await NotificationService.error(`Đã tải ${completed}/${files.length} ảnh. Kiểm tra ảnh đã lưu và ảnh chính trước khi chọn lại các ảnh còn thiếu.`);
    } finally { setBusy(false); }
  }
  const [pickerKey, setPickerKey] = useState(0);
  function savedPreviews(primary: boolean) {
    return images?.filter(image => !image.isRetired && image.isVisible && image.isPrimary === primary).map(image => <div key={image.id} className="group relative h-20 w-20">
      <button type="button" aria-label={primary ? "Xem lớn ảnh đại diện đã lưu" : "Xem lớn ảnh bổ sung đã lưu"} onClick={() => setSelectedImage(`${endpoint}/${image.id}/content`)} className="rounded border border-border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><img src={`${endpoint}/${image.id}/content`} alt="" loading="lazy" className="h-20 w-20 rounded object-cover" /></button>
      <label className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded bg-black/75 text-white">
        <input type="checkbox" disabled={busy} checked={selectedIds.includes(image.id)} onChange={event => { const checked = event.currentTarget.checked; setSelectedIds(ids => checked ? [...ids, image.id] : ids.filter(id => id !== image.id)); }} aria-label={primary ? "Chọn ảnh đại diện để xóa" : "Chọn ảnh bổ sung để xóa"} className="h-4 w-4 accent-primary" />
      </label>
    </div>);
  }
  if (embedded) return <div className="space-y-4">
    {images && images.some(image => image.isVisible && !image.isRetired) && <div className="flex flex-wrap items-center gap-3"><Button type="button" variant="outline" disabled={busy || selectedIds.length === 0} onClick={() => void retireSelected()}>Xóa ảnh đã chọn ({selectedIds.length})</Button><span className="text-sm text-muted-foreground">Chọn một hoặc nhiều ảnh để xóa cùng lúc.</span></div>}
    <form className="space-y-4" onSubmit={event => void uploadSelected(event)}>
      <div><p className="text-sm">Ảnh đại diện</p><div className="mt-2 flex flex-wrap gap-2">{savedPreviews(true)}{images && !images.some(image => image.isPrimary && image.isVisible && !image.isRetired) && <><label htmlFor={`${inputId}-thumbnail`} className={`flex h-20 w-20 cursor-pointer items-center justify-center rounded border border-dashed border-border bg-muted text-2xl text-muted-foreground ${busy ? "pointer-events-none opacity-50" : ""}`} aria-label="Thêm ảnh đại diện">+</label><input key={`thumbnail-${pickerKey}`} id={`${inputId}-thumbnail`} className="sr-only focus:not-sr-only" type="file" name="thumbnail" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp" disabled={busy} onChange={event => { if (event.currentTarget.files?.length) event.currentTarget.form?.requestSubmit(); }} /></>}</div></div>
      <div><p className="text-sm">Ảnh bổ sung</p><div className="mt-2 flex flex-wrap gap-2">{savedPreviews(false)}<label htmlFor={`${inputId}-gallery`} className={`flex h-20 w-20 cursor-pointer items-center justify-center rounded border border-dashed border-border bg-muted text-2xl text-muted-foreground ${busy ? "pointer-events-none opacity-50" : ""}`} aria-label="Thêm ảnh bổ sung">+</label><input key={`gallery-${pickerKey}`} id={`${inputId}-gallery`} className="sr-only focus:not-sr-only" type="file" name="gallery" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/bmp" disabled={busy} onChange={event => { if (event.currentTarget.files?.length) event.currentTarget.form?.requestSubmit(); }} /></div></div>
    </form>
    {error && <p role="alert">Không thể tải danh sách ảnh.</p>}{!images && !error && <p>Đang tải ảnh...</p>}
    {busy && <p role="status" className="text-sm">Đang cập nhật ảnh...</p>}
    <dialog ref={dialog} onClose={() => setSelectedImage(null)} onClick={event => { const bounds = event.currentTarget.getBoundingClientRect(); if (event.target === event.currentTarget && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) setSelectedImage(null); }} aria-label="Xem ảnh lớn" className="m-auto max-h-[90vh] max-w-[90vw] rounded-lg bg-background p-4 text-foreground shadow-xl backdrop:bg-black/70"><div className="flex justify-end"><button type="button" aria-label="Đóng ảnh" onClick={() => setSelectedImage(null)}>✕</button></div>{selectedImage && <img src={selectedImage} alt="Ảnh mẫu xe" className="max-h-[75vh] max-w-full object-contain" />}</dialog>
  </div>;
  const wrap = (children: ReactNode) => embedded ? <div>{children}</div> : <Card><CardContent>{children}</CardContent></Card>;
  return <div className={embedded ? "order-4 space-y-4" : "space-y-5"}>{embedded ? <h2 className="font-semibold">Ảnh mẫu xe</h2> : <PageHeader title="Ảnh mẫu xe" actions={<Link href={`/catalog/models/${modelId}/publication`} className="text-primary underline">Kiểm duyệt và công bố</Link>} />}{wrap(embedded ? <form className="space-y-4" onSubmit={uploadSelected}><ModelImagePicker key={pickerKey} /><Button type="submit" disabled={busy}>Tải ảnh</Button></form> : <form className="flex flex-wrap items-end gap-3" onSubmit={upload}><label className="text-sm">Chọn ảnh<input className="block" type="file" name="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp" required /></label><Button type="submit" disabled={busy}>Tải ảnh</Button></form>)}{wrap(<>
    {error && <p role="alert">Không thể tải danh sách ảnh.</p>}{!images && !error && <p>Đang tải...</p>}
    {images?.slice(0, pageSize).map(image => <section key={image.id} className="border-b border-border py-4"><h2 className="font-semibold">Ảnh {image.isPrimary && "· Ảnh chính"}</h2>{/* Authenticated image endpoint must be requested by the browser with the same-origin cookie. */}
      {embedded ? <button type="button" aria-label="Xem lớn ảnh mẫu xe" onClick={() => setSelectedImage(`${endpoint}/${image.id}/content`)} className="my-2 rounded border border-border"><img src={`${endpoint}/${image.id}/content`} alt="" loading="lazy" className="h-20 w-20 rounded object-cover" /></button> : <img src={`${endpoint}/${image.id}/content`} alt="Ảnh mẫu xe" width={320} loading="lazy" className="my-2 rounded-lg" />}<p className="text-sm">{image.width} × {image.height} · {image.mediaType} · {image.isVisible ? "Hiển thị" : "Ẩn"} {image.isRetired && "· Ngừng sử dụng"}</p>
      {!image.isRetired && <div className="mt-2 flex flex-wrap gap-2">{!image.isVisible && <Button variant="outline" disabled={busy} onClick={() => void change(image, "show")}>Hiển thị</Button>}{image.isVisible && !image.isPrimary && <Button variant="outline" disabled={busy} onClick={() => void change(image, "primary")}>Chọn làm ảnh chính</Button>}{image.isVisible && <Button variant="outline" disabled={busy} onClick={() => void change(image, "hide")}>Ẩn ảnh</Button>}<Button variant="outline" disabled={busy} onClick={() => void change(image, "retire")}>Ngừng sử dụng</Button></div>}</section>)}
    {images?.length === 0 && <p>Chưa có ảnh trên trang này.</p>}<Pagination page={page} pageSize={pageSize} hasNext={!!images && images.length > pageSize} onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} disabled={busy || !images} />
  </>)}<dialog ref={dialog} onClose={() => setSelectedImage(null)} onClick={event => { const bounds = event.currentTarget.getBoundingClientRect(); if (event.target === event.currentTarget && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) setSelectedImage(null); }} aria-label="Xem ảnh lớn" className="m-auto max-h-[90vh] max-w-[90vw] rounded-lg bg-background p-4 text-foreground shadow-xl backdrop:bg-black/70"><div className="flex justify-end"><button type="button" aria-label="Đóng ảnh" onClick={() => setSelectedImage(null)}>✕</button></div>{selectedImage && <img src={selectedImage} alt="Ảnh mẫu xe" className="max-h-[75vh] max-w-full object-contain" />}</dialog></div>;
}
